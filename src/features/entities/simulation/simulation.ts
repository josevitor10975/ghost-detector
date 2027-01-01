import {
  DEFAULT_SIMULATION_CONFIG,
  calculateBearingDegrees,
  calculateDistanceMeters,
  calculateSignalIntensity,
  getCardinalDirection,
  getSignalIntensityLevel,
  isWithinCriticalDistance,
  type EntityBehavior,
  type InvestigationEndReason,
  type InvestigationStatus,
  type RadarSignal,
  type SignalIntensityLevel,
  type SimulatedEntity,
  type SimulationConfig,
} from '../domain/entity';
import type { NormalizedLocation } from '../../location/location';

export type RandomFn = () => number;

export type SimulationEventType =
  | 'investigation_started'
  | 'investigation_ended'
  | 'signal_detected'
  | 'signal_vanished'
  | 'signal_unstable'
  | 'critical_proximity'
  | 'entity_manifested';

export interface SimulationEvent {
  type: SimulationEventType;
  timestamp: number;
  message: string;
  entityId?: string;
}

export interface ManifestationRecord {
  entityId: string;
  distanceMeters: number;
  bearingDegrees: number;
  cardinalDirection: string;
  timestamp: number;
}

export interface SimulationState {
  status: InvestigationStatus;
  endReason: InvestigationEndReason | null;
  startedAt: number | null;
  lastTickAt: number | null;
  lastSpawnAt: number | null;
  nextEntitySeq: number;
  entities: SimulatedEntity[];
  lastEvent: SimulationEvent | null;
  manifestation: ManifestationRecord | null;
  referenceLocation: NormalizedLocation | null;
}

export interface RadarSnapshot {
  signals: RadarSignal[];
  strongestSignal: RadarSignal | null;
  overallIntensity: number;
  overallLevel: SignalIntensityLevel;
  activeCount: number;
  visibleCount: number;
  hasCriticalSignal: boolean;
}

const MAX_TICK_DT_SECONDS = 5;
const INTERMITTENT_CYCLE_MS = 4000;
const INTERMITTENT_VISIBLE_RATIO = 0.65;
const BEHAVIORS: readonly EntityBehavior[] = ['steady', 'intermittent', 'drifting', 'approaching'];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function randomInRange(rng: RandomFn, min: number, max: number): number {
  return min + clamp(rng(), 0, 0.999999) * (max - min);
}

function pickBehavior(rng: RandomFn): EntityBehavior {
  const index = Math.floor(clamp(rng(), 0, 0.999999) * BEHAVIORS.length);
  return BEHAVIORS[index];
}

function getSpeedForBehavior(behavior: EntityBehavior, rng: RandomFn): number {
  switch (behavior) {
    case 'steady':
      return 0;
    case 'intermittent':
      return randomInRange(rng, 0.2, 0.6);
    case 'drifting':
      return randomInRange(rng, 0.8, 1.8);
    case 'approaching':
      return randomInRange(rng, 1.1, 2.2);
  }
}

export function createInitialSimulationState(): SimulationState {
  return {
    status: 'idle',
    endReason: null,
    startedAt: null,
    lastTickAt: null,
    lastSpawnAt: null,
    nextEntitySeq: 1,
    entities: [],
    lastEvent: null,
    manifestation: null,
    referenceLocation: null,
  };
}

export function spawnEntity(
  sequence: number,
  now: number,
  rng: RandomFn = Math.random,
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG,
): SimulatedEntity {
  const angleRad = randomInRange(rng, 0, Math.PI * 2);
  const distance = randomInRange(
    rng,
    config.minSpawnDistanceMeters,
    Math.min(config.maxSpawnDistanceMeters, config.detectionRadiusMeters),
  );
  const behavior = pickBehavior(rng);
  const lifetimeMs = randomInRange(rng, config.minLifetimeMs, config.maxLifetimeMs);

  return {
    id: `sig-${sequence}`,
    x: Number((Math.sin(angleRad) * distance).toFixed(2)),
    y: Number((Math.cos(angleRad) * distance).toFixed(2)),
    behavior,
    createdAt: now,
    expiresAt: now + Math.round(lifetimeMs),
    visible: true,
    phaseOffset: randomInRange(rng, 0, INTERMITTENT_CYCLE_MS),
    headingRad: randomInRange(rng, 0, Math.PI * 2),
    speedMps: getSpeedForBehavior(behavior, rng),
    criticalAttempted: false,
  };
}

export function startInvestigation(
  state: SimulationState,
  now: number,
  rng: RandomFn = Math.random,
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG,
  referenceLocation: NormalizedLocation | null = null,
): SimulationState {
  const initialCount = Math.min(config.maxEntities, rng() < 0.55 ? 2 : 1);
  let nextSeq = state.nextEntitySeq;
  const entities: SimulatedEntity[] = [];

  for (let i = 0; i < initialCount; i += 1) {
    entities.push(spawnEntity(nextSeq, now, rng, config));
    nextSeq += 1;
  }

  return {
    status: 'active',
    endReason: null,
    startedAt: now,
    lastTickAt: now,
    lastSpawnAt: now,
    nextEntitySeq: nextSeq,
    entities,
    manifestation: null,
    referenceLocation,
    lastEvent: {
      type: 'investigation_started',
      timestamp: now,
      message:
        entities.length > 1
          ? `${entities.length} sinais simulados detectados no perímetro.`
          : '1 sinal simulado detectado no perímetro.',
    },
  };
}

