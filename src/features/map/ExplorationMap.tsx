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
  RefreshCw,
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
import {
  DEFAULT_LOCATION_VALIDATION_CONFIG,
  isReliableDeviceLocation,
  type LocationErrorCode,
  type NormalizedLocation,
} from '@/features/location/location';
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
  isValidLoadedMapStyle,
  resolveMapInstrumentPalette,
} from './mapStyle';
import 'maplibre-gl/dist/maplibre-gl.css';
import './ExplorationMap.css';

export type MapRenderState = 'standby' | 'loading' | 'ready' | 'error' | 'webgl_unavailable';

export type MapFailureReason =
  'webgl_unavailable' | 'style_invalid' | 'tiles_error' | 'timeout' | 'webgl_context_lost';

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
  loadTimeoutMs?: number;
  mapLoader?: typeof loadMapLibre;
  checkWebGLSupported?: typeof isWebGLSupported;
}

const DEFAULT_MAP_LOAD_TIMEOUT_MS = 12_000;
const MAX_3D_PITCH_DEGREES = 60;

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

function applyPerspectiveMode(map: MapLibreMap, enabled3d: boolean, animate: boolean): void {
  const targetPitch = enabled3d ? DEFAULT_MAP_CAMERA.pitch3d : DEFAULT_MAP_CAMERA.pitch2d;

  if (typeof map.stop === 'function') {
    map.stop();
  }

  if (typeof map.setMaxPitch === 'function') {
    map.setMaxPitch(enabled3d ? MAX_3D_PITCH_DEGREES : DEFAULT_MAP_CAMERA.pitch2d);
  }

  if (map.getLayer(MAP_LAYER_IDS.buildings3d)) {
    map.setLayoutProperty(MAP_LAYER_IDS.buildings3d, 'visibility', enabled3d ? 'visible' : 'none');
  }

  if (!animate || prefersReducedMotion()) {
    if (typeof map.setPitch === 'function') {
      map.setPitch(targetPitch);
    } else if (typeof map.easeTo === 'function') {
      map.easeTo({ pitch: targetPitch, duration: 0 });
    }
    return;
  }

  map.easeTo({
    pitch: targetPitch,
    duration: 380,
  });
}

