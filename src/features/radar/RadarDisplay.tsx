import type { InvestigationStatus, RadarSignal } from '@/features/entities/domain/entity';
import type { LocationSource } from '@/features/location/location';
import { cn } from '@/lib/utils';
import './RadarDisplay.css';

export interface RadarDisplayProps {
  status: InvestigationStatus;
  signals: RadarSignal[];
  detectionRadiusMeters: number;
  criticalDistanceMeters: number;
  maxEntities: number;
  hasCriticalSignal: boolean;
  locationSource?: LocationSource | null;
  compact?: boolean;
}

const VIEWBOX_SIZE = 340;
const CENTER = VIEWBOX_SIZE / 2;
const RADAR_RADIUS = 144;
const RING_FRACTIONS = [0.25, 0.5, 0.75, 1] as const;
const DEGREE_TICKS = Array.from({ length: 12 }, (_, index) => index * 30);

function getBlipColorClass(signal: RadarSignal): string {
  if (signal.level === 'critical') {
    return 'radar-blip--critical';
  }
  if (signal.level === 'high') {
    return 'radar-blip--high';
  }
  return 'radar-blip--nominal';
}

export function RadarDisplay({
  status,
  signals,
  detectionRadiusMeters,
  criticalDistanceMeters,
  maxEntities,
  hasCriticalSignal,
  locationSource = null,
  compact = false,
}: RadarDisplayProps) {
  const visibleSignals = signals.filter((signal) => signal.visible);
  const criticalRingRadius = (criticalDistanceMeters / detectionRadiusMeters) * RADAR_RADIUS;
  const isActive = status === 'active';

  const originText =
    locationSource === 'device'
      ? 'com localização aproximada do dispositivo'
      : 'em modo de localização simulada';

  const ariaLabel = isActive
    ? `Radar ativo ${originText} e raio de ${detectionRadiusMeters} metros. ${visibleSignals.length} de ${maxEntities} sinais simulados visíveis.`
    : 'Radar em espera. Inicie uma investigação para acompanhar sinais simulados.';

  return (
    <section
      className={cn('flex flex-col items-center', compact ? 'gap-2.5' : 'gap-4')}
      aria-label="Visor do radar"
    >
      <div className="relative flex w-full items-center justify-center">
        {/* Subtle functional atmospheric halo behind the circular instrument well */}
        <div
          className={cn(
            'radar-stage-halo pointer-events-none absolute inset-0 mx-auto aspect-square w-full transition-opacity duration-500',
            compact ? 'max-w-[244px]' : 'max-w-[360px] lg:max-w-[468px]',
            hasCriticalSignal
              ? 'radar-stage-halo--critical opacity-100'
              : isActive
                ? 'opacity-100'
                : 'opacity-45',
          )}
          aria-hidden="true"
        />

        <svg
          className={cn(
            'radar-svg relative block aspect-square w-full',
            compact ? 'max-w-[224px] lg:max-w-[240px]' : 'max-w-[320px] lg:max-w-[420px]',
          )}
          viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
          role="img"
          aria-label={ariaLabel}
        >
          <defs>
            <radialGradient id="radar-well-gradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--radar-well-center)" />
              <stop offset="68%" stopColor="var(--radar-well-mid)" />
              <stop offset="100%" stopColor="var(--radar-well-edge)" />
            </radialGradient>
            <linearGradient id="radar-sweep-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--signal)" stopOpacity="0" />
              <stop offset="72%" stopColor="var(--signal)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--signal-accent)" stopOpacity="0.28" />
            </linearGradient>
            <clipPath id="radar-disc-clip">
              <circle cx={CENTER} cy={CENTER} r={RADAR_RADIUS} />
            </clipPath>
          </defs>

          {/* Outer hairline frame & integrated dark instrument well */}
          <circle cx={CENTER} cy={CENTER} r={RADAR_RADIUS + 12} className="radar-outer-ring" />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADAR_RADIUS}
            fill="url(#radar-well-gradient)"
            className={cn(
              'radar-disc',
              isActive && 'radar-disc--active',
              hasCriticalSignal && 'radar-disc--critical',
            )}
          />

          {/* Degree ticks along perimeter */}
          {DEGREE_TICKS.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const isCardinal = deg % 90 === 0;
            const inner = RADAR_RADIUS - (isCardinal ? 8 : 4);
            const x1 = CENTER + Math.sin(rad) * inner;
            const y1 = CENTER - Math.cos(rad) * inner;
            const x2 = CENTER + Math.sin(rad) * RADAR_RADIUS;
            const y2 = CENTER - Math.cos(rad) * RADAR_RADIUS;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className={isCardinal ? 'radar-tick radar-tick--major' : 'radar-tick'}
              />
            );
          })}

          {/* Crosshair axes */}
          <line
            x1={CENTER}
            y1={CENTER - RADAR_RADIUS}
            x2={CENTER}
            y2={CENTER + RADAR_RADIUS}
            className="radar-axis"
          />
          <line
            x1={CENTER - RADAR_RADIUS}
            y1={CENTER}
            x2={CENTER + RADAR_RADIUS}
            y2={CENTER}
            className="radar-axis"
          />

          {/* Concentric range rings */}
          {RING_FRACTIONS.map((fraction) => (
            <circle
              key={fraction}
              cx={CENTER}
              cy={CENTER}
              r={RADAR_RADIUS * fraction}
              className="radar-ring"
            />
          ))}

          {/* Virtual critical distance ring (8 m) */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={Math.max(13, criticalRingRadius)}
            className={cn('radar-critical-ring', hasCriticalSignal && 'radar-critical-ring--alert')}
          />

          {/* Controlled emerald-to-lime rotating sweep */}
          {isActive && (
            <g clipPath="url(#radar-disc-clip)">
              <g className="radar-sweep-arm">
                <path
                  d={`M ${CENTER} ${CENTER} L ${CENTER} ${CENTER - RADAR_RADIUS} A ${RADAR_RADIUS} ${RADAR_RADIUS} 0 0 1 ${
                    CENTER + RADAR_RADIUS * Math.sin(Math.PI / 4)
                  } ${CENTER - RADAR_RADIUS * Math.cos(Math.PI / 4)} Z`}
                  fill="url(#radar-sweep-gradient)"
                />
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={CENTER + RADAR_RADIUS * Math.sin(Math.PI / 4)}
                  y2={CENTER - RADAR_RADIUS * Math.cos(Math.PI / 4)}
                  className="radar-sweep-leading-edge"
                />
              </g>
            </g>
          )}

          {/* Cardinal indicators */}
          <text x={CENTER} y={CENTER - RADAR_RADIUS + 20} className="radar-cardinal">
            N
          </text>
          <text x={CENTER + RADAR_RADIUS - 16} y={CENTER + 4} className="radar-cardinal">
            L
          </text>
          <text x={CENTER} y={CENTER + RADAR_RADIUS - 12} className="radar-cardinal">
            S
          </text>
          <text x={CENTER - RADAR_RADIUS + 16} y={CENTER + 4} className="radar-cardinal">
            O
          </text>

          {/* Distance scale labels */}
          <text x={CENTER + 6} y={CENTER - RADAR_RADIUS * 0.5 - 4} className="radar-scale-label">
            {Math.round(detectionRadiusMeters * 0.5)}m
          </text>
          <text x={CENTER + 6} y={CENTER - RADAR_RADIUS * 0.75 - 4} className="radar-scale-label">
            {Math.round(detectionRadiusMeters * 0.75)}m
          </text>

          {/* Center investigator marker */}
          <circle cx={CENTER} cy={CENTER} r={3.5} className="radar-origin" />
          <polygon
            points={`${CENTER},${CENTER - 9.5} ${CENTER - 3.5},${CENTER - 2.5} ${CENTER + 3.5},${CENTER - 2.5}`}
            className="radar-origin-heading"
          />

          {/* Simulated entity signal markers */}
          {isActive &&
            visibleSignals.map((signal) => {
              const cx = CENTER + signal.normalizedX * (RADAR_RADIUS - 9);
              const cy = CENTER - signal.normalizedY * (RADAR_RADIUS - 9);
              const haloRadius = 8 + signal.intensity * 10;
              const colorClass = getBlipColorClass(signal);
              const unstableClass = signal.unstable ? 'radar-blip--unstable' : '';

              return (
                <g
                  key={signal.id}
                  className={`radar-blip ${colorClass} ${unstableClass}`}
                  data-testid="radar-signal-blip"
                  data-signal-id={signal.id}
                  data-signal-level={signal.level}
                >
                  <circle cx={cx} cy={cy} r={haloRadius} className="radar-blip-halo" />
                  <circle cx={cx} cy={cy} r={5} className="radar-blip-core" />
                </g>
              );
            })}
        </svg>

        {!isActive && (
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border border-border bg-surface px-3.5 py-1.5 text-center text-xs font-medium whitespace-nowrap text-muted-foreground"
            aria-hidden="true"
          >
            {status === 'ended' ? 'Varredura encerrada' : 'Radar em espera'}
          </div>
        )}
      </div>

      <div
        className={cn(
          'flex w-full items-center justify-between text-xs text-muted-foreground tabular-nums',
          compact ? 'max-w-[260px]' : 'max-w-[320px] lg:max-w-[420px]',
        )}
        aria-hidden="true"
      >
        <div className="flex items-center gap-4">
          <span>
            Raio{' '}
            <span className="font-mono text-secondary-foreground">{detectionRadiusMeters}m</span>
          </span>
          <span className={cn(hasCriticalSignal && 'font-medium text-destructive')}>
            Zona crítica{' '}
            <span className={cn('font-mono', !hasCriticalSignal && 'text-secondary-foreground')}>
              {criticalDistanceMeters}m
            </span>
          </span>
        </div>
        <span
          className={cn(
            'font-mono',
            visibleSignals.length > 0 && isActive && 'font-medium text-signal',
          )}
        >
          {visibleSignals.length}/{maxEntities} sinais
        </span>
      </div>
    </section>
  );
}
