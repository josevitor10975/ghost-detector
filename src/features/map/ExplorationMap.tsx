import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import {
  Box,
  Compass,
  Crosshair,
  Eye,
  Layers,
  MapPin,
  Minus,
  Plus,
  TriangleAlert,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { InvestigationStatus, RadarSignal } from '@/features/entities/domain/entity';
import type {
  GeoCoordinates,
  GeographicContextStatus,
  GeographicContextSummary,
  GeographicFeature,
} from '@/features/geography/geography';
import type { LocationErrorCode, NormalizedLocation } from '@/features/location/location';
import { cn } from '@/lib/utils';
import {
  DEFAULT_MAP_ATTRIBUTION,
  DEFAULT_MAP_CAMERA,
  DEMONSTRATIVE_URBAN_AREA,
  buildGeographicFeaturesGeoJson,
  buildPlayerReferenceGeoJson,
  buildSimulatedSignalsGeoJson,
  resolveDefaultMapStyleUrl,
} from './mapConfig';
import { isWebGLSupported, loadMapLibre } from './maplibreClient';
import {
  MAP_LAYER_IDS,
  MAP_SOURCE_IDS,
  applyDarkInstrumentMapLayers,
  resolveMapInstrumentPalette,
} from './mapStyle';
import 'maplibre-gl/dist/maplibre-gl.css';
import './ExplorationMap.css';

export interface ExplorationMapProps {
  status: InvestigationStatus;
  isAcquiringLocation: boolean;
  location: NormalizedLocation | null;
  locationFallbackReason: LocationErrorCode | null;
  locationNotice: string | null;
  signals: RadarSignal[];
  hasCriticalSignal: boolean;
  geographyStatus: GeographicContextStatus;
  geographyFeatures: GeographicFeature[];
  geographySummary: GeographicContextSummary;
  geographyMessage: string | null;
  mapStyleUrl?: string;
  forceMapUnavailable?: boolean;
}

type MapRenderState = 'standby' | 'loading' | 'ready' | 'error' | 'webgl_unavailable';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function setGeoJsonSourceData(map: MapLibreMap, sourceId: string, data: unknown): void {
  const source = map.getSource(sourceId) as GeoJSONSource | undefined;
  if (source && typeof source.setData === 'function') {
    source.setData(data as Parameters<GeoJSONSource['setData']>[0]);
  }
}

export function ExplorationMap({
  status,
  isAcquiringLocation,
  location,
  locationFallbackReason,
  locationNotice,
  signals,
  hasCriticalSignal,
  geographyStatus,
  geographyFeatures,
  geographySummary,
  geographyMessage,
  mapStyleUrl,
  forceMapUnavailable = false,
}: ExplorationMapProps) {
  const isActive = status === 'active';
  const isDeviceLocation = isActive && location?.source === 'device';
  const isSimulatedLocation = isActive && location?.source === 'simulated';

  const [is3dEnabled, setIs3dEnabled] = useState<boolean>(true);
  const [isDemoPreviewOpen, setIsDemoPreviewOpen] = useState<boolean>(false);
  const [has3dBuildings, setHas3dBuildings] = useState<boolean>(false);
  const [mapRenderState, setMapRenderState] = useState<MapRenderState>('standby');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const styleLoadedRef = useRef<boolean>(false);
  const lastCenteredKeyRef = useRef<string | null>(null);

  const resolvedStyleUrl = mapStyleUrl ?? resolveDefaultMapStyleUrl();

  // Reset demonstrative preview whenever the session ends or switches to real device location.
  useEffect(() => {
    if (!isSimulatedLocation) {
      setIsDemoPreviewOpen(false);
    }
  }, [isSimulatedLocation]);

  const shouldRenderLiveMap =
    !forceMapUnavailable && (isDeviceLocation || (isSimulatedLocation && isDemoPreviewOpen));

  const mapOrigin: GeoCoordinates | null = useMemo(() => {
    if (isDeviceLocation && location) {
      return { latitude: location.latitude, longitude: location.longitude };
    }
    if (isSimulatedLocation && isDemoPreviewOpen) {
      return DEMONSTRATIVE_URBAN_AREA.coordinates;
    }
    return null;
  }, [isDemoPreviewOpen, isDeviceLocation, isSimulatedLocation, location]);

  const isDemonstrative = isSimulatedLocation && isDemoPreviewOpen;
  const accuracyMeters = isDeviceLocation && location ? location.accuracyMeters : 0;

  const syncMapOverlays = useCallback(
    (map: MapLibreMap) => {
      if (!styleLoadedRef.current) {
        return;
      }

      const playerData = buildPlayerReferenceGeoJson(mapOrigin, accuracyMeters, isDemonstrative);
      const osmData = buildGeographicFeaturesGeoJson(isDeviceLocation ? geographyFeatures : []);
      const signalData = buildSimulatedSignalsGeoJson(mapOrigin, isActive ? signals : []);

      setGeoJsonSourceData(map, MAP_SOURCE_IDS.playerUncertainty, playerData.uncertainty);
      setGeoJsonSourceData(map, MAP_SOURCE_IDS.playerCenter, playerData.center);
      setGeoJsonSourceData(map, MAP_SOURCE_IDS.osmFeatures, osmData);
      setGeoJsonSourceData(map, MAP_SOURCE_IDS.signalZones, signalData.zones);
      setGeoJsonSourceData(map, MAP_SOURCE_IDS.signalVectors, signalData.vectors);
      setGeoJsonSourceData(map, MAP_SOURCE_IDS.signalCores, signalData.cores);
    },
    [
      accuracyMeters,
      geographyFeatures,
      isActive,
      isDemonstrative,
      isDeviceLocation,
      mapOrigin,
      signals,
    ],
  );

  // Initialize and clean up MapLibre GL JS instance only when a live map viewport is active.
  useEffect(() => {
    if (!shouldRenderLiveMap || !mapOrigin) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      styleLoadedRef.current = false;
      lastCenteredKeyRef.current = null;
      setHas3dBuildings(false);
      setMapRenderState(forceMapUnavailable ? 'webgl_unavailable' : 'standby');
      return undefined;
    }

    if (!isWebGLSupported()) {
      setMapRenderState('webgl_unavailable');
      return undefined;
    }

    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    let disposed = false;
    setMapRenderState('loading');

    void loadMapLibre()
      .then((maplibregl) => {
        if (disposed || !containerRef.current) {
          return;
        }

        const map = new maplibregl.Map({
          container: containerRef.current,
          style: resolvedStyleUrl,
          center: [mapOrigin.longitude, mapOrigin.latitude],
          zoom: DEFAULT_MAP_CAMERA.zoom,
          minZoom: DEFAULT_MAP_CAMERA.minZoom,
          maxZoom: DEFAULT_MAP_CAMERA.maxZoom,
          pitch: is3dEnabled ? DEFAULT_MAP_CAMERA.pitch3d : DEFAULT_MAP_CAMERA.pitch2d,
          bearing: DEFAULT_MAP_CAMERA.bearing,
          attributionControl: false,
          dragRotate: true,
          pitchWithRotate: true,
          touchZoomRotate: true,
        });

        map.addControl(
          new maplibregl.AttributionControl({
            compact: true,
            customAttribution: 'OpenStreetMap (ODbL)',
          }),
          'bottom-right',
        );

        mapRef.current = map;
        lastCenteredKeyRef.current = `${mapOrigin.latitude}:${mapOrigin.longitude}`;

        map.on('style.load', () => {
          if (disposed) {
            return;
          }
          const palette = resolveMapInstrumentPalette();
          const extruded = applyDarkInstrumentMapLayers(map, palette);
          styleLoadedRef.current = true;
          setHas3dBuildings(extruded);
          setMapRenderState('ready');
          syncMapOverlays(map);
        });

        map.on('error', () => {
          if (disposed) {
            return;
          }
          if (!styleLoadedRef.current) {
            setMapRenderState('error');
          }
        });
      })
      .catch(() => {
        if (!disposed) {
          setMapRenderState('error');
        }
      });

    return () => {
      disposed = true;
      styleLoadedRef.current = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // Intentionally recreate MapLibre only when switching live-map activation or style URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forceMapUnavailable, resolvedStyleUrl, shouldRenderLiveMap]);

  // Recenter smoothly if the reference coordinate changes while the map is already mounted.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapOrigin || !styleLoadedRef.current) {
      return;
    }

    const originKey = `${mapOrigin.latitude}:${mapOrigin.longitude}`;
    if (lastCenteredKeyRef.current !== originKey) {
      lastCenteredKeyRef.current = originKey;
      map.easeTo({
        center: [mapOrigin.longitude, mapOrigin.latitude],
        zoom: DEFAULT_MAP_CAMERA.zoom,
        duration: prefersReducedMotion() ? 0 : 650,
      });
    }
  }, [mapOrigin]);

  // Keep GeoJSON layers synchronized with simulation ticks, OSM features, and reference point.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) {
      return;
    }
    syncMapOverlays(map);
  }, [syncMapOverlays]);

  // Toggle 3D/2D camera pitch and building extrusion visibility.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) {
      return;
    }

    map.easeTo({
      pitch: is3dEnabled ? DEFAULT_MAP_CAMERA.pitch3d : DEFAULT_MAP_CAMERA.pitch2d,
      duration: prefersReducedMotion() ? 0 : 380,
    });

    if (map.getLayer(MAP_LAYER_IDS.buildings3d)) {
      map.setLayoutProperty(
        MAP_LAYER_IDS.buildings3d,
        'visibility',
        is3dEnabled ? 'visible' : 'none',
      );
    }
  }, [is3dEnabled]);

  const handleRecenter = useCallback(() => {
    const map = mapRef.current;
    if (!map || !mapOrigin) {
      return;
    }
    map.easeTo({
      center: [mapOrigin.longitude, mapOrigin.latitude],
      zoom: DEFAULT_MAP_CAMERA.zoom,
      pitch: is3dEnabled ? DEFAULT_MAP_CAMERA.pitch3d : DEFAULT_MAP_CAMERA.pitch2d,
      bearing: DEFAULT_MAP_CAMERA.bearing,
      duration: prefersReducedMotion() ? 0 : 450,
    });
  }, [is3dEnabled, mapOrigin]);

  const handleZoomIn = useCallback(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    map.zoomIn({ duration: prefersReducedMotion() ? 0 : 220 });
  }, []);

  const handleZoomOut = useCallback(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    map.zoomOut({ duration: prefersReducedMotion() ? 0 : 220 });
  }, []);

  const visibleSignalCount = useMemo(
    () => (isActive ? signals.filter((signal) => signal.visible).length : 0),
    [isActive, signals],
  );

  const originBadgeLabel = isAcquiringLocation
    ? 'Obtendo localização...'
    : isDeviceLocation && location
      ? `Referência do dispositivo · ±${Math.round(location.accuracyMeters)} m (pontual)`
      : isDemonstrative
        ? 'Área demonstrativa · não é sua localização'
        : isSimulatedLocation
          ? 'Localização simulada · sem posição real'
          : 'Mapa 3D em espera';

  const geographyPillText = useMemo(() => {
    if (!isDeviceLocation) {
      return null;
    }
    if (geographyStatus === 'loading') {
      return 'Carregando contexto OSM...';
    }
    if (geographyStatus === 'ready' || geographyStatus === 'partial') {
      const { roads, buildings, parks, pois } = geographySummary.counts;
      const prefix = geographyStatus === 'partial' ? 'OSM parcial' : 'OSM';
      return `${prefix}: ${roads} vias · ${buildings} edifícios · ${parks} áreas verdes · ${pois} POIs`;
    }
    if (geographyStatus === 'empty') {
      return 'OSM: nenhum elemento mapeado neste raio';
    }
    if (geographyStatus === 'error') {
      return 'Contexto OSM indisponível';
    }
    return null;
  }, [geographyStatus, geographySummary.counts, isDeviceLocation]);

  const showUnavailableOverlay =
    shouldRenderLiveMap && (mapRenderState === 'webgl_unavailable' || mapRenderState === 'error');

  return (
    <section
      className={cn(
        'exploration-map-stage flex w-full flex-col lg:h-[580px]',
        shouldRenderLiveMap && !showUnavailableOverlay
          ? 'h-[380px] sm:h-[430px]'
          : 'min-h-[410px] sm:min-h-[440px]',
        isActive && hasCriticalSignal && 'exploration-map-stage--critical',
      )}
      aria-label="Mapa geoespacial 3D da investigação"
      data-testid="exploration-map"
      data-map-mode={
        isDeviceLocation
          ? 'device'
          : isDemonstrative
            ? 'demonstrative'
            : isSimulatedLocation
              ? 'simulated'
              : 'standby'
      }
      data-map-render-state={mapRenderState}
    >
      {/* Live MapLibre GL JS container */}
      {shouldRenderLiveMap && (
        <div
          ref={containerRef}
          className="exploration-map-canvas absolute inset-0 h-full w-full"
          aria-label={
            isDemonstrative
              ? 'Mapa 3D demonstrativo de ruas e edifícios com sinais simulados sobrepostos'
              : 'Mapa 3D urbano com ruas, edifícios reais do OpenStreetMap e sinais simulados sobrepostos'
          }
        />
      )}

      {/* Standby / Acquiring / Pure Simulated / Unavailable visual states */}
      {(!shouldRenderLiveMap || showUnavailableOverlay) && (
        <div className="exploration-map-grid relative flex flex-1 flex-col items-center justify-center px-4 pt-24 pb-20 text-center sm:px-6 sm:pt-20 sm:pb-16">
          {/* Subtle architectural reticle lines */}
          <div
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-border/40"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-border/40"
            aria-hidden="true"
          />

          <div className="relative z-10 flex max-w-[360px] flex-col items-center gap-3 rounded-md border border-border bg-surface/95 px-5 py-5 backdrop-blur-[2px]">
            {isAcquiringLocation ? (
              <>
                <div className="flex size-10 items-center justify-center rounded-full border border-signal-border bg-signal-soft text-signal">
                  <Crosshair className="size-4 animate-pulse" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 text-sm font-semibold text-foreground">
                    Solicitando posição de referência
                  </h2>
                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                    Aguardando leitura pontual do dispositivo para posicionar o mapa urbano 3D.
                  </p>
                </div>
              </>
            ) : showUnavailableOverlay ? (
              <div
                className="flex flex-col items-center gap-2.5"
                data-testid="map-unavailable-state"
              >
                <div className="flex size-10 items-center justify-center rounded-full border border-border bg-surface-elevated text-signal-high">
                  <TriangleAlert className="size-4" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 text-sm font-semibold text-foreground">
                    Mapa 3D indisponível neste ambiente
                  </h2>
                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                    {mapRenderState === 'webgl_unavailable'
                      ? 'WebGL não está disponível neste navegador para renderizar o mapa vetorial 3D. A investigação e o radar complementar continuam ativos.'
                      : 'Não foi possível carregar os tiles cartográficos agora. A investigação e o radar complementar continuam funcionando normalmente.'}
                  </p>
                </div>
                {isDeviceLocation && location && (
                  <p className="m-0 font-mono text-[11px] text-secondary-foreground">
                    Referência pontual: ±{Math.round(location.accuracyMeters)} m
                    {geographySummary.nearestRoad?.name
                      ? ` · ${geographySummary.nearestRoad.name}`
                      : ''}
                  </p>
                )}
              </div>
            ) : isSimulatedLocation ? (
              <div className="flex flex-col items-center gap-3" data-testid="map-simulated-state">
                <div className="flex size-10 items-center justify-center rounded-full border border-border bg-surface-elevated text-signal-high">
                  <MapPin className="size-4" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 text-sm font-semibold text-foreground">
                    Modo simulado — sem posição real
                  </h2>
                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                    {locationNotice ??
                      'A localização real do dispositivo não está disponível dentro do limite de precisão de 150 m.'}
                  </p>
                  <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">
                    Nenhum endereço ou rua foi inventado. O radar complementar continua ativo com
                    sinais simulados.
                  </p>
                </div>

                {!forceMapUnavailable && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 rounded-md border-border bg-surface-elevated px-3 text-xs font-medium text-foreground hover:border-signal-border hover:bg-surface"
                    onClick={() => setIsDemoPreviewOpen(true)}
                    data-testid="open-demo-map-btn"
                  >
                    <Eye className="size-3.5 text-signal" aria-hidden="true" />
                    Pré-visualizar mapa 3D demonstrativo
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2.5" data-testid="map-standby-state">
                <div className="flex size-10 items-center justify-center rounded-full border border-border bg-surface-elevated text-signal">
                  <Compass className="size-4" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 text-sm font-semibold text-foreground">
                    Exploração geoespacial 3D
                  </h2>
                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                    {status === 'ended'
                      ? 'Sessão encerrada. Inicie uma nova investigação para solicitar uma nova referência pontual do dispositivo.'
                      : 'Inicie uma investigação para solicitar a localização aproximada do dispositivo e visualizar ruas, edifícios 3D e sinais simulados.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top HUD Overlay: Location Origin + OSM Context Status + Map View Controls */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <Badge
            variant="outline"
            className={cn(
              'pointer-events-auto max-w-full gap-1.5 rounded-sm border bg-background/90 px-2.5 py-1 text-[11px] font-medium backdrop-blur-[2px]',
              isDeviceLocation
                ? 'border-signal-border text-foreground'
                : isDemonstrative || isSimulatedLocation
                  ? 'border-border text-signal-high'
                  : 'border-border text-muted-foreground',
            )}
            data-testid="map-origin-badge"
          >
            <MapPin
              className={cn(
                'size-3 shrink-0',
                isDeviceLocation
                  ? 'text-signal'
                  : isDemonstrative || isSimulatedLocation
                    ? 'text-signal-high'
                    : 'text-muted-foreground',
              )}
              aria-hidden="true"
            />
            <span className="truncate">{originBadgeLabel}</span>
          </Badge>

          {geographyPillText && (
            <div
              className={cn(
                'pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] backdrop-blur-[2px]',
                geographyStatus === 'error'
                  ? 'border-border bg-background/90 text-muted-foreground'
                  : geographyStatus === 'partial'
                    ? 'border-border bg-background/90 text-signal-high'
                    : 'border-border bg-background/90 text-secondary-foreground',
              )}
              data-testid="map-geography-status"
            >
              <Layers className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{geographyPillText}</span>
            </div>
          )}

          {isDemonstrative && (
            <div
              className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-sm border border-border bg-surface/95 px-2.5 py-1 text-[11px] text-signal-high backdrop-blur-[2px]"
              data-testid="map-demo-banner"
            >
              <span>{DEMONSTRATIVE_URBAN_AREA.label} — não é sua localização real</span>
              <button
                type="button"
                className="underline decoration-dotted underline-offset-2 hover:text-foreground"
                onClick={() => setIsDemoPreviewOpen(false)}
              >
                Voltar ao modo simulado
              </button>
            </div>
          )}
        </div>

        {/* Minimal cartographic view controls (no GPS navigation or routing) */}
        {shouldRenderLiveMap && !showUnavailableOverlay && (
          <div
            className="pointer-events-auto flex shrink-0 flex-col gap-1"
            role="group"
            aria-label="Controles de visualização do mapa"
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                'h-8 w-8 rounded-sm border-border bg-background/90 p-0 font-mono text-[11px] font-medium backdrop-blur-[2px] hover:bg-surface-elevated',
                is3dEnabled ? 'border-signal-border text-signal-accent' : 'text-muted-foreground',
              )}
              onClick={() => setIs3dEnabled((prev) => !prev)}
              aria-pressed={is3dEnabled}
              aria-label={
                is3dEnabled ? 'Alternar mapa para visão 2D' : 'Alternar mapa para visão 3D'
              }
              title={is3dEnabled ? 'Perspectiva 3D ativa' : 'Perspectiva 2D ativa'}
              data-testid="map-pitch-toggle"
            >
              {is3dEnabled ? '3D' : '2D'}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 rounded-sm border-border bg-background/90 p-0 text-secondary-foreground backdrop-blur-[2px] hover:bg-surface-elevated hover:text-foreground"
              onClick={handleRecenter}
              aria-label="Centralizar na posição de referência"
              title="Centralizar na referência"
              data-testid="map-recenter-btn"
            >
              <Crosshair className="size-3.5" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 rounded-sm border-border bg-background/90 p-0 text-secondary-foreground backdrop-blur-[2px] hover:bg-surface-elevated hover:text-foreground"
              onClick={handleZoomIn}
              aria-label="Aumentar zoom do mapa"
              title="Aumentar zoom"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 rounded-sm border-border bg-background/90 p-0 text-secondary-foreground backdrop-blur-[2px] hover:bg-surface-elevated hover:text-foreground"
              onClick={handleZoomOut}
              aria-label="Diminuir zoom do mapa"
              title="Diminuir zoom"
            >
              <Minus className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      {/* Loading banner while MapLibre style is initializing */}
      {shouldRenderLiveMap && mapRenderState === 'loading' && (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-background/55 backdrop-blur-[1px]"
          aria-live="polite"
        >
          <span className="inline-flex items-center gap-2 rounded-sm border border-border bg-surface px-3 py-1.5 font-mono text-xs text-secondary-foreground">
            <Box className="size-3.5 text-signal" aria-hidden="true" />
            Carregando mapa urbano 3D...
          </span>
        </div>
      )}

      {/* Bottom HUD: Explicit visual separation legend & persistent attribution */}
      <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-20 flex flex-wrap items-end justify-between gap-2">
        <div
          className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 rounded-sm border border-border bg-background/90 px-2.5 py-1 text-[10px] text-muted-foreground backdrop-blur-[2px]"
          data-testid="map-legend"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className={cn(
                'size-2 rounded-full',
                hasCriticalSignal && isActive ? 'bg-destructive' : 'bg-signal',
              )}
              aria-hidden="true"
            />
            <span>
              Sinais simulados (ficção)
              {isActive ? ` · ${visibleSignalCount}` : ''}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-full border border-muted-foreground bg-surface-elevated"
              aria-hidden="true"
            />
            <span>
              Elementos urbanos reais (OSM)
              {has3dBuildings && is3dEnabled ? ' · 3D' : ''}
            </span>
          </span>
        </div>

        {/* Always-present fallback attribution when live MapLibre AttributionControl is not mounted */}
        {(!shouldRenderLiveMap || showUnavailableOverlay) && (
          <div
            className="pointer-events-auto rounded-sm border border-border bg-background/90 px-2 py-0.5 text-[10px] text-muted-foreground"
            data-testid="map-attribution"
          >
            {DEFAULT_MAP_ATTRIBUTION}
          </div>
        )}
      </div>

      {/* Screen-reader live summary for spatial & geographic status */}
      <div className="sr-only" aria-live="polite">
        {geographyMessage ??
          (locationFallbackReason ? locationNotice : null) ??
          'Mapa geoespacial pronto.'}
      </div>
    </section>
  );
}