export function stopInvestigation(state: SimulationState, now: number): SimulationState {
  if (state.status !== 'active') {
    return state;
  }

  return {
    ...state,
    status: 'ended',
    endReason: 'manual',
    lastTickAt: now,
    entities: [],
    manifestation: null,
    referenceLocation: null,
    lastEvent: {
      type: 'investigation_ended',
      timestamp: now,
      message: 'Investigação encerrada pelo investigador.',
    },
  };
}

function advanceEntity(
  entity: SimulatedEntity,
  now: number,
  dtSeconds: number,
  rng: RandomFn,
  config: SimulationConfig,
): SimulatedEntity {
  let { x, y, headingRad, visible } = entity;

  if (entity.behavior === 'intermittent') {
    const elapsed = now - entity.createdAt + entity.phaseOffset;
    const cyclePosition = (elapsed % INTERMITTENT_CYCLE_MS) / INTERMITTENT_CYCLE_MS;
    visible = cyclePosition < INTERMITTENT_VISIBLE_RATIO;
    const step = entity.speedMps * dtSeconds;
    x += Math.sin(headingRad) * step;
    y += Math.cos(headingRad) * step;
  } else if (entity.behavior === 'drifting') {
    const turnDelta = (rng() - 0.5) * 0.8 * dtSeconds;
    headingRad = (headingRad + turnDelta + Math.PI * 2) % (Math.PI * 2);
    const step = entity.speedMps * dtSeconds;
    const nextX = x + Math.sin(headingRad) * step;
    const nextY = y + Math.cos(headingRad) * step;
    const nextDist = calculateDistanceMeters(nextX, nextY);

    if (nextDist > config.detectionRadiusMeters * 0.94) {
      // Gently steer back toward the center when nearing the radar rim.
      headingRad = Math.atan2(-x, -y);
      x += Math.sin(headingRad) * step;
      y += Math.cos(headingRad) * step;
    } else {
      x = nextX;
      y = nextY;
    }
    visible = true;
  } else if (entity.behavior === 'approaching') {
    const distance = calculateDistanceMeters(x, y);
    if (distance > config.minEntityDistanceMeters) {
      const step = Math.min(entity.speedMps * dtSeconds, distance - config.minEntityDistanceMeters);
      const ratio = (distance - step) / distance;
      x *= ratio;
      y *= ratio;
    }
    visible = true;
  } else {
    visible = true;
  }

  return {
    ...entity,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    headingRad,
    visible,
  };
}

