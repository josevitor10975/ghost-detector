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
  type SimulationConfig,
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
    criticalAttempted: false,
    ...overrides,
  };
}

function makeActiveState(
  entities: SimulatedEntity[],
  overrides: Partial<SimulationState> = {},
): SimulationState {
  return {
    status: 'active',
    endReason: null,
    startedAt: 1000,
    lastTickAt: 1000,
    lastSpawnAt: 1000,
    nextEntitySeq: entities.length + 1,
    entities,
    lastEvent: null,
    manifestation: null,
    referenceLocation: null,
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
    expect(active.endReason).toBeNull();
    expect(active.manifestation).toBeNull();
    expect(active.entities.length).toBeGreaterThanOrEqual(1);
    expect(active.entities.length).toBeLessThanOrEqual(DEFAULT_SIMULATION_CONFIG.maxEntities);

    for (const entity of active.entities) {
      const distance = calculateDistanceMeters(entity.x, entity.y);
      expect(distance).toBeGreaterThanOrEqual(DEFAULT_SIMULATION_CONFIG.minSpawnDistanceMeters);
      expect(distance).toBeLessThanOrEqual(DEFAULT_SIMULATION_CONFIG.detectionRadiusMeters);
      expect(isWithinCriticalDistance(distance)).toBe(false);
      expect(entity.criticalAttempted).toBe(false);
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
    expect(ended.endReason).toBe('manual');
    expect(ended.manifestation).toBeNull();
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
    expect(first.criticalAttempted).toBe(false);
  });

  it('accepts a normalized location agnostically on start and clears it on stop', () => {
    const deviceLocation = {
      latitude: -23.55052,
      longitude: -46.633308,
      accuracyMeters: 22,
      timestamp: 1000,
      source: 'device' as const,
    };
    const simulatedLocation = {
      latitude: 0,
      longitude: 0,
      accuracyMeters: 0,
      timestamp: 1000,
      source: 'simulated' as const,
    };

    const activeWithDevice = startInvestigation(
      createInitialSimulationState(),
      1000,
      makeSequenceRng([0.3, 0.4, 0.5, 0.6]),
      DEFAULT_SIMULATION_CONFIG,
      deviceLocation,
    );
    const activeWithSimulated = startInvestigation(
      createInitialSimulationState(),
      1000,
      makeSequenceRng([0.3, 0.4, 0.5, 0.6]),
      DEFAULT_SIMULATION_CONFIG,
      simulatedLocation,
    );

    expect(activeWithDevice.referenceLocation).toEqual(deviceLocation);
    expect(activeWithSimulated.referenceLocation).toEqual(simulatedLocation);
    // Simulation rules remain identical regardless of location source.
    expect(activeWithDevice.entities).toEqual(activeWithSimulated.entities);

    const ended = stopInvestigation(activeWithDevice, 2000);
    expect(ended.referenceLocation).toBeNull();
  });
});

describe('Simulated entity behaviors and expiration', () => {
  it('moves approaching entities closer over time and emits critical_proximity when manifestation roll fails', () => {
    const approaching = makeEntity({
      x: 0,
      y: 10,
      behavior: 'approaching',
      speedMps: 2,
    });
    const state = makeActiveState([approaching]);

    const next = tickSimulation(state, 3000, () => 0.99);
    const updated = next.entities[0];
    const distance = calculateDistanceMeters(updated.x, updated.y);

    expect(next.status).toBe('active');
    expect(next.manifestation).toBeNull();
    expect(distance).toBeLessThan(10);
    expect(distance).toBeCloseTo(6, 1);
    expect(updated.criticalAttempted).toBe(true);
    expect(next.lastEvent?.type).toBe('critical_proximity');
  });

  it('keeps approaching entities from collapsing past minEntityDistanceMeters', () => {
    const closeEntity = makeEntity({
      x: 0,
      y: 3,
      behavior: 'approaching',
      speedMps: 5,
      criticalAttempted: true,
    });
    const state = makeActiveState([closeEntity]);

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
    const state = makeActiveState([drifting]);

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
    const state = makeActiveState([intermittent], {
      startedAt: 0,
      lastTickAt: 2000,
      lastSpawnAt: 2000,
    });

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
    const state = makeActiveState([expiring], {
      lastTickAt: 4000,
      lastSpawnAt: 4000,
    });

    const next = tickSimulation(state, 5000, () => 0.99);
    expect(next.entities).toHaveLength(0);
    expect(next.lastEvent?.type).toBe('signal_vanished');
  });

  it('allows an entity to vanish unexpectedly before its expiration time', () => {
    const entity = makeEntity({ expiresAt: 50_000 });
    const state = makeActiveState([entity]);

    // rng=0 is below vanishChancePerSecond * dtSeconds, triggering an unexpected vanish.
    const next = tickSimulation(state, 2000, makeSequenceRng([0, 0.99]));
    expect(next.entities).toHaveLength(0);
    expect(next.lastEvent?.type).toBe('signal_vanished');
  });
});

