import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { ManifestationRecord } from '@/features/entities/simulation/simulation';
import type { AudioStatus } from '@/features/exploration/useInvestigation';

export interface ManifestationAlertProps {
  manifestation: ManifestationRecord;
  audioStatus: AudioStatus;
}

function getAudioCaption(audioStatus: AudioStatus): string | null {
  switch (audioStatus) {
    case 'muted':
      return 'Áudio desativado — manifestação comunicada visualmente.';
    case 'unsupported':
      return 'Áudio indisponível neste navegador — alerta exibido visualmente.';
    case 'blocked':
      return 'Reprodução de áudio bloqueada pelo navegador — alerta exibido visualmente.';
    case 'enabled':
      return null;
  }
}

export function ManifestationAlert({ manifestation, audioStatus }: ManifestationAlertProps) {
  const audioCaption = getAudioCaption(audioStatus);

  return (
    <Card
      className="animate-in fade-in zoom-in-95 flex flex-col items-center gap-3 rounded-2xl border border-destructive-border bg-card px-5 py-6 text-center shadow-[0_1px_2px_rgba(0,0,0,0.35),0_14px_34px_rgba(255,92,103,0.12)] ring-0 duration-200"
      role="alert"
      aria-live="assertive"
      data-testid="game-over-screen"
    >
      <div className="flex size-36 items-center justify-center" aria-hidden="true">
        <svg className="block size-full" viewBox="0 0 180 180">
          <defs>
            <radialGradient id="manifestation-aura-dark" cx="50%" cy="48%" r="50%">
              <stop offset="0%" stopColor="#ff5c67" stopOpacity="0.28" />
              <stop offset="65%" stopColor="#ff5c67" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#ff5c67" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="90" cy="90" r="82" fill="url(#manifestation-aura-dark)" />
          <circle
            cx="90"
            cy="90"
            r="68"
            fill="none"
            stroke="#ff5c67"
            strokeOpacity="0.32"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />
          <circle
            cx="90"
            cy="90"
            r="50"
            fill="none"
            stroke="#ff5c67"
            strokeOpacity="0.45"
            strokeWidth="1.25"
          />

          {/* Abstract spectral silhouette (v0.1 Dark Theme interface manifestation) */}
          <path
            d="M90 38 C68 38 56 54 56 78 L56 124 C63 118 70 126 77 121 C83 116 86 126 90 122 C94 126 97 116 103 121 C110 126 117 118 124 124 L124 78 C124 54 112 38 90 38 Z"
            fill="rgba(255, 92, 103, 0.14)"
            stroke="#ff5c67"
            strokeWidth="2"
          />
          <ellipse cx="79" cy="76" rx="4.5" ry="6" fill="#ff5c67" />
          <ellipse cx="101" cy="76" rx="4.5" ry="6" fill="#ff5c67" />
        </svg>
      </div>

      <Badge
        variant="destructive"
        className="gap-1.5 border border-destructive-border bg-destructive-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-destructive dark:bg-destructive-soft"
      >
        <AlertTriangle className="size-3" aria-hidden="true" />
        MANIFESTAÇÃO DETECTADA
      </Badge>

      <h2 className="m-0 font-mono text-3xl font-bold tracking-[0.08em] text-foreground">
        GAME OVER
      </h2>

      <p
        className="m-0 rounded-lg border border-destructive-border bg-destructive-soft px-3 py-1.5 font-mono text-xs font-medium text-destructive tabular-nums"
        data-testid="manifestation-detail"
      >
        Presença simulada a ~{Math.round(manifestation.distanceMeters)} m · Setor{' '}
        {manifestation.cardinalDirection} ({String(manifestation.bearingDegrees).padStart(3, '0')}°)
      </p>

      <p className="m-0 max-w-[34ch] text-sm text-muted-foreground">
        A investigação foi encerrada automaticamente após a manifestação. Você pode iniciar uma nova
        varredura a qualquer momento.
      </p>

      {audioCaption && (
        <p
          className="m-0 font-mono text-[11px] text-muted-foreground"
          data-testid="manifestation-audio-note"
        >
          {audioCaption}
        </p>
      )}
    </Card>
  );
}