function getMapFailureCopy(reason: MapFailureReason | null): {
  title: string;
  description: string;
  recoverable: boolean;
} {
  switch (reason) {
    case 'webgl_unavailable':
      return {
        title: 'WebGL indisponível neste navegador',
        description:
          'Este dispositivo ou navegador não suporta WebGL para renderizar o mapa vetorial 3D. A investigação e o radar complementar continuam ativos.',
        recoverable: false,
      };
    case 'webgl_context_lost':
      return {
        title: 'Renderização WebGL interrompida',
        description:
          'O contexto gráfico WebGL foi perdido pelo navegador. Você pode tentar recarregar o mapa; a investigação e o radar continuam ativos.',
        recoverable: true,
      };
    case 'style_invalid':
      return {
        title: 'Estilo cartográfico inválido ou incompleto',
        description:
          'O estilo retornado pelo provedor de mapa não pôde ser aplicado com segurança. Nenhum mapa fictício foi substituído; o radar permanece operacional.',
        recoverable: true,
      };
    case 'timeout':
      return {
        title: 'Tempo esgotado ao carregar os tiles do mapa',
        description:
          'O provedor de tiles (OpenFreeMap) não respondeu dentro do limite esperado. A investigação e o radar complementar continuam ativos.',
        recoverable: true,
      };
    case 'tiles_error':
    default:
      return {
        title: 'Falha ao carregar os tiles do mapa',
        description:
          'Não foi possível conectar ao provedor de tiles/estilo cartográfico. A investigação, a localização e o radar complementar continuam funcionando normalmente.',
        recoverable: true,
      };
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
  loadTimeoutMs = DEFAULT_MAP_LOAD_TIMEOUT_MS,
  mapLoader = loadMapLibre,
  checkWebGLSupported = isWebGLSupported,
}: ExplorationMapProps) {
  const isActive = status === 'active';
  const hasReliableDeviceLocation =
    isActive && isReliableDeviceLocation(location, DEFAULT_LOCATION_VALIDATION_CONFIG);
  const hasRejectedDeviceLocation =
    isActive && location?.source === 'device' && !hasReliableDeviceLocation;
  const isSimulatedLocation =
    isActive && (location?.source === 'simulated' || hasRejectedDeviceLocation);

  const [is3dEnabled, setIs3dEnabled] = useState<boolean>(true);
  const [isDemoPreviewOpen, setIsDemoPreviewOpen] = useState<boolean>(false);
  const [has3dBuildings, setHas3dBuildings] = useState<boolean>(false);
  const [mapRenderState, setMapRenderState] = useState<MapRenderState>('standby');
  const [mapErrorReason, setMapErrorReason] = useState<MapFailureReason | null>(null);
  const [tileWarningMessage, setTileWarningMessage] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const styleLoadedRef = useRef<boolean>(false);
  const lastCenteredKeyRef = useRef<string | null>(null);

  // Refs preserve the user's latest selections and callbacks across async MapLibre load callbacks.
  const is3dEnabledRef = useRef<boolean>(is3dEnabled);
  is3dEnabledRef.current = is3dEnabled;
  const mapLoaderRef = useRef(mapLoader);
  mapLoaderRef.current = mapLoader;
  const checkWebGLSupportedRef = useRef(checkWebGLSupported);
  checkWebGLSupportedRef.current = checkWebGLSupported;

  const resolvedStyleUrl = mapStyleUrl ?? resolveDefaultMapStyleUrl();

  // Reset demonstrative preview whenever the session ends or switches to real device location.
  useEffect(() => {
    if (!isSimulatedLocation) {
      setIsDemoPreviewOpen(false);
    }
  }, [isSimulatedLocation]);

  const shouldRenderLiveMap =
    !forceMapUnavailable &&
    (hasReliableDeviceLocation || (isSimulatedLocation && isDemoPreviewOpen));

  const mapOrigin: GeoCoordinates | null = useMemo(() => {
    if (hasReliableDeviceLocation && location) {
      return { latitude: location.latitude, longitude: location.longitude };
    }
    if (isSimulatedLocation && isDemoPreviewOpen) {
      return DEMONSTRATIVE_URBAN_AREA.coordinates;
    }
    return null;
  }, [hasReliableDeviceLocation, isDemoPreviewOpen, isSimulatedLocation, location]);

  const mapOriginRef = useRef<GeoCoordinates | null>(mapOrigin);
  mapOriginRef.current = mapOrigin;

  const isDemonstrative = isSimulatedLocation && isDemoPreviewOpen;
  const accuracyMeters = hasReliableDeviceLocation && location ? location.accuracyMeters : 0;

  const syncMapOverlays = useCallback(
    (map: MapLibreMap) => {
      if (!styleLoadedRef.current) {
        return;
      }

      const playerData = buildPlayerReferenceGeoJson(mapOrigin, accuracyMeters, isDemonstrative);
      const osmData = buildGeographicFeaturesGeoJson(
        hasReliableDeviceLocation ? geographyFeatures : [],
      );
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
      hasReliableDeviceLocation,
      isActive,
      isDemonstrative,
      mapOrigin,
      signals,
    ],
  );

  const syncMapOverlaysRef = useRef(syncMapOverlays);
  syncMapOverlaysRef.current = syncMapOverlays;

  const handleRetryMap = useCallback(() => {
    setTileWarningMessage(null);
    setMapErrorReason(null);
    setRetryAttempt((prev) => prev + 1);
  }, []);

  // Initialize and clean up MapLibre GL JS instance only when a live map viewport is active.
  useEffect(() => {
    if (!shouldRenderLiveMap || !mapOriginRef.current) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      styleLoadedRef.current = false;
      lastCenteredKeyRef.current = null;
      setHas3dBuildings(false);
      setTileWarningMessage(null);
      if (forceMapUnavailable) {
        setMapRenderState('webgl_unavailable');
        setMapErrorReason('webgl_unavailable');
      } else {
        setMapRenderState('standby');
        setMapErrorReason(null);
      }
      return undefined;
    }

    if (!checkWebGLSupportedRef.current()) {
      setMapRenderState('webgl_unavailable');
      setMapErrorReason('webgl_unavailable');
      setTileWarningMessage(null);
      return undefined;
    }

    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    let disposed = false;
    let loadTimer: ReturnType<typeof globalThis.setTimeout> | null = null;
    let canvasEl: HTMLCanvasElement | null = null;

    const clearLoadTimer = () => {
      if (loadTimer !== null) {
        globalThis.clearTimeout(loadTimer);
        loadTimer = null;
      }
    };

    const failInitialLoad = (reason: MapFailureReason) => {
      if (disposed) {
        return;
      }
      clearLoadTimer();
      styleLoadedRef.current = false;
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {
          // Ignore teardown errors on partially initialized map instances.
        }
        mapRef.current = null;
      }
      setHas3dBuildings(false);
      setTileWarningMessage(null);
      setMapErrorReason(reason);
      setMapRenderState('error');
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      if (disposed) {
        return;
      }
      failInitialLoad('webgl_context_lost');
    };

    setMapRenderState('loading');
    setMapErrorReason(null);
    setTileWarningMessage(null);

    loadTimer = globalThis.setTimeout(() => {
      if (!disposed && !styleLoadedRef.current) {
        failInitialLoad('timeout');
      }
    }, loadTimeoutMs);

    void mapLoaderRef
      .current()
      .then((maplibregl) => {
        if (disposed || !containerRef.current) {
          return;
        }

        const initialOrigin = mapOriginRef.current;
        if (!initialOrigin) {
          return;
        }

        const initial3d = is3dEnabledRef.current;
        const map = new maplibregl.Map({
          container: containerRef.current,
          style: resolvedStyleUrl,
          center: [initialOrigin.longitude, initialOrigin.latitude],
          zoom: DEFAULT_MAP_CAMERA.zoom,
          minZoom: DEFAULT_MAP_CAMERA.minZoom,
          maxZoom: DEFAULT_MAP_CAMERA.maxZoom,
          maxPitch: initial3d ? MAX_3D_PITCH_DEGREES : DEFAULT_MAP_CAMERA.pitch2d,
          pitch: initial3d ? DEFAULT_MAP_CAMERA.pitch3d : DEFAULT_MAP_CAMERA.pitch2d,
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
        lastCenteredKeyRef.current = `${initialOrigin.latitude}:${initialOrigin.longitude}`;

        if (typeof map.getCanvas === 'function') {
          canvasEl = map.getCanvas();
          canvasEl?.addEventListener('webglcontextlost', handleContextLost);
        }

        map.on('style.load', () => {
          if (disposed) {
            return;
          }
          clearLoadTimer();

          if (!isValidLoadedMapStyle(map)) {
            failInitialLoad('style_invalid');
            return;
          }

          try {
            const palette = resolveMapInstrumentPalette();
            const extruded = applyDarkInstrumentMapLayers(map, palette);
            styleLoadedRef.current = true;
            setHas3dBuildings(extruded);
            setMapErrorReason(null);
            setTileWarningMessage(null);
            setMapRenderState('ready');

            // Re-apply the user's LATEST 2D/3D preference and overlays in case toggles or
            // simulation updates occurred while MapLibre was still loading.
            applyPerspectiveMode(map, is3dEnabledRef.current, false);
            syncMapOverlaysRef.current(map);
          } catch {
            failInitialLoad('style_invalid');
          }
        });

        map.on('error', (event: { error?: { message?: string; status?: number } }) => {
          if (disposed) {
            return;
          }

          const message = event?.error?.message?.toLowerCase() ?? '';
          const statusCode = event?.error?.status;

          if (!styleLoadedRef.current) {
            const isStyleSyntaxError =
              message.includes('style') &&
              (message.includes('invalid') ||
                message.includes('missing') ||
                message.includes('expected'));
            failInitialLoad(isStyleSyntaxError ? 'style_invalid' : 'tiles_error');
            return;
          }

          // After initial style load, surface transient tile/network failures without wiping the
          // working canvas or confusing tile errors with Overpass/location failures.
          const isTileOrNetworkError =
            statusCode === 0 ||
            (typeof statusCode === 'number' && statusCode >= 400) ||
            message.includes('tile') ||
            message.includes('fetch') ||
            message.includes('network') ||
            message.includes('load');

          if (isTileOrNetworkError) {
            setTileWarningMessage(
              'Falha ao carregar alguns tiles do mapa (OpenFreeMap). O radar segue ativo.',
            );
          }
        });
      })
      .catch(() => {
        if (!disposed) {
          failInitialLoad('tiles_error');
        }
      });

    return () => {
      disposed = true;
      clearLoadTimer();
      styleLoadedRef.current = false;
      canvasEl?.removeEventListener('webglcontextlost', handleContextLost);
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {
          // Ignore teardown errors on unmount.
        }
        mapRef.current = null;
      }
    };
  }, [forceMapUnavailable, loadTimeoutMs, resolvedStyleUrl, retryAttempt, shouldRenderLiveMap]);

  // Automatically attempt map recovery when browser connectivity returns after a tile/timeout error.
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !shouldRenderLiveMap ||
      (mapRenderState !== 'error' && !tileWarningMessage) ||
      mapErrorReason === 'webgl_unavailable'
    ) {
      return undefined;
    }

    const handleOnline = () => {
      setTileWarningMessage(null);
      setMapErrorReason(null);
      setRetryAttempt((prev) => prev + 1);
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [mapErrorReason, mapRenderState, shouldRenderLiveMap, tileWarningMessage]);

  // Recenter smoothly if the reference coordinate changes while the map is already mounted,
  // explicitly preserving the user's current 2D/3D mode.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapOrigin || !styleLoadedRef.current) {
      return;
    }

    const originKey = `${mapOrigin.latitude}:${mapOrigin.longitude}`;
    if (lastCenteredKeyRef.current !== originKey) {
      lastCenteredKeyRef.current = originKey;
      if (typeof map.stop === 'function') {
        map.stop();
      }
      map.easeTo({
        center: [mapOrigin.longitude, mapOrigin.latitude],
        zoom: DEFAULT_MAP_CAMERA.zoom,
        pitch: is3dEnabledRef.current ? DEFAULT_MAP_CAMERA.pitch3d : DEFAULT_MAP_CAMERA.pitch2d,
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

  // Keep MapLibre internal pitch, maxPitch, and 3D building layer synchronized with UI state.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) {
      return;
    }

    applyPerspectiveMode(map, is3dEnabled, true);
  }, [is3dEnabled]);

  const handleRecenter = useCallback(() => {
    const map = mapRef.current;
    if (!map || !mapOrigin) {
      return;
    }
    if (typeof map.stop === 'function') {
      map.stop();
    }
    map.easeTo({
      center: [mapOrigin.longitude, mapOrigin.latitude],
      zoom: DEFAULT_MAP_CAMERA.zoom,
      pitch: is3dEnabledRef.current ? DEFAULT_MAP_CAMERA.pitch3d : DEFAULT_MAP_CAMERA.pitch2d,
      bearing: DEFAULT_MAP_CAMERA.bearing,
      duration: prefersReducedMotion() ? 0 : 450,
    });
  }, [mapOrigin]);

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
    : hasReliableDeviceLocation && location
      ? `Referência do dispositivo · ±${Math.round(location.accuracyMeters)} m (pontual)`
      : isDemonstrative
        ? 'Área demonstrativa · não é sua localização'
        : isSimulatedLocation
          ? 'Localização simulada · sem posição real'
          : 'Mapa 3D em espera';

  const geographyPillText = useMemo(() => {
    if (!hasReliableDeviceLocation) {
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
  }, [geographyStatus, geographySummary.counts, hasReliableDeviceLocation]);

  const showUnavailableOverlay =
    shouldRenderLiveMap && (mapRenderState === 'webgl_unavailable' || mapRenderState === 'error');
  const failureCopy = getMapFailureCopy(mapErrorReason);

  const simulatedExplanation = hasRejectedDeviceLocation
    ? `Posição do dispositivo rejeitada por precisão acima de ${DEFAULT_LOCATION_VALIDATION_CONFIG.maxAccuracyMeters} m ou coordenadas inválidas. Operando em modo simulado.`
    : (locationNotice ??
      `A localização real do dispositivo não está disponível dentro do limite de precisão de ${DEFAULT_LOCATION_VALIDATION_CONFIG.maxAccuracyMeters} m.`);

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
        hasReliableDeviceLocation
          ? 'device'
          : isDemonstrative
            ? 'demonstrative'
            : isSimulatedLocation
              ? 'simulated'
              : 'standby'
      }
      data-map-render-state={mapRenderState}
      data-map-view-mode={is3dEnabled ? '3d' : '2d'}
      data-map-error-reason={mapErrorReason ?? ''}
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
                  <h2 className="m-0 text-sm font-semibold text-foreground">{failureCopy.title}</h2>
                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                    {failureCopy.description}
                  </p>
                </div>
                {hasReliableDeviceLocation && location && (
                  <p className="m-0 font-mono text-[11px] text-secondary-foreground">
                    Referência pontual: ±{Math.round(location.accuracyMeters)} m
                    {geographySummary.nearestRoad?.name
                      ? ` · ${geographySummary.nearestRoad.name}`
                      : ''}
                  </p>
                )}
                {failureCopy.recoverable && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 rounded-md border-border bg-surface-elevated px-3 text-xs font-medium text-foreground hover:border-signal-border hover:bg-surface"
                    onClick={handleRetryMap}
                    data-testid="map-retry-btn"
                  >
                    <RefreshCw className="size-3.5 text-signal" aria-hidden="true" />
                    Tentar novamente
                  </Button>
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
                    {simulatedExplanation}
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

      {/* Top HUD Overlay: Location Origin + OSM Context Status + Tile Warning + Map View Controls */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <Badge
            variant="outline"
            className={cn(
              'pointer-events-auto max-w-full gap-1.5 rounded-sm border bg-background/90 px-2.5 py-1 text-[11px] font-medium backdrop-blur-[2px]',
              hasReliableDeviceLocation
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
                hasReliableDeviceLocation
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

          {tileWarningMessage && !showUnavailableOverlay && (
            <div
              className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-sm border border-border bg-surface/95 px-2.5 py-1 text-[11px] text-signal-high backdrop-blur-[2px]"
              data-testid="map-tile-warning"
            >
              <span>{tileWarningMessage}</span>
              <button
                type="button"
                className="underline decoration-dotted underline-offset-2 hover:text-foreground"
                onClick={handleRetryMap}
                data-testid="map-tile-retry-btn"
              >
                Tentar novamente
              </button>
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
              disabled={mapRenderState !== 'ready'}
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
              disabled={mapRenderState !== 'ready'}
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
              disabled={mapRenderState !== 'ready'}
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
          data-testid="map-loading-banner"
        >
          <span className="inline-flex items-center gap-2 rounded-sm border border-border bg-surface px-3 py-1.5 font-mono text-xs text-secondary-foreground">
            <Box className="size-3.5 text-signal" aria-hidden="true" />
            Carregando mapa urbano {is3dEnabled ? '3D' : '2D'}...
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
        {mapErrorReason
          ? failureCopy.title
          : (tileWarningMessage ??
            geographyMessage ??
            (locationFallbackReason ? locationNotice : null) ??
            'Mapa geoespacial pronto.')}
      </div>
    </section>
  );
}
