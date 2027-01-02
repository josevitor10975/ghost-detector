import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import {
  DEFAULT_SIMULATION_CONFIG,
  type SimulationConfig,
} from '../../src/features/entities/domain/entity';
import { createEmptyGeographicSummary } from '../../src/features/geography/contextEngine';
import type {
  GeographicDataProvider,
  GeographicQueryResult,
} from '../../src/features/geography/geography';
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

function makeGeographyMock(result?: Partial<GeographicQueryResult>): GeographicDataProvider {
  const features = result?.features ?? [
    {
      id: 'way/101',
      osmId: '101',
      osmType: 'way' as const,
      category: 'road' as const,
      subcategory: 'pedestrian',
      name: 'Rua XV de Novembro',
      center: { latitude: -23.5504, longitude: -46.6333 },
      distanceMeters: 14,
      heightMeters: null,
    },
    {
      id: 'way/201',
      osmId: '201',
      osmType: 'way' as const,
      category: 'building' as const,
      subcategory: 'commercial',
      name: null,
      center: { latitude: -23.5507, longitude: -46.6331 },
      distanceMeters: 26,
      heightMeters: 22,
    },
    {
      id: 'way/301',
      osmId: '301',
      osmType: 'way' as const,
      category: 'park' as const,
      subcategory: 'park',
      name: 'Praça da Sé',
      center: { latitude: -23.5503, longitude: -46.6335 },
      distanceMeters: 31,
      heightMeters: null,
    },
    {
      id: 'node/401',
      osmId: '401',
      osmType: 'node' as const,
      category: 'poi' as const,
      subcategory: 'monument',
      name: 'Marco Zero',
      center: { latitude: -23.5506, longitude: -46.6332 },
      distanceMeters: 16,
      heightMeters: null,
    },
  ];

  const defaultResult: GeographicQueryResult = {
    status: result?.status ?? 'ready',
    features,
    summary: result?.summary ?? {
      counts: { roads: 1, buildings: 1, parks: 1, pois: 1 },
      totalFeatures: features.length,
      nearestRoad: features[0] ?? null,
      nearestPark: features[2] ?? null,
      highlightedFeatures: features.filter((item) => Boolean(item.name)),
      queryRadiusMeters: 180,
      providerName: 'OpenStreetMap / Overpass API',
      attribution: '© OpenStreetMap contributors (ODbL)',
      fetchedAt: 10_000,
      hasPartialData: result?.status === 'partial',
      partialNotice:
        result?.status === 'partial' ? 'O provedor geográfico retornou dados parciais.' : null,
    },
    errorCode: result?.errorCode ?? null,
    message: result?.message ?? 'Contexto urbano real carregado (4 elementos OSM).',
    fromCache: result?.fromCache ?? false,
  };

  return {
    providerName: 'OpenStreetMap / Overpass API',
    attribution: '© OpenStreetMap contributors (ODbL)',
    fetchNearbyContext: vi.fn(async () => defaultResult),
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

describe('App — 3D exploration map, OSM context, complementary radar, geolocation, and Game Over', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders standby 3D map, complementary radar, and safety guidance without requesting location or OSM on load', () => {
    const locationProvider = makeLocationMock();
    const geographicProvider = makeGeographyMock();
    render(
      <App
        investigationOptions={{ locationProvider }}
        geographicOptions={{ provider: geographicProvider }}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Ghost Detector' })).toBeInTheDocument();
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Pronto');
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-mode', 'standby');
    expect(screen.getByTestId('map-standby-state')).toBeInTheDocument();
    expect(screen.getByTestId('map-attribution')).toHaveTextContent(/OpenStreetMap/i);
    expect(screen.getByRole('button', { name: 'Iniciar investigação' })).toBeInTheDocument();
    expect(screen.getByText(/Simulação fictícia:/i)).toBeInTheDocument();
    expect(screen.getByText(/pare em um local seguro/i)).toBeInTheDocument();
    expect(screen.queryAllByTestId('radar-signal-blip')).toHaveLength(0);
    expect(locationProvider.acquireLocation).not.toHaveBeenCalled();
    expect(geographicProvider.fetchNearbyContext).not.toHaveBeenCalled();
  });

  it('starts with device location, loads real OSM context, preserves complementary radar, and stops cleanly', async () => {
    vi.useFakeTimers();
    const locationProvider = makeLocationMock();
    const geographicProvider = makeGeographyMock();
    render(
      <App
        investigationOptions={{ locationProvider }}
        geographicOptions={{ provider: geographicProvider }}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(locationProvider.acquireLocation).toHaveBeenCalledTimes(1);
    expect(geographicProvider.fetchNearbyContext).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');
    expect(screen.getByTestId('location-source')).toHaveTextContent(
      'Localização do dispositivo (±22 m)',
    );
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-mode', 'device');
    expect(screen.getByTestId('map-origin-badge')).toHaveTextContent(
      /Referência do dispositivo · ±22 m/i,
    );
    expect(screen.getByTestId('map-geography-status')).toHaveTextContent(
      /OSM: 1 vias · 1 edifícios · 1 áreas verdes · 1 POIs/i,
    );
    expect(screen.getByTestId('geographic-context-panel')).toHaveTextContent('Rua XV de Novembro');
    expect(screen.getByTestId('geographic-context-panel')).toHaveTextContent('Praça da Sé');
    expect(screen.getByTestId('geographic-context-panel')).toHaveTextContent('Marco Zero');
    expect(screen.queryByTestId('location-notice')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Encerrar investigação' })).toBeInTheDocument();

    const blips = screen.getAllByTestId('radar-signal-blip');
    expect(blips.length).toBeGreaterThanOrEqual(1);
    expect(blips.length).toBeLessThanOrEqual(3);
    expect(screen.getByTestId('closest-distance').textContent).toMatch(/^~\d+ m$/);

    // Complementary radar can be collapsed and re-expanded without affecting investigation state.
    fireEvent.click(screen.getByTestId('radar-toggle-btn'));
    expect(screen.queryAllByTestId('radar-signal-blip')).toHaveLength(0);
    fireEvent.click(screen.getByTestId('radar-toggle-btn'));
    expect(screen.getAllByTestId('radar-signal-blip').length).toBeGreaterThanOrEqual(1);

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
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-mode', 'standby');
  });

  it('continues in explicit simulated mode without querying OSM when geolocation is denied', async () => {
    vi.useFakeTimers();
    const deniedProvider = makeLocationMock(
      createSimulatedFallbackResult('permission_denied', 10_000),
    );
    const geographicProvider = makeGeographyMock();
    render(
      <App
        investigationOptions={{ locationProvider: deniedProvider }}
        geographicOptions={{ provider: geographicProvider }}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(deniedProvider.acquireLocation).toHaveBeenCalledTimes(1);
    expect(geographicProvider.fetchNearbyContext).not.toHaveBeenCalled();
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');
    expect(screen.getByTestId('location-source')).toHaveTextContent('Localização simulada');
    expect(screen.getByTestId('location-notice')).toHaveTextContent(
      /Permissão de localização negada/i,
    );
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-mode', 'simulated');
    expect(screen.getByTestId('map-simulated-state')).toBeInTheDocument();
    expect(screen.getByTestId('geography-panel-status')).toHaveTextContent('Simulado');
    expect(screen.getAllByTestId('radar-signal-blip').length).toBeGreaterThanOrEqual(1);

    // Optional demonstrative 3D preview is explicitly badged as not representing real user location.
    fireEvent.click(screen.getByTestId('open-demo-map-btn'));
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-mode', 'demonstrative');
    expect(screen.getByTestId('map-demo-banner')).toHaveTextContent(/não é sua localização real/i);
  });

  it('keeps investigation and radar operational when geographic provider fails or WebGL is unavailable', async () => {
    vi.useFakeTimers();
    const locationProvider = makeLocationMock();
    const failingGeoProvider = makeGeographyMock({
      status: 'error',
      features: [],
      summary: createEmptyGeographicSummary(),
      errorCode: 'network_error',
      message: 'Sem conexão com o provedor geográfico. O radar continua ativo.',
    });

    render(
      <App
        investigationOptions={{ locationProvider }}
        geographicOptions={{ provider: failingGeoProvider }}
        mapOptions={{ forceMapUnavailable: true }}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');
    expect(screen.getByTestId('map-geography-status')).toHaveTextContent(
      /Contexto OSM indisponível/i,
    );
    expect(screen.getByTestId('geography-panel-status')).toHaveTextContent('Indisponível');
    expect(screen.getByTestId('geographic-context-panel')).toHaveTextContent(
      /O radar continua ativo/i,
    );
    expect(screen.getByTestId('geography-retry-btn')).toBeInTheDocument();
    expect(screen.getAllByTestId('radar-signal-blip').length).toBeGreaterThanOrEqual(1);
  });

  it('recovers real OSM context via retry button after a transient Overpass failure', async () => {
    vi.useFakeTimers();
    const locationProvider = makeLocationMock();
    let attempt = 0;
    const recoveredMock = makeGeographyMock();
    const flakyGeoProvider: GeographicDataProvider = {
      providerName: 'OpenStreetMap / Overpass API',
      attribution: '© OpenStreetMap contributors (ODbL)',
      fetchNearbyContext: vi.fn(async (loc, opts): Promise<GeographicQueryResult> => {
        attempt += 1;
        if (attempt === 1) {
          return {
            status: 'error',
            features: [],
            summary: createEmptyGeographicSummary(),
            errorCode: 'rate_limited',
            message:
              'Limite temporário do servidor OpenStreetMap/Overpass atingido. O radar continua ativo.',
            fromCache: false,
          };
        }
        return recoveredMock.fetchNearbyContext(loc, opts);
      }),
    };

    render(
      <App
        investigationOptions={{ locationProvider }}
        geographicOptions={{ provider: flakyGeoProvider }}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByTestId('geography-panel-status')).toHaveTextContent('Indisponível');
    expect(screen.getByTestId('geography-retry-btn')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId('geography-retry-btn'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(flakyGeoProvider.fetchNearbyContext).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('geography-panel-status')).toHaveTextContent('OSM');
    expect(screen.getByTestId('geographic-context-panel')).toHaveTextContent('Rua XV de Novembro');
  });

  it('triggers manifestation, displays Game Over, plays audio once, stops ticks, and restarts cleanly', async () => {
    vi.useFakeTimers();
    const audioPlayer = makeAudioMock();
    const flow = makeManifestationFlowOptions(audioPlayer);
    const geographicProvider = makeGeographyMock();

    render(
      <App
        investigationOptions={flow.options}
        geographicOptions={{ provider: geographicProvider }}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(audioPlayer.unlock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');

    await act(async () => {
      flow.advanceClockAndTimers(1000);
    });

    expect(screen.getByTestId('game-over-screen')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'GAME OVER' })).toBeInTheDocument();
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Game Over');
    expect(screen.getByTestId('event-log')).toHaveTextContent(/Manifestação detectada/i);
    expect(audioPlayer.playManifestation).toHaveBeenCalledTimes(1);

    const durationAtGameOver = screen.getByTestId('investigation-elapsed').textContent;

    await act(async () => {
      flow.advanceClockAndTimers(3000);
    });
    expect(audioPlayer.playManifestation).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('investigation-elapsed')).toHaveTextContent(
      durationAtGameOver ?? '00:01',
    );

    flow.resetRngForRestart();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar nova investigação' }));
      await Promise.resolve();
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
    const geographicProvider = makeGeographyMock();

    render(
      <App
        investigationOptions={flow.options}
        geographicOptions={{ provider: geographicProvider }}
      />,
    );

    const audioButton = screen.getByRole('button', { name: /Áudio indisponível/i });
    expect(audioButton).toBeDisabled();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));
      await Promise.resolve();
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

    const blockedAudio = makeAudioMock({
      isSupported: vi.fn(() => true),
      unlock: vi.fn(async () => false),
      playManifestation: vi.fn(async () => false),
    });
    const blockedFlow = makeManifestationFlowOptions(blockedAudio);

    const { unmount } = render(
      <App
        investigationOptions={blockedFlow.options}
        geographicOptions={{ provider: makeGeographyMock() }}
      />,
    );
    const startButtons = screen.getAllByRole('button', { name: 'Iniciar investigação' });
    await act(async () => {
      fireEvent.click(startButtons[startButtons.length - 1]);
      await Promise.resolve();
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
