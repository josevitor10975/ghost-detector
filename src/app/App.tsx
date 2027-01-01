import {
  Clock,
  Compass,
  Play,
  Radar,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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

  const audioButtonLabel = !audioSupported
    ? 'Sem áudio'
    : audioEnabled
      ? 'Som: Ligado'
      : 'Som: Mudo';

  const isAudioOn = audioEnabled && audioSupported;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-between gap-4 px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] md:justify-center md:py-10">
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-lg border transition-colors',
                  isGameOver
                    ? 'border-destructive-border bg-destructive-soft text-destructive'
                    : isActive
                      ? 'border-signal-border bg-signal-soft text-signal'
                      : 'border-border bg-secondary text-foreground',
                )}
                aria-hidden="true"
              >
                <Radar className="size-4" />
              </span>
              <h1 className="m-0 text-xl font-semibold tracking-tight text-foreground">
                Ghost Detector
              </h1>
            </div>

            <Badge
              variant={isGameOver ? 'destructive' : isActive ? 'outline' : 'secondary'}
              className={cn(
                'h-6 gap-1.5 rounded-full px-2.5 font-mono text-[11px] font-semibold tracking-[0.06em] uppercase',
                isActive && 'border-signal-border bg-signal-soft text-signal dark:bg-signal-soft',
                isGameOver &&
                  'border-destructive-border bg-destructive-soft text-destructive dark:bg-destructive-soft',
              )}
              data-testid="investigation-status"
            >
              {isActive && <span className="size-1.5 rounded-full bg-signal" aria-hidden="true" />}
              {statusLabel}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="m-0 font-mono text-xs text-muted-foreground">
              v0.1 · Radar em modo simulado
            </p>
            <Button
              id="audio-toggle-btn"
              type="button"
              variant="ghost"
              size="sm"
              className={cn(
                'h-7 gap-1.5 rounded-lg border px-2.5 font-mono text-[11px] font-medium',
                isAudioOn
                  ? 'border-border bg-card text-foreground hover:bg-secondary dark:hover:bg-secondary'
                  : 'border-transparent bg-secondary/70 text-muted-foreground hover:bg-secondary dark:hover:bg-secondary',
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
              {audioButtonLabel}
            </Button>
          </div>
        </header>

        <main className="flex flex-col gap-3.5">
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

          <Card
            className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.3)] ring-0"
            aria-label="Leituras do detector"
          >
            <div className="grid grid-cols-3 divide-x divide-border">
              <div className="flex flex-col gap-1 pr-2">
                <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Radar className="size-3" aria-hidden="true" />
                  Distância
                </span>
                <strong
                  className={cn(
                    'font-mono text-sm font-semibold text-foreground tabular-nums whitespace-nowrap',
                    isActive && snapshot.hasCriticalSignal && 'text-destructive',
                  )}
                  data-testid="closest-distance"
                >
                  {isActive && strongest ? `~${Math.round(strongest.distanceMeters)} m` : '--'}
                </strong>
              </div>

              <div className="flex flex-col gap-1 px-3">
                <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Compass className="size-3" aria-hidden="true" />
                  Direção
                </span>
                <strong
                  className="font-mono text-sm font-semibold text-foreground tabular-nums whitespace-nowrap"
                  data-testid="closest-bearing"
                >
                  {isActive && strongest
                    ? `${strongest.cardinalDirection} · ${String(strongest.bearingDegrees).padStart(3, '0')}°`
                    : '--'}
                </strong>
              </div>

              <div className="flex flex-col gap-1 pl-3">
                <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Clock className="size-3" aria-hidden="true" />
                  Duração
                </span>
                <strong
                  className="font-mono text-sm font-semibold text-foreground tabular-nums whitespace-nowrap"
                  data-testid="investigation-elapsed"
                >
                  {status === 'idle' ? '00:00' : formatElapsed(elapsedSeconds)}
                </strong>
              </div>
            </div>

            <Separator />

            <SignalMeter
              intensity={isActive ? snapshot.overallIntensity : 0}
              level={isActive ? snapshot.overallLevel : 'none'}
            />

            <p
              className={cn(
                'm-0 flex min-h-10 items-center rounded-lg border px-3 py-2 font-mono text-xs leading-snug',
                isGameOver
                  ? 'border-destructive-border bg-destructive-soft text-destructive'
                  : 'border-border/70 bg-secondary/60 text-muted-foreground',
              )}
              role="status"
              aria-live="polite"
              data-testid="event-log"
            >
              {lastEvent
                ? lastEvent.message
                : 'Inicie uma investigação para ativar a varredura simulada.'}
            </p>
          </Card>

          <div>
            {isActive ? (
              <Button
                id="investigation-toggle-btn"
                type="button"
                variant="outline"
                size="lg"
                className="h-12 w-full gap-2 rounded-xl border-destructive-border bg-card text-sm font-semibold text-destructive shadow-xs hover:bg-destructive-soft hover:text-destructive dark:border-destructive-border dark:bg-card dark:hover:bg-destructive-soft"
                onClick={stop}
              >
                <Square className="size-4" aria-hidden="true" />
                Encerrar investigação
              </Button>
            ) : (
              <Button
                id="investigation-toggle-btn"
                type="button"
                variant="default"
                size="lg"
                className="h-12 w-full gap-2 rounded-xl text-sm font-semibold shadow-xs"
                onClick={start}
              >
                {status === 'ended' ? (
                  <RotateCcw className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
                {isGameOver
                  ? 'Iniciar nova investigação'
                  : status === 'ended'
                    ? 'Nova investigação'
                    : 'Iniciar investigação'}
              </Button>
            )}
          </div>
        </main>
      </div>

      <footer className="flex flex-col gap-2.5 pt-1 text-xs leading-relaxed text-muted-foreground">
        <Separator />
        <div className="flex items-start gap-2">
          <ShieldAlert
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1">
            <p className="m-0">
              <strong className="font-medium text-foreground">Simulação fictícia:</strong> todos os
              sinais, distâncias e entidades são simulados para entretenimento.
            </p>
            <p className="m-0">
              <strong className="font-medium text-foreground">Segurança:</strong> pare em um local
              seguro para olhar a tela. Nunca atravesse ruas, corra ou entre em propriedades
              privadas ou áreas restritas.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
