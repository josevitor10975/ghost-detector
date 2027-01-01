import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import {
  DEFAULT_SIMULATION_CONFIG,
  type SimulationConfig,
} from '../../src/features/entities/domain/entity';
import type { LocationProvider } from '../../src/features/location/geolocationAdapter';
import {
  createSimulatedFallbackResult,
  type LocationAcquisitionResult,
} from '../../src/features/location/location';
import type { ManifestationAudioPlayer } from '../../src/lib/manifestationAudio';

function makeAudioMock(
  overrides: Partial<ManifestationAudioPlayer> = {},
): ManifestationAudioPlayer {
  return {
    isSupported: vi.fn(() => true),
    unlock: vi.fn(async () => true),
    playManifestation: vi.fn(async () => true),
    dispose: vi.fn(),
    ...overrides,
  };
}

function makeLocationMock(result?: LocationAcquisitionResult): LocationProvider {
  const defaultResult: LocationAcquisitionResult = result ?? {
    location: {
      latitude: -23.55052,
      longitude: -46.633308,
      accuracyMeters: 22,
      timestamp: 10_000,
      source: 'device',
    },
    fallbackReason: null,
    message: 'Localização aproximada obtida (±22 m).',
  };

  return {
    acquireLocation: vi.fn(async () => defaultResult),
  };
}

/**
 * Deterministic RNG sequence that spawns 1 approaching entity just outside the critical zone
 * and succeeds on manifestation once it crosses <= 8 m.
 */
function makeManifestationFlowOptions(
  audioPlayer: ManifestationAudioPlayer,
  locationProvider: LocationProvider = makeLocationMock(),
) {
  const config: SimulationConfig = {
    ...DEFAULT_SIMULATION_CONFIG,
    minSpawnDistanceMeters: 9,
    maxSpawnDistanceMeters: 9,
    vanishChancePerSecond: 0,
    spawnProbabilityPerTick: 0,
    manifestationProbability: 1,
  };

  // Spawn sequence:
  // initialCount: 0.9 (>= 0.55 => 1 entity)
  // angle: 0 (North), distance: 0.5 (9 m), behavior: 0.9 ('approaching'), lifetime: 0.9, phase: 0, heading: 0, speed: 0.9 (~2.1 m/s)
  // Tick sequence: vanish roll (0.5), manifestation roll (0.05 < 1 => manifests!)
  const values = [0.9, 0, 0.5, 0.9, 0.9, 0, 0, 0.9];
  let idx = 0;
  const rng = () => {
    if (idx < values.length) {
      const next = values[idx];
      idx += 1;
      return next;
    }
    return 0.05;
  };

  let currentTime = 10_000;
  const now = () => currentTime;

  return {
    options: {
      tickIntervalMs: 500,
      now,
      rng,
      config,
      audioPlayer,
      locationProvider,
    },
    advanceClockAndTimers: (ms: number) => {
      const steps = Math.ceil(ms / 500);
      for (let i = 0; i < steps; i += 1) {
        currentTime += 500;
        vi.advanceTimersByTime(500);
      }
    },
    resetRngForRestart: () => {
      idx = 0;
    },
  };
}

