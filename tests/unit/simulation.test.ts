import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SIMULATION_CONFIG,
  calculateBearingDegrees,
  calculateDistanceMeters,
  calculateSignalIntensity,
  getCardinalDirection,
  getSignalIntensityLevel,
  isWithinCriticalDistance,
  type SimulatedEntity,
} from '../../src/features/entities/domain/entity';
import {
  createInitialSimulationState,
  evaluateManifestationCondition,
  getRadarSnapshot,
  spawnEntity,
  startInvestigation,
  stopInvestigation,
  tickSimulation,
  type SimulationState,
} from '../../src/features/entities/simulation/simulation';

function makeSequenceRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

function makeEntity(overrides: Partial<SimulatedEntity> = {}): SimulatedEntity {
  return {
    id: 'sig-1',
    x: 0,
    y: 40,
    behavior: 'steady',
    createdAt: 1000,
    expiresAt: 30_000,
    visible: true,
    phaseOffset: 0,
    headingRad: 0,
    speedMps: 1.5,
    ...overrides,
  };
}

describe('Entity domain geometry and signal intensity', () => {
  it('computes Euclidean distance and cardinal bearings accurately', () => {
    expect(calculateDistanceMeters(30, 40)).toBe(50);

    expect(calculateBearingDegrees(0, 10)).toBe(0);
    expect(getCardinalDirection(0)).toBe('N');

    expect(calculateBearingDegrees(10, 0)).toBe(90);
    expect(getCardinalDirection(90)).toBe('L');

    expect(calculateBearingDegrees(0, -10)).toBe(180);
    expect(getCardinalDirection(180)).toBe('S');

    expect(calculateBearingDegrees(-10, 0)).toBe(270);
    expect(getCardinalDirection(270)).toBe('O');
  });

  it('increases signal intensity as distance decreases within the 100 m virtual radius', () => {
    const far = calculateSignalIntensity(85, 100);
    const medium = calculateSignalIntensity(45, 100);
    const near = calculateSignalIntensity(6, 100);

    expect(far).toBeLessThan(medium);
    expect(medium).toBeLessThan(near);
    expect(calculateSignalIntensity(0, 100)).toBe(1);
    expect(calculateSignalIntensity(100, 100)).toBe(0);
    expect(calculateSignalIntensity(150, 100)).toBe(0);
  });

  it('classifies critical proximity at or below 8 m and intensity bands consistently', () => {
    expect(isWithinCriticalDistance(8)).toBe(true);
    expect(isWithinCriticalDistance(8.1)).toBe(false);

    expect(getSignalIntensityLevel(5)).toBe('critical');
    expect(getSignalIntensityLevel(8)).toBe('critical');
    expect(getSignalIntensityLevel(20)).toBe('high');
    expect(getSignalIntensityLevel(40)).toBe('moderate');
    expect(getSignalIntensityLevel(80)).toBe('low');
    expect(getSignalIntensityLevel(101)).toBe('none');
  });
});

