import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RadarSignal } from '../../src/features/entities/domain/entity';
import { createEmptyGeographicSummary } from '../../src/features/geography/contextEngine';
import type { NormalizedLocation } from '../../src/features/location/location';
import { ExplorationMap, type ExplorationMapProps } from '../../src/features/map/ExplorationMap';
import { MAP_LAYER_IDS } from '../../src/features/map/mapStyle';

// Controlled fixture coordinates for Amarante, Piauí (test fixture only — not real device GPS validation).
const AMARANTE_FIXTURE_LOCATION: NormalizedLocation = {
  latitude: -6.2414,
  longitude: -42.8548,
  accuracyMeters: 35,
  timestamp: 1_700_000_000_000,
  source: 'device',
};

const SAMPLE_SIGNAL: RadarSignal = {
  id: 'sig-1',
  x: 18,
  y: 24,
  normalizedX: 0.18,
  normalizedY: 0.24,
  distanceMeters: 30,
  bearingDegrees: 37,
  cardinalDirection: 'NE',
  intensity: 0.7,
  level: 'moderate',
  visible: true,
  unstable: false,
  isWithinCriticalDistance: false,
};

interface FakeMapRecord {
  options: Record<string, unknown>;
  canvas: HTMLCanvasElement;
  emit: (event: string, payload?: unknown) => void;
  setPitch: ReturnType<typeof vi.fn>;
  setMaxPitch: ReturnType<typeof vi.fn>;
  easeTo: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  zoomIn: ReturnType<typeof vi.fn>;
  zoomOut: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  setLayoutProperty: ReturnType<typeof vi.fn>;
  setPaintProperty: ReturnType<typeof vi.fn>;
  addLayer: ReturnType<typeof vi.fn>;
  addSource: ReturnType<typeof vi.fn>;
  layers: Set<string>;
  sources: Map<string, { setData: ReturnType<typeof vi.fn> }>;
  layoutProps: Map<string, Record<string, unknown>>;
}

function createFakeMapLibreFactory(
  styleProvider: (attempt: number) => {
    layers?: Array<Record<string, unknown>>;
    sources?: Record<string, unknown>;
  } | null = () => ({
    sources: { openmaptiles: { type: 'vector' } },
    layers: [
      { id: 'background', type: 'background' },
      { id: 'building', type: 'fill', source: 'openmaptiles', 'source-layer': 'building' },
      { id: 'water_name', type: 'symbol' },
    ],
  }),
) {
  const instances: FakeMapRecord[] = [];

  const mapLoader = vi.fn(async () => {
    class FakeAttributionControl {}

    class FakeMap {
      private listeners = new Map<string, Array<(payload?: unknown) => void>>();
      private record: FakeMapRecord;
      private styleData: ReturnType<typeof styleProvider>;

      constructor(options: Record<string, unknown>) {
        const attempt = instances.length;
        this.styleData = styleProvider(attempt);
        const layers = new Set<string>(
          (this.styleData?.layers ?? [])
            .map((layer) => layer.id)
            .filter((id): id is string => typeof id === 'string'),
        );
        const sources = new Map<string, { setData: ReturnType<typeof vi.fn> }>();
        const layoutProps = new Map<string, Record<string, unknown>>();
        const canvas = document.createElement('canvas');

        this.record = {
          options,
          canvas,
          emit: (event: string, payload?: unknown) => {
            for (const handler of this.listeners.get(event) ?? []) {
              handler(payload);
            }
          },
          setPitch: vi.fn(),
          setMaxPitch: vi.fn(),
          easeTo: vi.fn(),
          stop: vi.fn(),
          zoomIn: vi.fn(),
          zoomOut: vi.fn(),
          remove: vi.fn(),
          setLayoutProperty: vi.fn((layerId: string, prop: string, val: unknown) => {
            const current = layoutProps.get(layerId) ?? {};
            current[prop] = val;
            layoutProps.set(layerId, current);
          }),
          setPaintProperty: vi.fn(),
          addLayer: vi.fn((layer: { id: string }) => {
            layers.add(layer.id);
          }),
          addSource: vi.fn((id: string) => {
            sources.set(id, { setData: vi.fn() });
          }),
          layers,
          sources,
          layoutProps,
        };

        instances.push(this.record);
      }

      on(event: string, handler: (payload?: unknown) => void) {
        const list = this.listeners.get(event) ?? [];
        list.push(handler);
        this.listeners.set(event, list);
        return this;
      }

      addControl() {
        return this;
      }

      getCanvas() {
        return this.record.canvas;
      }

      getStyle() {
        return this.styleData;
      }

      getLayer(id: string) {
        return this.record.layers.has(id) ? { id } : undefined;
      }

      addLayer(layer: { id: string }) {
        this.record.addLayer(layer);
      }

      getSource(id: string) {
        return this.record.sources.get(id);
      }

      addSource(id: string) {
        this.record.addSource(id);
      }

      setPaintProperty(layerId: string, prop: string, value: unknown) {
        this.record.setPaintProperty(layerId, prop, value);
      }

      setLayoutProperty(layerId: string, prop: string, value: unknown) {
        this.record.setLayoutProperty(layerId, prop, value);
      }

      setPitch(pitch: number) {
        this.record.setPitch(pitch);
      }

      setMaxPitch(pitch: number) {
        this.record.setMaxPitch(pitch);
      }

      easeTo(opts: Record<string, unknown>) {
        this.record.easeTo(opts);
      }

      stop() {
        this.record.stop();
      }

      zoomIn(opts?: Record<string, unknown>) {
        this.record.zoomIn(opts);
      }

      zoomOut(opts?: Record<string, unknown>) {
        this.record.zoomOut(opts);
      }

      remove() {
        this.record.remove();
      }
    }

    return {
      Map: FakeMap,
      AttributionControl: FakeAttributionControl,
      setWorkerUrl: vi.fn(),
    } as unknown as Awaited<ReturnType<NonNullable<ExplorationMapProps['mapLoader']>>>;
  });

  return { mapLoader, instances };
}