describe('Manifestation integration, single attempt, Game Over, and restart', () => {
  const deterministicConfig: SimulationConfig = {
    ...DEFAULT_SIMULATION_CONFIG,
    vanishChancePerSecond: 0,
    spawnProbabilityPerTick: 0,
  };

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

  it('triggers manifestation and ends investigation automatically with Game Over when conditions succeed', () => {
    const approaching = makeEntity({
      id: 'sig-7',
      x: 0,
      y: 9,
      behavior: 'approaching',
      speedMps: 2,
    });
    const state = makeActiveState([approaching]);

    // First rng call is vanish check (0 < 0 is false because vanishChancePerSecond=0),
    // second rng call is evaluateManifestationCondition (0.1 < 0.25 -> true).
    const next = tickSimulation(state, 2500, makeSequenceRng([0.5, 0.1]), deterministicConfig);

    expect(next.status).toBe('ended');
    expect(next.endReason).toBe('manifestation');
    expect(next.entities).toHaveLength(0);
    expect(next.lastEvent?.type).toBe('entity_manifested');
    expect(next.lastEvent?.entityId).toBe('sig-7');
    expect(next.manifestation).toEqual({
      entityId: 'sig-7',
      distanceMeters: 6,
      bearingDegrees: 0,
      cardinalDirection: 'N',
      timestamp: 2500,
    });
  });

  it('keeps investigation active when entity enters critical zone but probabilistic roll fails', () => {
    const approaching = makeEntity({
      x: 0,
      y: 9,
      behavior: 'approaching',
      speedMps: 2,
    });
    const state = makeActiveState([approaching]);

    // 0.8 >= 0.25 -> manifestation condition fails.
    const next = tickSimulation(state, 2500, makeSequenceRng([0.5, 0.8]), deterministicConfig);

    expect(next.status).toBe('active');
    expect(next.endReason).toBeNull();
    expect(next.manifestation).toBeNull();
    expect(next.entities).toHaveLength(1);
    expect(next.entities[0].criticalAttempted).toBe(true);
    expect(next.lastEvent?.type).toBe('critical_proximity');
  });

  it('performs at most one manifestation attempt per critical-zone entry (no repeated rolls on subsequent ticks)', () => {
    const approaching = makeEntity({
      x: 0,
      y: 9,
      behavior: 'approaching',
      speedMps: 2,
    });
    let state = makeActiveState([approaching]);

    // Entry tick: enters 6 m, roll fails (0.9 >= 0.25).
    state = tickSimulation(state, 2500, makeSequenceRng([0.5, 0.9]), deterministicConfig);
    expect(state.status).toBe('active');
    expect(state.entities[0].criticalAttempted).toBe(true);

    // Subsequent ticks while STILL inside <= 8 m: even with probability=1 and rng()=0,
    // no new attempt may occur during the same critical-zone entry.
    const guaranteedIfEvaluatedConfig: SimulationConfig = {
      ...deterministicConfig,
      manifestationProbability: 1,
    };

    const tick2 = tickSimulation(state, 3500, () => 0, guaranteedIfEvaluatedConfig);
    const tick3 = tickSimulation(tick2, 4500, () => 0, guaranteedIfEvaluatedConfig);

    expect(tick2.status).toBe('active');
    expect(tick2.manifestation).toBeNull();
    expect(tick3.status).toBe('active');
    expect(tick3.manifestation).toBeNull();
    expect(tick3.entities[0].criticalAttempted).toBe(true);
  });

  it('allows a fresh single attempt only if an entity exits and re-enters the critical zone', () => {
    const driftingOut = makeEntity({
      id: 'sig-2',
      x: 0,
      y: 7,
      behavior: 'drifting',
      headingRad: 0,
      speedMps: 3,
      criticalAttempted: true,
    });
    const state = makeActiveState([driftingOut]);

    // Moves north from y=7 to y=10 (outside critical zone) -> resets criticalAttempted.
    const exited = tickSimulation(state, 2000, () => 0.5, deterministicConfig);
    expect(exited.status).toBe('active');
    expect(calculateDistanceMeters(exited.entities[0].x, exited.entities[0].y)).toBeGreaterThan(8);
    expect(exited.entities[0].criticalAttempted).toBe(false);

    // Now reverse direction toward center (approaching) and re-enter <= 8 m with favorable roll.
    const reenteringState: SimulationState = {
      ...exited,
      entities: [
        {
          ...exited.entities[0],
          behavior: 'approaching',
          speedMps: 4,
        },
      ],
    };

    const manifested = tickSimulation(
      reenteringState,
      3000,
      makeSequenceRng([0.5, 0.05]),
      deterministicConfig,
    );
    expect(manifested.status).toBe('ended');
    expect(manifested.endReason).toBe('manifestation');
    expect(manifested.manifestation?.entityId).toBe('sig-2');
  });

  it('prevents duplicate manifestation events when multiple entities enter critical zone together or after Game Over', () => {
    const first = makeEntity({ id: 'sig-1', x: 0, y: 9, behavior: 'approaching', speedMps: 2 });
    const second = makeEntity({ id: 'sig-2', x: 9, y: 0, behavior: 'approaching', speedMps: 2 });
    const state = makeActiveState([first, second]);

    // Both would qualify, but the first immediately ends the investigation.
    const ended = tickSimulation(state, 2500, makeSequenceRng([0.5, 0.05]), deterministicConfig);
    expect(ended.status).toBe('ended');
    expect(ended.endReason).toBe('manifestation');
    expect(ended.manifestation?.entityId).toBe('sig-1');
    expect(ended.lastEvent?.type).toBe('entity_manifested');

    // Subsequent ticks after Game Over must be complete no-ops with zero duplicate events.
    const afterTick1 = tickSimulation(ended, 3500, () => 0.01, deterministicConfig);
    const afterTick2 = tickSimulation(afterTick1, 4500, () => 0.01, deterministicConfig);
    expect(afterTick1).toEqual(ended);
    expect(afterTick2).toEqual(ended);
  });

  it('restarts cleanly into a new active investigation after Game Over', () => {
    const approaching = makeEntity({
      id: 'sig-1',
      x: 0,
      y: 9,
      behavior: 'approaching',
      speedMps: 2,
    });
    const gameOver = tickSimulation(
      makeActiveState([approaching]),
      2500,
      makeSequenceRng([0.5, 0.05]),
      deterministicConfig,
    );
    expect(gameOver.endReason).toBe('manifestation');

    const restarted = startInvestigation(gameOver, 5000, makeSequenceRng([0.3, 0.4, 0.5, 0.6]));
    expect(restarted.status).toBe('active');
    expect(restarted.endReason).toBeNull();
    expect(restarted.manifestation).toBeNull();
    expect(restarted.startedAt).toBe(5000);
    expect(restarted.lastEvent?.type).toBe('investigation_started');
    expect(restarted.entities.length).toBeGreaterThanOrEqual(1);
    expect(restarted.entities.every((entity) => entity.criticalAttempted === false)).toBe(true);
  });

  it('projects the closest visible entity as strongestSignal and ignores hidden ones', () => {
    const state = makeActiveState(
      [
        makeEntity({ id: 'sig-1', x: 0, y: 5, visible: false, behavior: 'intermittent' }),
        makeEntity({ id: 'sig-2', x: 30, y: 40, visible: true, behavior: 'steady' }),
      ],
      { lastTickAt: 2000 },
    );

    const snapshot = getRadarSnapshot(state);
    expect(snapshot.activeCount).toBe(2);
    expect(snapshot.visibleCount).toBe(1);
    expect(snapshot.strongestSignal?.id).toBe('sig-2');
    expect(snapshot.strongestSignal?.distanceMeters).toBe(50);
    expect(snapshot.hasCriticalSignal).toBe(false);
  });
});
