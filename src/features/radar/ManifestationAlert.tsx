import type { ManifestationRecord } from '../entities/simulation/simulation';
import type { AudioStatus } from '../exploration/useInvestigation';
import './ManifestationAlert.css';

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
    <section
      className="manifestation-card"
      role="alert"
      aria-live="assertive"
      data-testid="game-over-screen"
    >
      <div className="manifestation-card__visual" aria-hidden="true">
        <svg className="manifestation-svg" viewBox="0 0 180 180">
          <defs>
            <radialGradient id="manifestation-aura" cx="50%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#ff5a67" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#ff5a67" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#ff5a67" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="90" cy="90" r="82" fill="url(#manifestation-aura)" />
          <circle cx="90" cy="90" r="70" className="manifestation-ring manifestation-ring--outer" />
          <circle cx="90" cy="90" r="52" className="manifestation-ring manifestation-ring--inner" />

          {/* Abstract spectral silhouette (v0.1 radar interface manifestation) */}
          <path
            d="M90 38 C68 38 56 54 56 78 L56 124 C63 118 70 126 77 121 C83 116 86 126 90 122 C94 126 97 116 103 121 C110 126 117 118 124 124 L124 78 C124 54 112 38 90 38 Z"
            className="manifestation-silhouette"
          />
          <ellipse cx="79" cy="76" rx="4.5" ry="6" className="manifestation-eye" />
          <ellipse cx="101" cy="76" rx="4.5" ry="6" className="manifestation-eye" />
        </svg>
      </div>

      <p className="manifestation-card__eyebrow">MANIFESTAÇÃO DETECTADA</p>
      <h2 className="manifestation-card__title">GAME OVER</h2>

      <p className="manifestation-card__detail" data-testid="manifestation-detail">
        Presença simulada a ~{Math.round(manifestation.distanceMeters)} m · Setor{' '}
        {manifestation.cardinalDirection} ({String(manifestation.bearingDegrees).padStart(3, '0')}°)
      </p>

      <p className="manifestation-card__summary">
        A investigação foi encerrada automaticamente após a manifestação. Você pode iniciar uma nova
        varredura a qualquer momento.
      </p>

      {audioCaption && (
        <p className="manifestation-card__audio-note" data-testid="manifestation-audio-note">
          {audioCaption}
        </p>
      )}
    </section>
  );
}