describe('Simulation lifecycle and spawn boundaries', () => {
  it('starts an investigation with 1 to 3 entities inside detection radius and outside critical zone', () => {
    const initial = createInitialSimulationState();
    const active = startInvestigation(initial, 10_000, makeSequenceRng([0.2, 0.3, 0.5, 0.7]));

    expect(active.status).toBe('active');
    expect(active.entities.length).toBeGreaterThanOrEqual(1);
    expect(active.entities.length).toBeLessThanOrEqual(DEFAULT_SIMULATION_CONFIG.maxEntities);

    for (const entity of active.entities) {
      const distance = calculateDistanceMeters(entity.x, entity.y);
      expect(distance).toBeGreaterThanOrEqual(DEFAULT_SIMULATION_CONFIG.minSpawnDistanceMeters);
      expect(distance).toBeLessThanOrEqual(DEFAULT_SIMULATION_CONFIG.detectionRadiusMeters);
      expect(isWithinCriticalDistance(distance)).toBe(false);
    }
  });

  it('never exceeds the maximum of 3 simultaneous simulated signals', () => {
    let state = startInvestigation(createInitialSimulationState(), 0, () => 0.1);

    for (let step = 1; step <= 20; step += 1) {
      // High random for vanish prevents vanishing; low random for spawn forces spawn attempts.
      state = tickSimulation(state, step * 4000, makeSequenceRng([0.99, 0.99, 0.99, 0.01, 0.5]));
      expect(state.entities.length).toBeLessThanOrEqual(DEFAULT_SIMULATION_CONFIG.maxEntities);
    }
  });

  it('stops an active investigation cleanly and ignores ticks while inactive', () => {
    const active = startInvestigation(createInitialSimulationState(), 1000, () => 0.4);
    const ended = stopInvestigation(active, 5000);

    expect(ended.status).toBe('ended');
    expect(ended.entities).toHaveLength(0);
    expect(ended.lastEvent?.type).toBe('investigation_ended');

    const tickedWhileEnded = tickSimulation(ended, 10_000, () => 0.1);
    expect(tickedWhileEnded).toEqual(ended);
  });

  it('spawns entities with unique sequential identifiers', () => {
    const first = spawnEntity(1, 1000, () => 0.2);
    const second = spawnEntity(2, 1000, () => 0.8);

    expect(first.id).toBe('sig-1');
    expect(second.id).toBe('sig-2');
    expect(first.expiresAt).toBeGreaterThan(first.createdAt);
  });
});

describe('Simulated entity behaviors and expiration', () => {
  it('moves approaching entities closer over time and emits critical_proximity at <= 8 m', () => {
    const approaching = makeEntity({
      x: 0,
      y: 10,
      behavior: 'approaching',
      speedMps: 2,
    });
    const state: SimulationState = {
      status: 'active',
      startedAt: 1000,
      lastTickAt: 1000,
      lastSpawnAt: 1000,
      nextEntitySeq: 2,
      entities: [approaching],
      lastEvent: null,
    };

    const next = tickSimulation(state, 3000, () => 0.99);
    const updated = next.entities[0];
    const distance = calculateDistanceMeters(updated.x, updated.y);

    expect(distance).toBeLessThan(10);
    expect(distance).toBeCloseTo(6, 1);
    expect(next.lastEvent?.type).toBe('critical_proximity');
  });

  it('keeps approaching entities from collapsing past minEntityDistanceMeters', () => {
    const closeEntity = makeEntity({
      x: 0,
      y: 3,
      behavior: 'approaching',
      speedMps: 5,
    });
    const state: SimulationState = {
      status: 'active',
      startedAt: 1000,
      lastTickAt: 1000,
      lastSpawnAt: 1000,
      nextEntitySeq: 2,
      entities: [closeEntity],
      lastEvent: null,
    };

    const next = tickSimulation(state, 4000, () => 0.99);
    const distance = calculateDistanceMeters(next.entities[0].x, next.entities[0].y);
    expect(distance).toBeGreaterThanOrEqual(DEFAULT_SIMULATION_CONFIG.minEntityDistanceMeters);
  });

  it('changes position for drifting entities while keeping them inside detection radius', () => {
    const drifting = makeEntity({
      x: 0,
      y: 93,
      behavior: 'drifting',
      headingRad: 0,
      speedMps: 2,
    });
    const state: SimulationState = {
      status: 'active',
      startedAt: 1000,
      lastTickAt: 1000,
      lastSpawnAt: 1000,
      nextEntitySeq: 2,
      entities: [drifting],
      lastEvent: null,
    };

    const next = tickSimulation(state, 3000, () => 0.5);
    expect(next.entities).toHaveLength(1);
    const moved = next.entities[0];
    expect(moved.y).not.toBe(drifting.y);
    expect(calculateDistanceMeters(moved.x, moved.y)).toBeLessThanOrEqual(
      DEFAULT_SIMULATION_CONFIG.detectionRadiusMeters,
    );
  });

  it('toggles intermittent entity visibility and reports unstable signal events', () => {
    const intermittent = makeEntity({
      behavior: 'intermittent',
      createdAt: 0,
      phaseOffset: 0,
      visible: true,
      speedMps: 0,
    });
    const state: SimulationState = {
      status: 'active',
      startedAt: 0,
      lastTickAt: 2000,
      lastSpawnAt: 2000,
      nextEntitySeq: 2,
      entities: [intermittent],
      lastEvent: null,
    };

    // At t=3000ms (75% of 4000ms cycle), intermittent entity is in the hidden phase (> 65%).
    const hiddenTick = tickSimulation(state, 3000, () => 0.99);
    expect(hiddenTick.entities[0].visible).toBe(false);
    expect(hiddenTick.lastEvent?.type).toBe('signal_unstable');

    // At t=4500ms (12.5% of next cycle), it becomes visible again.
    const visibleTick = tickSimulation(hiddenTick, 4500, () => 0.99);
    expect(visibleTick.entities[0].visible).toBe(true);
  });

  it('removes expired entities and reports signal_vanished', () => {
    const expiring = makeEntity({ expiresAt: 5000 });
    const state: SimulationState = {
      status: 'active',
      startedAt: 1000,
      lastTickAt: 4000,
      lastSpawnAt: 4000,
      nextEntitySeq: 2,
      entities: [expiring],
      lastEvent: null,
    };

    const next = tickSimulation(state, 5000, () => 0.99);
    expect(next.entities).toHaveLength(0);
    expect(next.lastEvent?.type).toBe('signal_vanished');
  });

  it('allows an entity to vanish unexpectedly before its expiration time', () => {
    const entity = makeEntity({ expiresAt: 50_000 });
    const state: SimulationState = {
      status: 'active',
      startedAt: 1000,
      lastTickAt: 1000,
      lastSpawnAt: 1000,
      nextEntitySeq: 2,
      entities: [entity],
      lastEvent: null,
    };

    // rng=0 is below vanishChancePerSecond * dtSeconds, triggering an unexpected vanish.
    const next = tickSimulation(state, 2000, makeSequenceRng([0, 0.99]));
    expect(next.entities).toHaveLength(0);
    expect(next.lastEvent?.type).toBe('signal_vanished');
  });
});

