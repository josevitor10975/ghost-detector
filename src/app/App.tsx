import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  MapPin,
  Play,
  Radar,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  useInvestigation,
  type UseInvestigationOptions,
} from '@/features/exploration/useInvestigation';
import {
  useGeographicContext,
  type UseGeographicContextOptions,
} from '@/features/geography/useGeographicContext';
import { ExplorationMap, type ExplorationMapProps } from '@/features/map/ExplorationMap';
import { GeographicContextPanel } from '@/features/map/GeographicContextPanel';
import { ManifestationAlert } from '@/features/radar/ManifestationAlert';
import { RadarDisplay } from '@/features/radar/RadarDisplay';
import { SignalMeter } from '@/features/radar/SignalMeter';
import { cn } from '@/lib/utils';

export interface AppMapOptions {
  mapStyleUrl?: string;
  forceMapUnavailable?: boolean;
  loadTimeoutMs?: number;
  mapLoader?: ExplorationMapProps['mapLoader'];
  checkWebGLSupported?: ExplorationMapProps['checkWebGLSupported'];
}

export interface AppProps {
  investigationOptions?: UseInvestigationOptions;
  geographicOptions?: UseGeographicContextOptions;
  mapOptions?: AppMapOptions;
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function App({ investigationOptions, geographicOptions, mapOptions }: AppProps = {}) {
  const {
    status,
    isGameOver,
    isAcquiringLocation,
    location,
    locationFallbackReason,
    locationNotice,
    manifestation,
    snapshot,
    lastEvent,
    elapsedSeconds,
    config,
    audioEnabled,
    audioSupported,
    audioStatus,
    toggleAudio,
    start,
    stop,
  } = useInvestigation(investigationOptions);

  const geographicContext = useGeographicContext(status, location, geographicOptions);
  const [isRadarExpanded, setIsRadarExpanded] = useState<boolean>(true);

  const isActive = status === 'active';
  const strongest = snapshot.strongestSignal;

  const statusLabel = isAcquiringLocation
    ? 'Localizando'
    : isGameOver
      ? 'Game Over'
      : status === 'active'
        ? 'Ativa'
        : status === 'ended'
          ? 'Encerrada'
          : 'Pronto';

  const audioButtonLabel = !audioSupported ? 'Sem áudio' : audioEnabled ? 'Som ligado' : 'Som mudo';
  const isAudioOn = audioEnabled && audioSupported;

  const locationSourceLabel = isAcquiringLocation
    ? 'Obtendo localização do dispositivo...'
    : location?.source === 'device'
      ? `Localização do dispositivo (±${Math.round(location.accuracyMeters)} m)`
      : location?.source === 'simulated'
        ? 'Localização simulada'
        : 'Localização solicitada ao iniciar';

  const consoleMessage = isAcquiringLocation
    ? 'Solicitando localização aproximada do dispositivo...'
    : lastEvent
      ? lastEvent.message
      : 'Inicie uma investigação para ativar a exploração 3D e a varredura simulada.';

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-between px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6 lg:max-w-[1220px] lg:px-10 lg:py-8">
      <div className="flex flex-col gap-5 lg:gap-7">
        <header className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <h1 className="m-0 text-[22px] leading-tight font-semibold tracking-[-0.03em] text-foreground lg:text-[26px]">
                Ghost Detector
              </h1>
              <p className="m-0 text-xs text-muted-foreground">
                Exploração geoespacial 3D e instrumento paranormal simulado
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                id="audio-toggle-btn"
                type="button"
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 gap-1.5 rounded-md border border-transparent px-2.5 text-xs font-medium transition-colors active:scale-[0.98]',
                  isAudioOn
                    ? 'text-foreground hover:border-border hover:bg-surface-elevated dark:hover:bg-surface-elevated'
                    : 'text-muted-foreground hover:border-border hover:bg-surface-elevated hover:text-foreground dark:hover:bg-surface-elevated',
                )}
                onClick={toggleAudio}
                disabled={!audioSupported}
                aria-pressed={isAudioOn}
                aria-label={
                  !audioSupported
                    ? 'Áudio indisponível neste navegador'
                    : audioEnabled
                      ? 'Desativar efeito sonoro'
                      : 'Ativar efeito sonoro'
                }
              >
                {isAudioOn ? (
                  <Volume2 className="size-3.5 text-signal" aria-hidden="true" />
                ) : (
                  <VolumeX className="size-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{audioButtonLabel}</span>
                <span className="sm:hidden">{isAudioOn ? 'Som' : 'Mudo'}</span>
              </Button>

              <Badge
                variant={isGameOver ? 'destructive' : isActive ? 'outline' : 'secondary'}
                className={cn(
                  'h-7 gap-1.5 rounded-full px-3 text-xs font-medium',
                  isActive && 'border-signal-border bg-signal-soft text-signal dark:bg-signal-soft',
                  isGameOver &&
                    'border-destructive-border bg-destructive-soft text-destructive dark:bg-destructive-soft',
                  !isActive &&
                    !isGameOver &&
                    'border-border bg-surface text-muted-foreground dark:bg-surface',
                )}
                data-testid="investigation-status"
              >
                {isActive && (
                  <span className="size-1.5 rounded-full bg-signal-accent" aria-hidden="true" />
                )}
                {statusLabel}
              </Badge>
            </div>
          </div>

          <Separator />
        </header>

        <main className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.95fr)] lg:items-start lg:gap-8">
          {/* Primary Exploration Surface: 3D Geospatial Map (or Game Over Alert) */}
          <div className="flex w-full flex-col gap-4">
            {isGameOver && manifestation ? (
              <ManifestationAlert manifestation={manifestation} audioStatus={audioStatus} />
            ) : (
              <ExplorationMap
                status={status}
                isAcquiringLocation={isAcquiringLocation}
                location={location}
                locationFallbackReason={locationFallbackReason}
                locationNotice={locationNotice}
                signals={snapshot.signals}
                hasCriticalSignal={snapshot.hasCriticalSignal}
                geographyStatus={geographicContext.status}
                geographyFeatures={geographicContext.features}
                geographySummary={geographicContext.summary}
                geographyMessage={geographicContext.message}
                mapStyleUrl={mapOptions?.mapStyleUrl}
                forceMapUnavailable={mapOptions?.forceMapUnavailable}
                loadTimeoutMs={mapOptions?.loadTimeoutMs}
                mapLoader={mapOptions?.mapLoader}
                checkWebGLSupported={mapOptions?.checkWebGLSupported}
              />
            )}

            <GeographicContextPanel
              isActive={isActive}
              locationSource={location?.source ?? null}
              status={geographicContext.status}
              summary={geographicContext.summary}
              message={geographicContext.message}
              onRetry={geographicContext.retry}
            />
          </div>

          {/* Right / Secondary Instrument Column: Telemetry, Controls, and Complementary Radar */}
          <section
            className="flex flex-col gap-5"
            aria-label="Leituras, controles e radar complementar da investigação"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">
                    Distância estimada (simulada)
                  </span>
                  <strong
                    className={cn(
                      'font-mono text-3xl leading-none font-medium tracking-[-0.03em] text-foreground tabular-nums lg:text-4xl',
                      isActive && snapshot.hasCriticalSignal && 'text-destructive',
                      isActive && !snapshot.hasCriticalSignal && strongest && 'text-signal-accent',
                    )}
                    data-testid="closest-distance"
                  >
                    {isActive && strongest ? `~${Math.round(strongest.distanceMeters)} m` : '--'}
                  </strong>
                </div>

                <div className="flex items-end gap-5">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-muted-foreground">Direção</span>
                    <strong
                      className="font-mono text-sm font-medium whitespace-nowrap text-foreground tabular-nums"
                      data-testid="closest-bearing"
                    >
                      {isActive && strongest
                        ? `${strongest.cardinalDirection} ${String(strongest.bearingDegrees).padStart(3, '0')}°`
                        : '--'}
                    </strong>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-muted-foreground">Duração</span>
                    <strong
                      className="font-mono text-sm font-medium whitespace-nowrap text-foreground tabular-nums"
                      data-testid="investigation-elapsed"
                    >
                      {status === 'idle' ? '00:00' : formatElapsed(elapsedSeconds)}
                    </strong>
                  </div>
                </div>
              </div>

              <Separator />

              <SignalMeter
                intensity={isActive ? snapshot.overallIntensity : 0}
                level={isActive ? snapshot.overallLevel : 'none'}
              />

              <div className="flex flex-col gap-1.5" aria-label="Origem da localização">
                <div
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                  data-testid="location-source"
                >
                  <MapPin
                    className={cn(
                      'size-3.5 shrink-0',
                      location?.source === 'device'
                        ? 'text-signal'
                        : location?.source === 'simulated'
                          ? 'text-signal-high'
                          : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      (location?.source === 'device' || location?.source === 'simulated') &&
                        'font-medium text-secondary-foreground',
                    )}
                  >
                    {locationSourceLabel}
                  </span>
                </div>

                {isActive && locationFallbackReason && locationNotice && (
                  <p
                    className="m-0 text-xs leading-relaxed text-muted-foreground"
                    data-testid="location-notice"
                  >
                    {locationNotice}
                  </p>
                )}
              </div>

              <div
                className={cn(
                  'flex min-h-11 items-center gap-2.5 rounded-sm border border-border border-l-2 bg-surface px-3.5 py-2.5 font-mono text-xs leading-relaxed',
                  isGameOver
                    ? 'border-destructive-border border-l-destructive bg-destructive-soft text-destructive'
                    : snapshot.hasCriticalSignal && isActive
                      ? 'border-l-destructive text-foreground'
                      : isActive
                        ? 'border-l-signal text-foreground'
                        : 'border-l-border text-muted-foreground',
                )}
                role="status"
                aria-live="polite"
                data-testid="event-log"
              >
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    isGameOver || (snapshot.hasCriticalSignal && isActive)
                      ? 'bg-destructive'
                      : isActive
                        ? 'bg-signal'
                        : 'bg-muted-foreground/50',
                  )}
                  aria-hidden="true"
                />
                <span>{consoleMessage}</span>
              </div>

              <div className="pt-0.5">
                {isActive ? (
                  <Button
                    id="investigation-toggle-btn"
                    type="button"
                    variant="outline"
                    size="lg"
                    className="h-11 w-full gap-2 rounded-md border-destructive-border bg-surface text-sm font-medium text-destructive transition-colors hover:bg-destructive-soft hover:text-destructive active:scale-[0.99] dark:border-destructive-border dark:bg-surface dark:hover:bg-destructive-soft"
                    onClick={stop}
                  >
                    <Square className="size-3.5" aria-hidden="true" />
                    Encerrar investigação
                  </Button>
                ) : (
                  <Button
                    id="investigation-toggle-btn"
                    type="button"
                    variant="default"
                    size="lg"
                    disabled={isAcquiringLocation}
                    className="h-11 w-full gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:scale-[0.99]"
                    onClick={start}
                  >
                    {status === 'ended' ? (
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="size-3.5" aria-hidden="true" />
                    )}
                    {isAcquiringLocation
                      ? 'Obtendo localização...'
                      : isGameOver
                        ? 'Iniciar nova investigação'
                        : status === 'ended'
                          ? 'Nova investigação'
                          : 'Iniciar investigação'}
                  </Button>
                )}
              </div>
            </div>

            {!isGameOver && (
              <div
                className="flex flex-col gap-3 rounded-md border border-border bg-surface/65 px-4 py-3.5"
                data-testid="complementary-radar-section"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radar className="size-3.5 text-signal" aria-hidden="true" />
                    <span className="text-xs font-medium text-secondary-foreground">
                      Radar complementar
                    </span>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 rounded-sm px-2 text-[11px] text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                    onClick={() => setIsRadarExpanded((prev) => !prev)}
                    aria-expanded={isRadarExpanded}
                    aria-controls="complementary-radar-body"
                    data-testid="radar-toggle-btn"
                  >
                    <span>{isRadarExpanded ? 'Recolher' : 'Expandir'}</span>
                    {isRadarExpanded ? (
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </div>

                {isRadarExpanded && (
                  <div id="complementary-radar-body" className="pt-1">
                    <RadarDisplay
                      compact
                      status={status}
                      signals={snapshot.signals}
                      detectionRadiusMeters={config.detectionRadiusMeters}
                      criticalDistanceMeters={config.criticalDistanceMeters}
                      maxEntities={config.maxEntities}
                      hasCriticalSignal={snapshot.hasCriticalSignal}
                      locationSource={location?.source ?? null}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      </div>

      <footer className="mt-8 flex flex-col gap-3 text-xs leading-relaxed text-muted-foreground lg:mt-10">
        <Separator />
        <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-2 lg:gap-8">
          <p className="m-0 max-w-[68ch]">
            <strong className="font-medium text-secondary-foreground">Simulação fictícia:</strong>{' '}
            todos os sinais, distâncias e entidades são simulados para entretenimento. Ruas e
            edifícios reais vêm do OpenStreetMap (ODbL) apenas como contexto visual.
          </p>
          <p className="m-0 max-w-[68ch]">
            <strong className="font-medium text-secondary-foreground">Segurança:</strong> pare em um
            local seguro para olhar a tela. Nunca atravesse ruas, corra ou entre em propriedades
            privadas ou áreas restritas.
          </p>
        </div>
      </footer>
    </div>
  );
}
