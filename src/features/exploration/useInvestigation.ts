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
  createBrowserGeolocationProvider,
  type LocationProvider,
} from '../location/geolocationAdapter';
import type { LocationErrorCode, NormalizedLocation } from '../location/location';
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
  locationProvider?: LocationProvider;
}

export interface InvestigationController {
  status: SimulationState['status'];
  endReason: InvestigationEndReason | null;
  isGameOver: boolean;
  isAcquiringLocation: boolean;
  location: NormalizedLocation | null;
  locationFallbackReason: LocationErrorCode | null;
  locationNotice: string | null;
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
    locationProvider: injectedLocationProvider,
  } = options;

  const internalAudioPlayerRef = useRef<ManifestationAudioPlayer | null>(null);
  if (!injectedAudioPlayer && !internalAudioPlayerRef.current) {
    internalAudioPlayerRef.current = createManifestationAudioPlayer();
  }
  const audioPlayer = injectedAudioPlayer ?? internalAudioPlayerRef.current!;

  const internalLocationProviderRef = useRef<LocationProvider | null>(null);
  if (!injectedLocationProvider && !internalLocationProviderRef.current) {
    internalLocationProviderRef.current = createBrowserGeolocationProvider({ now });
  }
  const locationProvider = injectedLocationProvider ?? internalLocationProviderRef.current!;

  const audioSupported = audioPlayer.isSupported();
  const [audioEnabled, setAudioEnabled] = useState<boolean>(audioSupported);
  const [audioBlocked, setAudioBlocked] = useState<boolean>(false);
  const [isAcquiringLocation, setIsAcquiringLocation] = useState<boolean>(false);
  const [locationFallbackReason, setLocationFallbackReason] = useState<LocationErrorCode | null>(
    null,
  );
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [state, setState] = useState<SimulationState>(() => createInitialSimulationState());

  const lastPlayedManifestationKeyRef = useRef<string | null>(null);
  const mountedRef = useRef<boolean>(true);
  const locationRequestIdRef = useRef<number>(0);
  const acquiringRef = useRef<boolean>(false);

  useEffect(() => {
    mountedRef.current = true;
    const ownedPlayer = internalAudioPlayerRef.current;

    return () => {
      mountedRef.current = false;
      locationRequestIdRef.current += 1;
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
    if (acquiringRef.current) {
      return;
    }

    setAudioBlocked(false);
    // Unlock audio synchronously within the user click gesture before awaiting geolocation.
    if (audioEnabled && audioSupported) {
      void audioPlayer.unlock();
    }

    const requestId = locationRequestIdRef.current + 1;
    locationRequestIdRef.current = requestId;
    acquiringRef.current = true;
    setIsAcquiringLocation(true);
    setLocationFallbackReason(null);
    setLocationNotice(null);

    void locationProvider.acquireLocation().then((result) => {
      if (!mountedRef.current || locationRequestIdRef.current !== requestId) {
        return;
      }

      acquiringRef.current = false;
      setIsAcquiringLocation(false);
      setLocationFallbackReason(result.fallbackReason);
      setLocationNotice(result.message);
      setState((current) => startInvestigation(current, now(), rng, config, result.location));
    });
  }, [audioEnabled, audioPlayer, audioSupported, config, locationProvider, now, rng]);

  const stop = useCallback(() => {
    locationRequestIdRef.current += 1;
    acquiringRef.current = false;
    setIsAcquiringLocation(false);
    setLocationFallbackReason(null);
    setLocationNotice(null);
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
    isAcquiringLocation,
    location: state.referenceLocation,
    locationFallbackReason,
    locationNotice,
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