describe('Manifestation condition and radar snapshot projection', () => {
  it('requires visibility, critical proximity (<= 8 m), AND probabilistic roll to manifest', () => {
    const farEntity = makeEntity({ x: 0, y: 12, visible: true });
    const hiddenCloseEntity = makeEntity({ x: 0, y: 5, visible: false });
    const visibleCloseEntity = makeEntity({ x: 0, y: 5, visible: true });

    // Too far, even with minimum RNG
    expect(evaluateManifestationCondition(farEntity, () => 0)).toBe(false);
    // Invisible, even within critical zone and minimum RNG
    expect(evaluateManifestationCondition(hiddenCloseEntity, () => 0)).toBe(false);
    // Proximity alone does NOT guarantee manifestation when probability roll fails
    expect(evaluateManifestationCondition(visibleCloseEntity, () => 0.9)).toBe(false);
    // Succeeds only when all conditions hold
    expect(evaluateManifestationCondition(visibleCloseEntity, () => 0.1)).toBe(true);
  });

  it('projects the closest visible entity as strongestSignal and ignores hidden ones', () => {
    const state: SimulationState = {
      status: 'active',
      startedAt: 1000,
      lastTickAt: 2000,
      lastSpawnAt: 1000,
      nextEntitySeq: 3,
      entities: [
        makeEntity({ id: 'sig-1', x: 0, y: 5, visible: false, behavior: 'intermittent' }),
        makeEntity({ id: 'sig-2', x: 30, y: 40, visible: true, behavior: 'steady' }),
      ],
      lastEvent: null,
    };

    const snapshot = getRadarSnapshot(state);
    expect(snapshot.activeCount).toBe(2);
    expect(snapshot.visibleCount).toBe(1);
    expect(snapshot.strongestSignal?.id).toBe('sig-2');
    expect(snapshot.strongestSignal?.distanceMeters).toBe(50);
    expect(snapshot.hasCriticalSignal).toBe(false);
  });
});
