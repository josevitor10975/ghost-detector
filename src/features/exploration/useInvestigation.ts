import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SIMULATION_CONFIG,
  type InvestigationEndReason,
  type SimulationConfig,
} from '../entities/domain/entity';
import {
  createInitialSimulationState,
  getRadarSnapshot,
  startInvestigation,
  stopInvestigation,
  tickSimulation,
  type ManifestationRecord,
  type RadarSnapshot,
  type RandomFn,
  type SimulationEvent,
  type SimulationState,
} from '../entities/simulation/simulation';
import {
  createManifestationAudioPlayer,
  type ManifestationAudioPlayer,
} from '../../lib/manifestationAudio';

export type AudioStatus = 'enabled' | 'muted' | 'unsupported' | 'blocked';

export interface UseInvestigationOptions {
  tickIntervalMs?: number;
  now?: () => number;
  rng?: RandomFn;
  config?: SimulationConfig;
  audioPlayer?: ManifestationAudioPlayer;
}

export interface InvestigationController {
  status: SimulationState['status'];
  endReason: InvestigationEndReason | null;
  isGameOver: boolean;
  manifestation: ManifestationRecord | null;
  snapshot: RadarSnapshot;
  lastEvent: SimulationEvent | null;
  elapsedSeconds: number;
  config: SimulationConfig;
  audioEnabled: boolean;
  audioSupported: boolean;
  audioStatus: AudioStatus;
  toggleAudio: () => void;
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
    audioPlayer: injectedAudioPlayer,
  } = options;

  const internalAudioPlayerRef = useRef<ManifestationAudioPlayer | null>(null);
  if (!injectedAudioPlayer && !internalAudioPlayerRef.current) {
    internalAudioPlayerRef.current = createManifestationAudioPlayer();
  }
  const audioPlayer = injectedAudioPlayer ?? internalAudioPlayerRef.current!;

  const audioSupported = audioPlayer.isSupported();
  const [audioEnabled, setAudioEnabled] = useState<boolean>(audioSupported);
  const [audioBlocked, setAudioBlocked] = useState<boolean>(false);
  const [state, setState] = useState<SimulationState>(() => createInitialSimulationState());

  const lastPlayedManifestationKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const ownedPlayer = internalAudioPlayerRef.current;
    return () => {
      ownedPlayer?.dispose();
    };
  }, []);

  const toggleAudio = useCallback(() => {
    if (!audioSupported) {
      return;
    }

    setAudioEnabled((prev) => {
      const next = !prev;
      if (next) {
        setAudioBlocked(false);
        void audioPlayer.unlock();
      }
      return next;
    });
  }, [audioPlayer, audioSupported]);

  const start = useCallback(() => {
    setAudioBlocked(false);
    if (audioEnabled && audioSupported) {
      void audioPlayer.unlock();
    }
    setState((current) => startInvestigation(current, now(), rng, config));
  }, [audioEnabled, audioPlayer, audioSupported, config, now, rng]);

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

  useEffect(() => {
    if (!state.manifestation) {
      lastPlayedManifestationKeyRef.current = null;
      return undefined;
    }

    const manifestationKey = `${state.manifestation.entityId}:${state.manifestation.timestamp}`;
    if (lastPlayedManifestationKeyRef.current === manifestationKey) {
      return undefined;
    }
    lastPlayedManifestationKeyRef.current = manifestationKey;

    if (!audioEnabled || !audioSupported) {
      return undefined;
    }

    let cancelled = false;
    void audioPlayer.playManifestation().then((played) => {
      if (!cancelled && !played) {
        setAudioBlocked(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [audioEnabled, audioPlayer, audioSupported, state.manifestation]);

  const snapshot = useMemo(() => getRadarSnapshot(state, config), [config, state]);

  const elapsedSeconds =
    state.startedAt !== null && state.lastTickAt !== null
      ? Math.max(0, Math.floor((state.lastTickAt - state.startedAt) / 1000))
      : 0;

  const isGameOver = state.status === 'ended' && state.endReason === 'manifestation';

  const audioStatus: AudioStatus = !audioSupported
    ? 'unsupported'
    : !audioEnabled
      ? 'muted'
      : audioBlocked
        ? 'blocked'
        : 'enabled';

  return {
    status: state.status,
    endReason: state.endReason,
    isGameOver,
    manifestation: state.manifestation,
    snapshot,
    lastEvent: state.lastEvent,
    elapsedSeconds,
    config,
    audioEnabled,
    audioSupported,
    audioStatus,
    toggleAudio,
    start,
    stop,
  };
}
