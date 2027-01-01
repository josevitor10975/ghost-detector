import { Card } from '@/components/ui/card';
import type { InvestigationStatus, RadarSignal } from '@/features/entities/domain/entity';
import { cn } from '@/lib/utils';
import './RadarDisplay.css';

export interface RadarDisplayProps {
  status: InvestigationStatus;
  signals: RadarSignal[];
  detectionRadiusMeters: number;
  criticalDistanceMeters: number;
  maxEntities: number;
  hasCriticalSignal: boolean;
}

const VIEWBOX_SIZE = 320;
const CENTER = VIEWBOX_SIZE / 2;
const RADAR_RADIUS = 134;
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
}: RadarDisplayProps) {
  const visibleSignals = signals.filter((signal) => signal.visible);
  const criticalRingRadius = (criticalDistanceMeters / detectionRadiusMeters) * RADAR_RADIUS;
  const isActive = status === 'active';

  const ariaLabel = isActive
    ? `Radar ativo em modo simulado com raio de ${detectionRadiusMeters} metros. ${visibleSignals.length} de ${maxEntities} sinais visíveis.`
    : 'Radar em espera. Inicie uma investigação para acompanhar sinais simulados.';

  return (
    <Card
      className={cn(
        'relative flex flex-col items-center gap-1.5 rounded-2xl border bg-card px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_rgba(0,0,0,0.03)] ring-0 transition-colors',
        hasCriticalSignal
          ? 'border-destructive-border bg-destructive-soft/20'
          : isActive
            ? 'border-signal-border/80'
            : 'border-border',
      )}
      aria-label="Visor do radar"
    >
      <div
        className="flex w-full items-center justify-between font-mono text-[11px] font-medium tracking-[0.06em] text-muted-foreground tabular-nums"
        aria-hidden="true"
      >
        <span>ALCANCE {detectionRadiusMeters} m</span>
        <span className={cn(hasCriticalSignal && 'font-semibold text-destructive')}>
          CRÍTICO ≤ {criticalDistanceMeters} m
        </span>
      </div>

      <div className="relative flex w-full items-center justify-center">
        <svg
          className="radar-svg block aspect-square w-full max-w-[308px]"
          viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
          role="img"
          aria-label={ariaLabel}
        >
          <defs>
            <radialGradient id="radar-well-gradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#f8faf9" />
              <stop offset="100%" stopColor="#f1f5f3" />
            </radialGradient>
            <linearGradient id="radar-sweep-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#169c57" stopOpacity="0" />
              <stop offset="100%" stopColor="#169c57" stopOpacity="0.22" />
            </linearGradient>
            <clipPath id="radar-disc-clip">
              <circle cx={CENTER} cy={CENTER} r={RADAR_RADIUS} />
            </clipPath>
          </defs>

          {/* Outer instrument rim & porcelain radar disc */}
          <circle cx={CENTER} cy={CENTER} r={RADAR_RADIUS + 10} className="radar-outer-ring" />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADAR_RADIUS}
            fill="url(#radar-well-gradient)"
            className={cn('radar-disc', isActive && 'radar-disc--active')}
          />

          {/* Degree ticks along outer perimeter */}
          {DEGREE_TICKS.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const isCardinal = deg % 90 === 0;
            const inner = RADAR_RADIUS - (isCardinal ? 7 : 4);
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
            r={Math.max(12, criticalRingRadius)}
            className={`radar-critical-ring ${hasCriticalSignal ? 'radar-critical-ring--alert' : ''}`}
          />

          {/* Rotating sweep arm */}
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
          <text x={CENTER} y={CENTER - RADAR_RADIUS + 18} className="radar-cardinal">
            N
          </text>
          <text x={CENTER + RADAR_RADIUS - 15} y={CENTER + 4} className="radar-cardinal">
            L
          </text>
          <text x={CENTER} y={CENTER + RADAR_RADIUS - 10} className="radar-cardinal">
            S
          </text>
          <text x={CENTER - RADAR_RADIUS + 15} y={CENTER + 4} className="radar-cardinal">
            O
          </text>

          {/* Distance scale labels */}
          <text x={CENTER + 5} y={CENTER - RADAR_RADIUS * 0.5 - 3} className="radar-scale-label">
            {Math.round(detectionRadiusMeters * 0.5)}m
          </text>
          <text x={CENTER + 5} y={CENTER - RADAR_RADIUS * 0.75 - 3} className="radar-scale-label">
            {Math.round(detectionRadiusMeters * 0.75)}m
          </text>

          {/* Center investigator marker */}
          <circle cx={CENTER} cy={CENTER} r={4} className="radar-origin" />
          <polygon
            points={`${CENTER},${CENTER - 9} ${CENTER - 3.5},${CENTER - 2} ${CENTER + 3.5},${CENTER - 2}`}
            className="radar-origin-heading"
          />

          {/* Simulated entity signal markers */}
          {isActive &&
            visibleSignals.map((signal) => {
              const cx = CENTER + signal.normalizedX * (RADAR_RADIUS - 8);
              const cy = CENTER - signal.normalizedY * (RADAR_RADIUS - 8);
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
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-card/95 px-3 py-1.5 text-center font-mono text-[11px] font-medium tracking-[0.1em] whitespace-nowrap text-muted-foreground shadow-xs backdrop-blur-xs"
            aria-hidden="true"
          >
            {status === 'ended' ? 'VARREDURA ENCERRADA' : 'RADAR EM ESPERA'}
          </div>
        )}
      </div>

      <div
        className="flex w-full items-center justify-between font-mono text-[11px] font-medium tracking-[0.06em] text-muted-foreground tabular-nums"
        aria-hidden="true"
      >
        <span>MODO SIMULADO</span>
        <span className={cn(visibleSignals.length > 0 && isActive && 'font-semibold text-signal')}>
          SINAIS {visibleSignals.length}/{maxEntities}
        </span>
      </div>
    </Card>
  );
}
