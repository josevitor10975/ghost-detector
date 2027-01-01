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
      return 'Áudio desativado. Manifestação comunicada visualmente.';
    case 'unsupported':
      return 'Áudio indisponível neste navegador. Alerta exibido visualmente.';
    case 'blocked':
      return 'Reprodução de áudio bloqueada pelo navegador. Alerta exibido visualmente.';
    case 'enabled':
      return null;
  }
}

export function ManifestationAlert({ manifestation, audioStatus }: ManifestationAlertProps) {
  const audioCaption = getAudioCaption(audioStatus);

  return (
    <Card
      className="animate-in fade-in mx-auto flex w-full max-w-[380px] flex-col items-center gap-4 rounded-md border border-destructive-border border-t-2 border-t-destructive bg-surface px-6 py-8 text-center shadow-none ring-0 duration-200"
      style={{ backgroundImage: 'var(--manifestation-surface-glow)' }}
      role="alert"
      aria-live="assertive"
      data-testid="game-over-screen"
    >
      <div className="flex size-32 items-center justify-center" aria-hidden="true">
        <svg className="block size-full" viewBox="0 0 180 180">
          <circle
            cx="90"
            cy="90"
            r="74"
            fill="none"
            stroke="var(--destructive-border)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle cx="90" cy="90" r="54" fill="none" stroke="var(--border)" strokeWidth="1" />

          {/* Minimalist technical spectral silhouette driven entirely by theme tokens */}
          <path
            d="M90 38 C68 38 56 54 56 78 L56 124 C63 118 70 126 77 121 C83 116 86 126 90 122 C94 126 97 116 103 121 C110 126 117 118 124 124 L124 78 C124 54 112 38 90 38 Z"
            fill="var(--destructive-soft)"
            stroke="var(--destructive)"
            strokeWidth="1.75"
          />
          <ellipse cx="79" cy="76" rx="4" ry="5.5" fill="var(--destructive)" />
          <ellipse cx="101" cy="76" rx="4" ry="5.5" fill="var(--destructive)" />
        </svg>
      </div>

      <div className="flex flex-col items-center gap-1.5">
        <p className="m-0 text-xs font-medium text-destructive">Manifestação detectada</p>
        <h2 className="m-0 text-3xl font-semibold tracking-[0.06em] text-foreground">GAME OVER</h2>
      </div>

      <p
        className="m-0 rounded-sm border border-destructive-border bg-destructive-soft px-3 py-1.5 text-xs font-medium text-destructive tabular-nums"
        data-testid="manifestation-detail"
      >
        Presença simulada a ~{Math.round(manifestation.distanceMeters)} m, setor{' '}
        {manifestation.cardinalDirection}{' '}
        <span className="font-mono">
          ({String(manifestation.bearingDegrees).padStart(3, '0')}°)
        </span>
      </p>

      <p className="m-0 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
        A investigação foi encerrada automaticamente. Inicie uma nova varredura quando quiser
        continuar.
      </p>

      {audioCaption && (
        <p
          className="m-0 max-w-[36ch] text-xs text-muted-foreground"
          data-testid="manifestation-audio-note"
        >
          {audioCaption}
        </p>
      )}
    </Card>
  );
}
