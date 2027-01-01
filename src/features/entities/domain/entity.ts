export type EntityBehavior = 'steady' | 'intermittent' | 'drifting' | 'approaching';

export type InvestigationStatus = 'idle' | 'active' | 'ended';

export type InvestigationEndReason = 'manual' | 'manifestation';

export type SignalIntensityLevel = 'none' | 'low' | 'moderate' | 'high' | 'critical';

export interface SimulationConfig {
  /** Maximum number of simultaneous virtual entities (v0.1: 3). */
  maxEntities: number;
  /** Maximum detection range in virtual meters (v0.1: 100 m). */
  detectionRadiusMeters: number;
  /** Virtual critical proximity threshold in meters (v0.1: 8 m). */
  criticalDistanceMeters: number;
  /** Minimum spawn radius so entities do not appear immediately inside the critical zone. */
  minSpawnDistanceMeters: number;
  /** Maximum spawn radius inside the radar boundary. */
  maxSpawnDistanceMeters: number;
  /** Minimum time between automatic spawns in milliseconds. */
  spawnCooldownMs: number;
  /** Chance to spawn a new entity on an eligible tick when below maxEntities. */
  spawnProbabilityPerTick: number;
  /** Minimum simulated entity lifetime in milliseconds. */
  minLifetimeMs: number;
  /** Maximum simulated entity lifetime in milliseconds. */
  maxLifetimeMs: number;
  /** Per-second probability of an entity vanishing unexpectedly before expiring. */
  vanishChancePerSecond: number;
  /** Probabilistic chance of manifestation when already inside critical distance. */
  manifestationProbability: number;
  /** Minimum virtual distance from the center so entities never collapse to (0, 0). */
  minEntityDistanceMeters: number;
}

export const DEFAULT_SIMULATION_CONFIG: Readonly<SimulationConfig> = {
  maxEntities: 3,
  detectionRadiusMeters: 100,
  criticalDistanceMeters: 8,
  minSpawnDistanceMeters: 18,
  maxSpawnDistanceMeters: 92,
  spawnCooldownMs: 3500,
  spawnProbabilityPerTick: 0.45,
  minLifetimeMs: 18_000,
  maxLifetimeMs: 45_000,
  vanishChancePerSecond: 0.015,
  manifestationProbability: 0.25,
  minEntityDistanceMeters: 2,
};

export interface SimulatedEntity {
  id: string;
  /** Virtual horizontal offset in meters relative to the investigator (+x = East). */
  x: number;
  /** Virtual vertical offset in meters relative to the investigator (+y = North). */
  y: number;
  behavior: EntityBehavior;
  createdAt: number;
  expiresAt: number;
  visible: boolean;
  phaseOffset: number;
  headingRad: number;
  speedMps: number;
  /** Tracks whether a manifestation roll has already been attempted during the current critical-zone entry. */
  criticalAttempted?: boolean;
}

export interface RadarSignal {
  id: string;
  x: number;
  y: number;
  normalizedX: number;
  normalizedY: number;
  distanceMeters: number;
  bearingDegrees: number;
  cardinalDirection: string;
  intensity: number;
  level: SignalIntensityLevel;
  visible: boolean;
  unstable: boolean;
  isWithinCriticalDistance: boolean;
}

const CARDINAL_DIRECTIONS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'] as const;

export function calculateDistanceMeters(x: number, y: number): number {
  return Math.hypot(x, y);
}

export function calculateBearingDegrees(x: number, y: number): number {
  if (x === 0 && y === 0) {
    return 0;
  }
  const radians = Math.atan2(x, y);
  const degrees = (radians * 180) / Math.PI;
  return (degrees + 360) % 360;
}

export function getCardinalDirection(bearingDegrees: number): string {
  const normalized = ((bearingDegrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % CARDINAL_DIRECTIONS.length;
  return CARDINAL_DIRECTIONS[index];
}

export function calculateSignalIntensity(
  distanceMeters: number,
  detectionRadiusMeters: number = DEFAULT_SIMULATION_CONFIG.detectionRadiusMeters,
): number {
  if (detectionRadiusMeters <= 0 || distanceMeters >= detectionRadiusMeters) {
    return 0;
  }
  if (distanceMeters <= 0) {
    return 1;
  }
  const normalized = 1 - distanceMeters / detectionRadiusMeters;
  return Math.max(0, Math.min(1, Number(normalized.toFixed(4))));
}

export function isWithinCriticalDistance(
  distanceMeters: number,
  criticalDistanceMeters: number = DEFAULT_SIMULATION_CONFIG.criticalDistanceMeters,
): boolean {
  return distanceMeters <= criticalDistanceMeters;
}

export function getSignalIntensityLevel(
  distanceMeters: number,
  config: Pick<
    SimulationConfig,
    'detectionRadiusMeters' | 'criticalDistanceMeters'
  > = DEFAULT_SIMULATION_CONFIG,
): SignalIntensityLevel {
  if (distanceMeters > config.detectionRadiusMeters) {
    return 'none';
  }
  if (distanceMeters <= config.criticalDistanceMeters) {
    return 'critical';
  }
  if (distanceMeters <= 25) {
    return 'high';
  }
  if (distanceMeters <= 55) {
    return 'moderate';
  }
  return 'low';
}