describe('App — v0.1 mobile-first radar, geolocation, manifestation, Game Over, and audio', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders standby radar, simulation notice, and safety guidance without requesting location on load', () => {
    const locationProvider = makeLocationMock();
    render(<App investigationOptions={{ locationProvider }} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ghost Detector' })).toBeInTheDocument();
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Pronto');
    expect(screen.getByRole('button', { name: 'Iniciar investigação' })).toBeInTheDocument();
    expect(screen.getByText(/Simulação fictícia:/i)).toBeInTheDocument();
    expect(screen.getByText(/pare em um local seguro/i)).toBeInTheDocument();
    expect(screen.queryAllByTestId('radar-signal-blip')).toHaveLength(0);
    expect(locationProvider.acquireLocation).not.toHaveBeenCalled();
  });

  it('starts an investigation with device location, renders blips, advances over time, and stops cleanly', async () => {
    vi.useFakeTimers();
    const locationProvider = makeLocationMock();
    render(<App investigationOptions={{ locationProvider }} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
    });

    expect(locationProvider.acquireLocation).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');
    expect(screen.getByTestId('location-source')).toHaveTextContent(
      'Localização do dispositivo (±22 m)',
    );
    expect(screen.queryByTestId('location-notice')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Encerrar investigação' })).toBeInTheDocument();

    const blips = screen.getAllByTestId('radar-signal-blip');
    expect(blips.length).toBeGreaterThanOrEqual(1);
    expect(blips.length).toBeLessThanOrEqual(3);
    expect(screen.getByTestId('closest-distance').textContent).toMatch(/^~\d+ m$/);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByTestId('investigation-elapsed')).toHaveTextContent('00:02');

    fireEvent.click(screen.getByRole('button', { name: 'Encerrar investigação' }));

    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Encerrada');
    expect(screen.getByRole('button', { name: 'Nova investigação' })).toBeInTheDocument();
    expect(screen.queryAllByTestId('radar-signal-blip')).toHaveLength(0);
    expect(screen.getByTestId('closest-distance')).toHaveTextContent('--');
    expect(screen.getByTestId('location-source')).toHaveTextContent(
      'Localização solicitada ao iniciar',
    );
  });

  it('continues investigation in explicit simulated location mode when geolocation permission is denied', async () => {
    vi.useFakeTimers();
    const deniedProvider = makeLocationMock(
      createSimulatedFallbackResult('permission_denied', 10_000),
    );
    render(<App investigationOptions={{ locationProvider: deniedProvider }} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
    });

    expect(deniedProvider.acquireLocation).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');
    expect(screen.getByTestId('location-source')).toHaveTextContent('Localização simulada');
    expect(screen.getByTestId('location-notice')).toHaveTextContent(
      /Permissão de localização negada/i,
    );
    expect(screen.getAllByTestId('radar-signal-blip').length).toBeGreaterThanOrEqual(1);
  });

  it('triggers manifestation, displays Game Over, plays audio once, stops ticks, and restarts cleanly', async () => {
    vi.useFakeTimers();
    const audioPlayer = makeAudioMock();
    const flow = makeManifestationFlowOptions(audioPlayer);

    render(<App investigationOptions={flow.options} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
    });
    expect(audioPlayer.unlock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');

    await act(async () => {
      flow.advanceClockAndTimers(1000);
    });

    // Game Over screen is displayed and investigation ended automatically.
    expect(screen.getByTestId('game-over-screen')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'GAME OVER' })).toBeInTheDocument();
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Game Over');
    expect(screen.getByTestId('event-log')).toHaveTextContent(/Manifestação detectada/i);
    expect(audioPlayer.playManifestation).toHaveBeenCalledTimes(1);

    const durationAtGameOver = screen.getByTestId('investigation-elapsed').textContent;

    // Advancing timers after Game Over must not duplicate audio or keep ticking.
    await act(async () => {
      flow.advanceClockAndTimers(3000);
    });
    expect(audioPlayer.playManifestation).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('investigation-elapsed')).toHaveTextContent(
      durationAtGameOver ?? '00:01',
    );

    // Restarting investigation without page reload returns cleanly to active radar.
    flow.resetRngForRestart();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar nova investigação' }));
      await Promise.resolve();
    });

    expect(screen.queryByTestId('game-over-screen')).not.toBeInTheDocument();
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');
    expect(screen.getAllByTestId('radar-signal-blip').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('investigation-elapsed')).toHaveTextContent('00:00');
  });

  it('completes manifestation and Game Over gracefully when audio is unsupported or blocked', async () => {
    vi.useFakeTimers();
    const unsupportedAudio = makeAudioMock({
      isSupported: vi.fn(() => false),
      unlock: vi.fn(async () => false),
      playManifestation: vi.fn(async () => false),
    });
    const flow = makeManifestationFlowOptions(unsupportedAudio);

    render(<App investigationOptions={flow.options} />);

    const audioButton = screen.getByRole('button', { name: /Áudio indisponível/i });
    expect(audioButton).toBeDisabled();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
    });

    await act(async () => {
      flow.advanceClockAndTimers(1000);
    });

    expect(screen.getByTestId('game-over-screen')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'GAME OVER' })).toBeInTheDocument();
    expect(screen.getByTestId('manifestation-audio-note')).toHaveTextContent(
      /Áudio indisponível neste navegador/i,
    );
    expect(unsupportedAudio.playManifestation).not.toHaveBeenCalled();

    // Also verifies blocked autoplay fallback when audio is supported but playManifestation resolves false.
    const blockedAudio = makeAudioMock({
      isSupported: vi.fn(() => true),
      unlock: vi.fn(async () => false),
      playManifestation: vi.fn(async () => false),
    });
    const blockedFlow = makeManifestationFlowOptions(blockedAudio);

    const { unmount } = render(<App investigationOptions={blockedFlow.options} />);
    const startButtons = screen.getAllByRole('button', { name: 'Iniciar investigação' });
    await act(async () => {
      fireEvent.click(startButtons[startButtons.length - 1]);
      await Promise.resolve();
    });

    await act(async () => {
      blockedFlow.advanceClockAndTimers(1000);
      await Promise.resolve();
    });

    expect(blockedAudio.playManifestation).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Reprodução de áudio bloqueada pelo navegador/i)).toBeInTheDocument();
    unmount();
  });
});
