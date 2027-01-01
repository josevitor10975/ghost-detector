import type { SignalIntensityLevel } from '@/features/entities/domain/entity';
import { cn } from '@/lib/utils';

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

const LEVEL_TEXT_CLASSES: Record<SignalIntensityLevel, string> = {
  none: 'text-muted-foreground',
  low: 'text-signal',
  moderate: 'text-signal-accent',
  high: 'text-signal-high',
  critical: 'text-destructive',
};

function getSegmentTone(index: number): string {
  if (index >= 10) {
    return 'bg-destructive';
  }
  if (index >= 8) {
    return 'bg-signal-high';
  }
  if (index >= 5) {
    return 'bg-signal-accent';
  }
  if (index >= 2) {
    return 'bg-signal';
  }
  return 'bg-signal-dim';
}

export function SignalMeter({ intensity, level }: SignalMeterProps) {
  const clamped = Math.max(0, Math.min(1, intensity));
  const percent = Math.round(clamped * 100);
  const litSegments = clamped > 0 ? Math.max(1, Math.round(clamped * TOTAL_SEGMENTS)) : 0;

  return (
    <div
      className="flex flex-col gap-2.5"
      role="meter"
      aria-label="Intensidade do sinal simulado"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${LEVEL_LABELS[level]} (${percent}%)`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted-foreground">Intensidade do sinal</span>
        <span className={cn('text-xs font-medium tabular-nums', LEVEL_TEXT_CLASSES[level])}>
          {LEVEL_LABELS[level]} <span className="font-mono">({percent}%)</span>
        </span>
      </div>

      <div className="grid h-2 grid-cols-12 gap-1" aria-hidden="true">
        {Array.from({ length: TOTAL_SEGMENTS }, (_, index) => {
          const isLit = index < litSegments;
          return (
            <span
              key={index}
              className={cn(
                'rounded-[2px] transition-colors duration-150',
                isLit ? getSegmentTone(index) : 'bg-surface-elevated',
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