export function tickSimulation(
  state: SimulationState,
  now: number,
  rng: RandomFn = Math.random,
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG,
): SimulationState {
  if (state.status !== 'active') {
    return state;
  }

  const previousTick = state.lastTickAt ?? now;
  const rawDtSeconds = Math.max(0, (now - previousTick) / 1000);
  const dtSeconds = Math.min(rawDtSeconds, MAX_TICK_DT_SECONDS);

  let nextEvent = state.lastEvent;
  let vanishedCount = 0;
  let becameUnstable = false;
  let enteredCritical = false;

  const updatedEntities: SimulatedEntity[] = [];

  for (const entity of state.entities) {
    const expired = now >= entity.expiresAt;
    const vanishedUnexpectedly =
      dtSeconds > 0 && rng() < clamp(config.vanishChancePerSecond * dtSeconds, 0, 1);

    if (expired || vanishedUnexpectedly) {
      vanishedCount += 1;
      continue;
    }

    const wasVisible = entity.visible;
    const wasCritical = isWithinCriticalDistance(
      calculateDistanceMeters(entity.x, entity.y),
      config.criticalDistanceMeters,
    );

    const moved = advanceEntity(entity, now, dtSeconds, rng, config);
    const movedDistance = calculateDistanceMeters(moved.x, moved.y);

    if (movedDistance > config.detectionRadiusMeters) {
      vanishedCount += 1;
      continue;
    }

    if (wasVisible && !moved.visible) {
      becameUnstable = true;
    }

    const inCriticalZone = isWithinCriticalDistance(movedDistance, config.criticalDistanceMeters);

    if (!inCriticalZone) {
      updatedEntities.push({
        ...moved,
        criticalAttempted: false,
      });
      continue;
    }

    const alreadyAttempted = Boolean(entity.criticalAttempted);

    if (moved.visible && !alreadyAttempted) {
      const manifested = evaluateManifestationCondition(moved, rng, config);

      if (manifested) {
        const bearingDegrees = Math.round(calculateBearingDegrees(moved.x, moved.y)) % 360;
        const cardinalDirection = getCardinalDirection(bearingDegrees);
        const roundedDistance = Number(movedDistance.toFixed(1));
        const manifestation: ManifestationRecord = {
          entityId: moved.id,
          distanceMeters: roundedDistance,
          bearingDegrees,
          cardinalDirection,
          timestamp: now,
        };

        return {
          ...state,
          status: 'ended',
          endReason: 'manifestation',
          lastTickAt: now,
          entities: [],
          manifestation,
          referenceLocation: null,
          lastEvent: {
            type: 'entity_manifested',
            timestamp: now,
            entityId: moved.id,
            message: `Manifestação detectada no setor ${cardinalDirection} (~${Math.round(roundedDistance)} m). GAME OVER.`,
          },
        };
      }

      if (!wasCritical) {
        enteredCritical = true;
      }

      updatedEntities.push({
        ...moved,
        criticalAttempted: true,
      });
      continue;
    }

    if (moved.visible && !wasCritical) {
      enteredCritical = true;
    }

    updatedEntities.push({
      ...moved,
      criticalAttempted: alreadyAttempted,
    });
  }

  let nextSeq = state.nextEntitySeq;
  let lastSpawnAt = state.lastSpawnAt;
  let spawnedEntity: SimulatedEntity | null = null;

  const cooldownElapsed = lastSpawnAt === null || now - lastSpawnAt >= config.spawnCooldownMs;
  if (
    updatedEntities.length < config.maxEntities &&
    cooldownElapsed &&
    rng() < config.spawnProbabilityPerTick
  ) {
    spawnedEntity = spawnEntity(nextSeq, now, rng, config);
    updatedEntities.push(spawnedEntity);
    nextSeq += 1;
    lastSpawnAt = now;
  }

  if (enteredCritical) {
    nextEvent = {
      type: 'critical_proximity',
      timestamp: now,
      message: `Proximidade crítica simulada (≤ ${config.criticalDistanceMeters} m).`,
    };
  } else if (spawnedEntity) {
    const sector = getCardinalDirection(calculateBearingDegrees(spawnedEntity.x, spawnedEntity.y));
    nextEvent = {
      type: 'signal_detected',
      timestamp: now,
      message: `Novo sinal captado no setor ${sector}.`,
    };
  } else if (vanishedCount > 0) {
    nextEvent = {
      type: 'signal_vanished',
      timestamp: now,
      message: 'Um sinal desapareceu do radar.',
    };
  } else if (becameUnstable) {
    nextEvent = {
      type: 'signal_unstable',
      timestamp: now,
      message: 'Sinal instável — leitura intermitente.',
    };
  }

  return {
    ...state,
    lastTickAt: now,
    lastSpawnAt,
    nextEntitySeq: nextSeq,
    entities: updatedEntities,
    lastEvent: nextEvent,
  };
}

/**
 * Evaluates whether an entity satisfies the v0.1 manifestation conditions.
 * Proximity inside the critical radius is required, but never sufficient on its own:
 * manifestation also depends on a probabilistic roll.
 */
export function evaluateManifestationCondition(
  entity: SimulatedEntity,
  rng: RandomFn = Math.random,
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG,
): boolean {
  if (!entity.visible) {
    return false;
  }
  const distance = calculateDistanceMeters(entity.x, entity.y);
  if (!isWithinCriticalDistance(distance, config.criticalDistanceMeters)) {
    return false;
  }
  return rng() < config.manifestationProbability;
}

export function getRadarSnapshot(
  state: SimulationState,
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG,
): RadarSnapshot {
  const signals: RadarSignal[] = state.entities.map((entity) => {
    const distanceMeters = Number(calculateDistanceMeters(entity.x, entity.y).toFixed(1));
    const bearingDegrees = Math.round(calculateBearingDegrees(entity.x, entity.y)) % 360;
    const radius = config.detectionRadiusMeters;

    return {
      id: entity.id,
      x: entity.x,
      y: entity.y,
      normalizedX: clamp(entity.x / radius, -1, 1),
      normalizedY: clamp(entity.y / radius, -1, 1),
      distanceMeters,
      bearingDegrees,
      cardinalDirection: getCardinalDirection(bearingDegrees),
      intensity: entity.visible ? calculateSignalIntensity(distanceMeters, radius) : 0,
      level: entity.visible ? getSignalIntensityLevel(distanceMeters, config) : 'none',
      visible: entity.visible,
      unstable: entity.behavior === 'intermittent',
      isWithinCriticalDistance:
        entity.visible && isWithinCriticalDistance(distanceMeters, config.criticalDistanceMeters),
    };
  });

  const visibleSignals = signals.filter((signal) => signal.visible);
  let strongestSignal: RadarSignal | null = null;

  for (const signal of visibleSignals) {
    if (!strongestSignal || signal.distanceMeters < strongestSignal.distanceMeters) {
      strongestSignal = signal;
    }
  }

  return {
    signals,
    strongestSignal,
    overallIntensity: strongestSignal ? strongestSignal.intensity : 0,
    overallLevel: strongestSignal ? strongestSignal.level : 'none',
    activeCount: signals.length,
    visibleCount: visibleSignals.length,
    hasCriticalSignal: visibleSignals.some((signal) => signal.isWithinCriticalDistance),
  };
}
