import type { SignalIntensityLevel } from '../entities/domain/entity';
import './SignalMeter.css';

export interface SignalMeterProps {
  intensity: number;
  level: SignalIntensityLevel;
}

const TOTAL_SEGMENTS = 12;

const LEVEL_LABELS: Record<SignalIntensityLevel, string> = {
  none: 'Sem sinal',
  low: 'Fraco',
  moderate: 'Moderado',
  high: 'Forte',
  critical: 'Crítico',
};

function getSegmentTone(index: number): string {
  if (index >= 10) {
    return 'signal-meter__bar--critical';
  }
  if (index >= 7) {
    return 'signal-meter__bar--high';
  }
  return 'signal-meter__bar--nominal';
}

export function SignalMeter({ intensity, level }: SignalMeterProps) {
  const clamped = Math.max(0, Math.min(1, intensity));
  const percent = Math.round(clamped * 100);
  const litSegments = clamped > 0 ? Math.max(1, Math.round(clamped * TOTAL_SEGMENTS)) : 0;

  return (
    <div
      className="signal-meter"
      role="meter"
      aria-label="Intensidade do sinal simulado"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${LEVEL_LABELS[level]} (${percent}%)`}
    >
      <div className="signal-meter__header">
        <span className="signal-meter__title">Intensidade do sinal</span>
        <span className={`signal-meter__reading signal-meter__reading--${level}`}>
          {LEVEL_LABELS[level]} · {percent}%
        </span>
      </div>

      <div className="signal-meter__bars" aria-hidden="true">
        {Array.from({ length: TOTAL_SEGMENTS }, (_, index) => {
          const isLit = index < litSegments;
          return (
            <span
              key={index}
              className={`signal-meter__bar ${isLit ? getSegmentTone(index) : ''}`}
            />
          );
        })}
      </div>
    </div>
  );
}