function makeBaseProps(overrides: Partial<ExplorationMapProps> = {}): ExplorationMapProps {
  return {
    status: 'active',
    isAcquiringLocation: false,
    location: AMARANTE_FIXTURE_LOCATION,
    locationFallbackReason: null,
    locationNotice: null,
    signals: [SAMPLE_SIGNAL],
    hasCriticalSignal: false,
    geographyStatus: 'ready',
    geographyFeatures: [],
    geographySummary: createEmptyGeographicSummary(),
    geographyMessage: null,
    checkWebGLSupported: () => true,
    ...overrides,
  };
}

describe('ExplorationMap — resilience, timeout, recovery, 2D/3D sync, and accuracy enforcement', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('prevents infinite loading by timing out and supports manual recovery via retry button', async () => {
    vi.useFakeTimers();
    const { mapLoader, instances } = createFakeMapLibreFactory();

    render(<ExplorationMap {...makeBaseProps({ mapLoader, loadTimeoutMs: 2_000 })} />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId('exploration-map')).toHaveAttribute(
      'data-map-render-state',
      'loading',
    );
    expect(screen.getByTestId('map-loading-banner')).toBeInTheDocument();

    // Advance past timeout without style.load firing.
    act(() => {
      vi.advanceTimersByTime(2_100);
    });

    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-render-state', 'error');
    expect(screen.getByTestId('exploration-map')).toHaveAttribute(
      'data-map-error-reason',
      'timeout',
    );
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: /Tempo esgotado ao carregar os tiles do mapa/i,
      }),
    ).toBeInTheDocument();
    expect(instances[0].remove).toHaveBeenCalledTimes(1);

    // Retry recovers cleanly when style.load arrives.
    await act(async () => {
      fireEvent.click(screen.getByTestId('map-retry-btn'));
      await Promise.resolve();
    });

    expect(instances).toHaveLength(2);
    act(() => {
      instances[1].emit('style.load');
    });

    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-render-state', 'ready');
    expect(screen.queryByTestId('map-unavailable-state')).not.toBeInTheDocument();
  });

  it('handles invalid map style explicitly and recovers when network comes back online', async () => {
    const { mapLoader, instances } = createFakeMapLibreFactory((attempt) =>
      attempt === 0
        ? { sources: {}, layers: [] }
        : {
            sources: { openmaptiles: { type: 'vector' } },
            layers: [
              { id: 'background', type: 'background' },
              { id: 'building', type: 'fill', source: 'openmaptiles', 'source-layer': 'building' },
            ],
          },
    );

    render(<ExplorationMap {...makeBaseProps({ mapLoader })} />);

    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      instances[0].emit('style.load');
    });

    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-render-state', 'error');
    expect(screen.getByTestId('exploration-map')).toHaveAttribute(
      'data-map-error-reason',
      'style_invalid',
    );
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: /Estilo cartográfico inválido ou incompleto/i,
      }),
    ).toBeInTheDocument();

    // Browser connectivity recovery triggers automatic re-attempt.
    await act(async () => {
      window.dispatchEvent(new Event('online'));
      await Promise.resolve();
    });

    expect(instances).toHaveLength(2);
    act(() => {
      instances[1].emit('style.load');
    });

    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-render-state', 'ready');
  });

  it('surfaces post-load tile errors separately without blocking the map and handles webglcontextlost', async () => {
    const { mapLoader, instances } = createFakeMapLibreFactory();

    render(<ExplorationMap {...makeBaseProps({ mapLoader })} />);

    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      instances[0].emit('style.load');
    });
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-render-state', 'ready');

    // Simulate tile failure after style load.
    act(() => {
      instances[0].emit('error', { error: { status: 503, message: 'Failed to fetch tile' } });
    });

    expect(screen.getByTestId('map-tile-warning')).toHaveTextContent(
      /Falha ao carregar alguns tiles do mapa/i,
    );
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-render-state', 'ready');

    // Simulate WebGL context loss on canvas.
    act(() => {
      instances[0].canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    });

    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-render-state', 'error');
    expect(screen.getByTestId('exploration-map')).toHaveAttribute(
      'data-map-error-reason',
      'webgl_context_lost',
    );
    expect(screen.getByTestId('map-retry-btn')).toBeInTheDocument();
  });

  it('synchronizes 2D/3D selection even when toggled during initial loading and preserves choice on recenter/updates', async () => {
    const { mapLoader, instances } = createFakeMapLibreFactory();

    const { rerender } = render(<ExplorationMap {...makeBaseProps({ mapLoader })} />);

    await act(async () => {
      await Promise.resolve();
    });

    // User switches from 3D -> 2D WHILE MapLibre style is still loading.
    fireEvent.click(screen.getByTestId('map-pitch-toggle'));
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-view-mode', '2d');
    expect(screen.getByTestId('map-pitch-toggle')).toHaveTextContent('2D');

    // Now style.load fires asynchronously — it MUST honor the latest 2D selection, not stale 3D!
    act(() => {
      instances[0].emit('style.load');
    });

    expect(instances[0].setMaxPitch).toHaveBeenLastCalledWith(0);
    expect(instances[0].setPitch).toHaveBeenLastCalledWith(0);
    expect(instances[0].layoutProps.get(MAP_LAYER_IDS.buildings3d)?.visibility).toBe('none');

    // Geographic data updates must NOT overwrite user's 2D mode.
    rerender(
      <ExplorationMap
        {...makeBaseProps({
          mapLoader,
          geographyFeatures: [
            {
              id: 'way/1',
              osmId: '1',
              osmType: 'way',
              category: 'park',
              subcategory: 'park',
              name: 'Praça Principal',
              center: { latitude: -6.2412, longitude: -42.8549 },
              distanceMeters: 22,
              heightMeters: null,
            },
          ],
        })}
      />,
    );
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-view-mode', '2d');

    // Recenter in 2D mode must preserve pitch: 0.
    fireEvent.click(screen.getByTestId('map-recenter-btn'));
    expect(instances[0].stop).toHaveBeenCalled();
    expect(instances[0].easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({
        center: [AMARANTE_FIXTURE_LOCATION.longitude, AMARANTE_FIXTURE_LOCATION.latitude],
        pitch: 0,
      }),
    );

    // Toggle back to 3D — cancels in-flight animation, raises maxPitch, shows buildings3d, pitches to 54.
    fireEvent.click(screen.getByTestId('map-pitch-toggle'));
    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-view-mode', '3d');
    expect(instances[0].setMaxPitch).toHaveBeenLastCalledWith(60);
    expect(instances[0].layoutProps.get(MAP_LAYER_IDS.buildings3d)?.visibility).toBe('visible');
    expect(instances[0].easeTo).toHaveBeenLastCalledWith(expect.objectContaining({ pitch: 54 }));
  });

  it('rejects device locations exceeding the 150 m accuracy limit and never renders them as real GPS pins', () => {
    const { mapLoader } = createFakeMapLibreFactory();

    render(
      <ExplorationMap
        {...makeBaseProps({
          mapLoader,
          location: {
            ...AMARANTE_FIXTURE_LOCATION,
            accuracyMeters: 185,
          },
        })}
      />,
    );

    expect(screen.getByTestId('exploration-map')).toHaveAttribute('data-map-mode', 'simulated');
    expect(screen.getByTestId('map-simulated-state')).toBeInTheDocument();
    expect(screen.getByText(/precisão acima de 150 m/i)).toBeInTheDocument();
    expect(mapLoader).not.toHaveBeenCalled();
  });
});
