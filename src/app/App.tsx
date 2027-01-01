import { Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  useInvestigation,
  type UseInvestigationOptions,
} from '@/features/exploration/useInvestigation';
import { ManifestationAlert } from '@/features/radar/ManifestationAlert';
import { RadarDisplay } from '@/features/radar/RadarDisplay';
import { SignalMeter } from '@/features/radar/SignalMeter';
import { cn } from '@/lib/utils';

export interface AppProps {
  investigationOptions?: UseInvestigationOptions;
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function App({ investigationOptions }: AppProps = {}) {
  const {
    status,
    isGameOver,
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

  const isActive = status === 'active';
  const strongest = snapshot.strongestSignal;

  const statusLabel = isGameOver
    ? 'Game Over'
    : status === 'active'
      ? 'Ativa'
      : status === 'ended'
        ? 'Encerrada'
        : 'Pronto';

  const audioButtonLabel = !audioSupported ? 'Sem áudio' : audioEnabled ? 'Som ligado' : 'Som mudo';

  const isAudioOn = audioEnabled && audioSupported;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-between px-5 pt-[max(20px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] lg:max-w-[920px] lg:px-10 lg:py-12">
      <div className="flex flex-col gap-7 lg:gap-12">
        <header className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <h1 className="m-0 text-[22px] leading-tight font-semibold tracking-[-0.03em] text-foreground lg:text-[26px]">
                Ghost Detector
              </h1>
              <p className="m-0 text-xs text-muted-foreground">
                Instrumento de investigação simulado
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                id="audio-toggle-btn"
                type="button"
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors active:scale-[0.98]',
                  isAudioOn
                    ? 'text-foreground hover:bg-secondary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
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
                  isActive && 'border-signal-border bg-signal-soft text-signal',
                  isGameOver && 'border-destructive-border bg-destructive-soft text-destructive',
                  !isActive && !isGameOver && 'bg-secondary text-muted-foreground',
                )}
                data-testid="investigation-status"
              >
                {isActive && (
                  <span className="size-1.5 rounded-full bg-signal" aria-hidden="true" />
                )}
                {statusLabel}
              </Badge>
            </div>
          </div>

          <Separator />
        </header>

        <main className="grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16">
          <div className="w-full">
            {isGameOver && manifestation ? (
              <ManifestationAlert manifestation={manifestation} audioStatus={audioStatus} />
            ) : (
              <RadarDisplay
                status={status}
                signals={snapshot.signals}
                detectionRadiusMeters={config.detectionRadiusMeters}
                criticalDistanceMeters={config.criticalDistanceMeters}
                maxEntities={config.maxEntities}
                hasCriticalSignal={snapshot.hasCriticalSignal}
              />
            )}
          </div>

          <section
            className="flex flex-col gap-6"
            aria-label="Leituras e controles da investigação"
          >
            <div className="flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">Distância estimada</span>
                  <strong
                    className={cn(
                      'text-3xl leading-none font-medium tracking-[-0.03em] text-foreground tabular-nums lg:text-4xl',
                      isActive && snapshot.hasCriticalSignal && 'text-destructive',
                    )}
                    data-testid="closest-distance"
                  >
                    {isActive && strongest ? `~${Math.round(strongest.distanceMeters)} m` : '--'}
                  </strong>
                </div>

                <div className="flex items-end gap-6">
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

              <p
                className={cn(
                  'm-0 min-h-10 rounded-r-md border-l-2 px-3 py-2 text-xs leading-relaxed',
                  isGameOver
                    ? 'border-l-destructive bg-destructive-soft text-destructive'
                    : isActive
                      ? 'border-l-signal bg-secondary/75 text-foreground'
                      : 'border-l-border bg-secondary/60 text-muted-foreground',
                )}
                role="status"
                aria-live="polite"
                data-testid="event-log"
              >
                {lastEvent
                  ? lastEvent.message
                  : 'Inicie uma investigação para ativar a varredura simulada.'}
              </p>
            </div>

            <div className="pt-1">
              {isActive ? (
                <Button
                  id="investigation-toggle-btn"
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-12 w-full gap-2 rounded-lg border-destructive-border bg-background text-sm font-medium text-destructive transition-colors hover:bg-destructive-soft hover:text-destructive active:scale-[0.99]"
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
                  className="h-12 w-full gap-2 rounded-lg text-sm font-medium transition-colors active:scale-[0.99]"
                  onClick={start}
                >
                  {status === 'ended' ? (
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="size-3.5" aria-hidden="true" />
                  )}
                  {isGameOver
                    ? 'Iniciar nova investigação'
                    : status === 'ended'
                      ? 'Nova investigação'
                      : 'Iniciar investigação'}
                </Button>
              )}
            </div>
          </section>
        </main>
      </div>

      <footer className="mt-8 flex flex-col gap-3 text-xs leading-relaxed text-muted-foreground lg:mt-12">
        <Separator />
        <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-2 lg:gap-8">
          <p className="m-0 max-w-[68ch]">
            <strong className="font-medium text-foreground">Simulação fictícia:</strong> todos os
            sinais, distâncias e entidades são simulados para entretenimento.
          </p>
          <p className="m-0 max-w-[68ch]">
            <strong className="font-medium text-foreground">Segurança:</strong> pare em um local
            seguro para olhar a tela. Nunca atravesse ruas, corra ou entre em propriedades privadas
            ou áreas restritas.
          </p>
        </div>
      </footer>
    </div>
  );
}
