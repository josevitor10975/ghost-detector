import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SIMULATION_CONFIG, type SimulationConfig } from '../entities/domain/entity';
import {
  createInitialSimulationState,
  getRadarSnapshot,
  startInvestigation,
  stopInvestigation,
  tickSimulation,
  type RadarSnapshot,
  type RandomFn,
  type SimulationEvent,
  type SimulationState,
} from '../entities/simulation/simulation';

export interface UseInvestigationOptions {
  tickIntervalMs?: number;
  now?: () => number;
  rng?: RandomFn;
  config?: SimulationConfig;
}

export interface InvestigationController {
  status: SimulationState['status'];
  snapshot: RadarSnapshot;
  lastEvent: SimulationEvent | null;
  elapsedSeconds: number;
  config: SimulationConfig;
  start: () => void;
  stop: () => void;
}

const DEFAULT_TICK_INTERVAL_MS = 500;

export function useInvestigation(options: UseInvestigationOptions = {}): InvestigationController {
  const {
    tickIntervalMs = DEFAULT_TICK_INTERVAL_MS,
    now = Date.now,
    rng = Math.random,
    config = DEFAULT_SIMULATION_CONFIG,
  } = options;

  const [state, setState] = useState<SimulationState>(() => createInitialSimulationState());

  const start = useCallback(() => {
    setState((current) => startInvestigation(current, now(), rng, config));
  }, [config, now, rng]);

  const stop = useCallback(() => {
    setState((current) => stopInvestigation(current, now()));
  }, [now]);

  useEffect(() => {
    if (state.status !== 'active') {
      return undefined;
    }

    const timerId = window.setInterval(() => {
      setState((current) => tickSimulation(current, now(), rng, config));
    }, tickIntervalMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [config, now, rng, state.status, tickIntervalMs]);

  const snapshot = useMemo(() => getRadarSnapshot(state, config), [config, state]);

  const elapsedSeconds =
    state.startedAt !== null && state.lastTickAt !== null
      ? Math.max(0, Math.floor((state.lastTickAt - state.startedAt) / 1000))
      : 0;

  return {
    status: state.status,
    snapshot,
    lastEvent: state.lastEvent,
    elapsedSeconds,
    config,
    start,
    stop,
  };
}
