import { describe, expect, it, vi } from 'vitest';
import {
  classifyOsmTags,
  normalizeOverpassPayload,
} from '../../src/features/geography/contextEngine';
import {
  calculateHaversineDistanceMeters,
  clampQueryRadiusMeters,
  roundCoordinateForPrivacy,
} from '../../src/features/geography/geography';
import {
  buildOverpassQuery,
  createOverpassGeographicProvider,
} from '../../src/features/geography/overpassAdapter';
import {
  createSimulatedLocation,
  type NormalizedLocation,
} from '../../src/features/location/location';

const SAMPLE_ORIGIN = {
  latitude: -23.55052,
  longitude: -46.633308,
};

const DEVICE_LOCATION: NormalizedLocation = {
  latitude: SAMPLE_ORIGIN.latitude,
  longitude: SAMPLE_ORIGIN.longitude,
  accuracyMeters: 18,
  timestamp: 100_000,
  source: 'device',
};

describe('geography — Location Context Engine & normalization', () => {
  it('classifies roads, buildings, parks, and POIs and ignores unknown tags safely', () => {
    expect(classifyOsmTags({ highway: 'residential', name: 'Rua Direita' })).toEqual({
      category: 'road',
      subcategory: 'residential',
    });
    expect(classifyOsmTags({ leisure: 'park', name: 'Praça da Sé' })).toEqual({
      category: 'park',
      subcategory: 'park',
    });
    expect(classifyOsmTags({ landuse: 'grass' })).toEqual({
      category: 'park',
      subcategory: 'grass',
    });
    expect(classifyOsmTags({ amenity: 'cafe', name: 'Café Central', building: 'yes' })).toEqual({
      category: 'poi',
      subcategory: 'cafe',
    });
    expect(classifyOsmTags({ building: 'commercial' })).toEqual({
      category: 'building',
      subcategory: 'commercial',
    });
    expect(classifyOsmTags({ building: 'no' })).toBeNull();
    expect(classifyOsmTags({ power: 'substation', unknown_tag: 'abc' })).toBeNull();
    expect(classifyOsmTags(undefined)).toBeNull();
  });

  it('normalizes valid Overpass payloads, deduplicates roads by name, and computes factual distances', () => {
    const payload = {
      elements: [
        {
          type: 'way',
          id: 101,
          center: { lat: -23.5504, lon: -46.6333 },
          tags: { highway: 'pedestrian', name: 'Rua XV de Novembro' },
        },
        {
          // Farther segment of the same named street should be deduplicated in favor of closer one.
          type: 'way',
          id: 102,
          center: { lat: -23.5495, lon: -46.6333 },
          tags: { highway: 'pedestrian', name: 'Rua XV de Novembro' },
        },
        {
          type: 'way',
          id: 201,
          center: { lat: -23.5508, lon: -46.6331 },
          tags: { building: 'commercial', 'building:levels': '6' },
        },
        {
          type: 'way',
          id: 202,
          center: { lat: -23.5509, lon: -46.6334 },
          tags: { building: 'yes', height: '24 m' },
        },
        {
          type: 'way',
          id: 301,
          center: { lat: -23.5502, lon: -46.6335 },
          tags: { leisure: 'park', name: 'Praça da Sé' },
        },
        {
          type: 'node',
          id: 401,
          lat: -23.5506,
          lon: -46.6332,
          tags: { historic: 'monument', name: 'Marco Zero' },
        },
        {
          // Unknown/non-categorized tag is safely ignored without triggering partial error.
          type: 'node',
          id: 999,
          lat: -23.5505,
          lon: -46.6333,
          tags: { barrier: 'bollard' },
        },
      ],
    };

    const result = normalizeOverpassPayload(payload, SAMPLE_ORIGIN, { fetchedAt: 200_000 });

    expect(result.status).toBe('ready');
    expect(result.errorCode).toBeNull();
    expect(result.summary.counts).toEqual({
      roads: 1,
      buildings: 2,
      parks: 1,
      pois: 1,
    });
    expect(result.summary.totalFeatures).toBe(5);
    expect(result.summary.nearestRoad?.name).toBe('Rua XV de Novembro');
    expect(result.summary.nearestPark?.name).toBe('Praça da Sé');

    const buildingWithLevels = result.features.find((item) => item.osmId === '201');
    const buildingWithHeight = result.features.find((item) => item.osmId === '202');
    expect(buildingWithLevels?.heightMeters).toBe(19.2);
    expect(buildingWithHeight?.heightMeters).toBe(24);
    expect(result.features[0].distanceMeters).toBeLessThanOrEqual(
      result.features[result.features.length - 1].distanceMeters,
    );
  });

  it('returns empty status when provider returns no matching elements', () => {
    const result = normalizeOverpassPayload({ elements: [] }, SAMPLE_ORIGIN);

    expect(result.status).toBe('empty');
    expect(result.features).toEqual([]);
    expect(result.errorCode).toBeNull();
    expect(result.message).toMatch(/Nenhum elemento mapeado/i);
  });

  it('returns partial status when Overpass includes remark or malformed elements alongside valid data', () => {
    const withMalformed = normalizeOverpassPayload(
      {
        elements: [
          null,
          { type: 'node', id: 1 }, // missing lat/lon
          {
            type: 'node',
            id: 2,
            lat: -23.5505,
            lon: -46.6333,
            tags: { amenity: 'library', name: 'Biblioteca Municipal' },
          },
        ],
      },
      SAMPLE_ORIGIN,
    );

    expect(withMalformed.status).toBe('partial');
    expect(withMalformed.features).toHaveLength(1);
    expect(withMalformed.summary.hasPartialData).toBe(true);

    const withRemark = normalizeOverpassPayload(
      {
        remark: 'runtime error: Query timed out in "recurse" at line 4.',
        elements: [
          {
            type: 'way',
            id: 10,
            center: { lat: -23.5504, lon: -46.6333 },
            tags: { highway: 'residential', name: 'Rua Augusta' },
          },
        ],
      },
      SAMPLE_ORIGIN,
    );

    expect(withRemark.status).toBe('partial');
    expect(withRemark.summary.partialNotice).toMatch(/parciais/i);
  });

  it('returns error status on invalid payloads or empty payload with Overpass remark', () => {
    expect(normalizeOverpassPayload(null, SAMPLE_ORIGIN).errorCode).toBe('invalid_response');
    expect(normalizeOverpassPayload({ unexpected: true }, SAMPLE_ORIGIN).errorCode).toBe(
      'invalid_response',
    );

    const remarkedEmpty = normalizeOverpassPayload(
      { remark: 'Query timed out', elements: [] },
      SAMPLE_ORIGIN,
    );
    expect(remarkedEmpty.status).toBe('error');
    expect(remarkedEmpty.errorCode).toBe('timeout');
  });

  it('clamps query radius, rounds coordinates for privacy, and computes Haversine distances', () => {
    expect(clampQueryRadiusMeters(20)).toBe(60);
    expect(clampQueryRadiusMeters(9999)).toBe(250);
    expect(roundCoordinateForPrivacy(-23.5505298)).toBe(-23.5505);

    const query = buildOverpassQuery(-23.5505298, -46.6333089, 180);
    expect(query).toContain('(around:180,-23.5505,-46.6333)');
    expect(query).toContain('[timeout:8][maxsize:2097152]');

    const meters = calculateHaversineDistanceMeters(
      { latitude: -23.5505, longitude: -46.6333 },
      { latitude: -23.5514, longitude: -46.6333 },
    );
    expect(meters).toBeGreaterThan(95);
    expect(meters).toBeLessThan(105);
  });
});

describe('geography — Overpass adapter behavior, caching, and error handling', () => {
  it('never calls external network when location source is simulated', async () => {
    const fetchMock = vi.fn();
    const provider = createOverpassGeographicProvider({
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const result = await provider.fetchNearbyContext(createSimulatedLocation(10_000));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.status).toBe('empty');
    expect(result.features).toEqual([]);
  });

  it('caches successful results in memory by rounded grid cell and deduplicates in-flight calls', async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    let clock = 50_000;
    const provider = createOverpassGeographicProvider({
      fetchImpl: fetchMock as unknown as typeof fetch,
      now: () => clock,
      cacheTtlMs: 60_000,
    });

    const p1 = provider.fetchNearbyContext(DEVICE_LOCATION);
    const p2 = provider.fetchNearbyContext({
      ...DEVICE_LOCATION,
      // Slight GPS jitter inside same 4-decimal privacy cell hits same in-flight request.
      latitude: -23.55051,
      longitude: -46.63331,
    });

    resolveFetch(
      new Response(
        JSON.stringify({
          elements: [
            {
              type: 'way',
              id: 50,
              center: { lat: -23.5504, lon: -46.6333 },
              tags: { highway: 'residential', name: 'Rua Direita' },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(r1.status).toBe('ready');
    expect(r2.status).toBe('ready');

    clock += 5_000;
    const cached = await provider.fetchNearbyContext(DEVICE_LOCATION);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cached.fromCache).toBe(true);
    expect(cached.summary.nearestRoad?.name).toBe('Rua Direita');
  });

  it('handles HTTP 429, HTTP 504, HTTP 500, invalid JSON, and network rejection cleanly', async () => {
    const rateLimitedProvider = createOverpassGeographicProvider({
      fetchImpl: vi.fn(
        async () => new Response('Too Many Requests', { status: 429 }),
      ) as unknown as typeof fetch,
    });
    const rateLimited = await rateLimitedProvider.fetchNearbyContext(DEVICE_LOCATION);
    expect(rateLimited.status).toBe('error');
    expect(rateLimited.errorCode).toBe('rate_limited');

    const gatewayTimeoutProvider = createOverpassGeographicProvider({
      fetchImpl: vi.fn(
        async () => new Response('Timeout', { status: 504 }),
      ) as unknown as typeof fetch,
    });
    const gatewayTimeout = await gatewayTimeoutProvider.fetchNearbyContext(DEVICE_LOCATION);
    expect(gatewayTimeout.status).toBe('error');
    expect(gatewayTimeout.errorCode).toBe('timeout');

    const serverErrorProvider = createOverpassGeographicProvider({
      fetchImpl: vi.fn(
        async () => new Response('Error', { status: 502 }),
      ) as unknown as typeof fetch,
    });
    const serverError = await serverErrorProvider.fetchNearbyContext(DEVICE_LOCATION);
    expect(serverError.status).toBe('error');
    expect(serverError.errorCode).toBe('provider_error');

    const invalidJsonProvider = createOverpassGeographicProvider({
      fetchImpl: vi.fn(
        async () => new Response('<html>bad</html>', { status: 200 }),
      ) as unknown as typeof fetch,
    });
    const invalidJson = await invalidJsonProvider.fetchNearbyContext(DEVICE_LOCATION);
    expect(invalidJson.status).toBe('error');
    expect(invalidJson.errorCode).toBe('invalid_response');

    const networkErrorProvider = createOverpassGeographicProvider({
      fetchImpl: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }) as unknown as typeof fetch,
    });
    const networkError = await networkErrorProvider.fetchNearbyContext(DEVICE_LOCATION);
    expect(networkError.status).toBe('error');
    expect(networkError.errorCode).toBe('network_error');

    const requestTimeoutProvider = createOverpassGeographicProvider({
      fetchImpl: vi.fn(
        async () => new Response('Request Timeout', { status: 408 }),
      ) as unknown as typeof fetch,
    });
    const requestTimeout = await requestTimeoutProvider.fetchNearbyContext(DEVICE_LOCATION);
    expect(requestTimeout.status).toBe('error');
    expect(requestTimeout.errorCode).toBe('timeout');
  });

  it('blocks external Overpass requests when a device location exceeds the 150 m accuracy limit', async () => {
    const fetchMock = vi.fn();
    const provider = createOverpassGeographicProvider({
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const unreliableDeviceLocation: NormalizedLocation = {
      latitude: -6.2414,
      longitude: -42.8548,
      accuracyMeters: 151,
      timestamp: 100_000,
      source: 'device',
    };

    const result = await provider.fetchNearbyContext(unreliableDeviceLocation);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.status).toBe('empty');
    expect(result.message).toMatch(/150 m/i);
  });

  it('terminates stalled Overpass requests on local timeoutMs and returns timeout errorCode', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

    const provider = createOverpassGeographicProvider({
      fetchImpl: fetchMock as unknown as typeof fetch,
      timeoutMs: 1_500,
    });

    const pending = provider.fetchNearbyContext(DEVICE_LOCATION);
    await vi.advanceTimersByTimeAsync(1_600);
    const result = await pending;

    expect(result.status).toBe('error');
    expect(result.errorCode).toBe('timeout');
    vi.useRealTimers();
  });

  it('keeps shared in-flight Overpass requests alive if one concurrent caller aborts (React StrictMode safety)', async () => {
    let resolveFetch!: (value: Response) => void;
    let receivedSignal: AbortSignal | undefined;
    const fetchMock = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
      receivedSignal = init?.signal ?? undefined;
      return new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      });
    });

    const provider = createOverpassGeographicProvider({
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const amaranteFixture: NormalizedLocation = {
      latitude: -6.2414,
      longitude: -42.8548,
      accuracyMeters: 28,
      timestamp: 100_000,
      source: 'device',
    };

    const callerA = new AbortController();
    const callerB = new AbortController();

    const pA = provider.fetchNearbyContext(amaranteFixture, { signal: callerA.signal });
    const pB = provider.fetchNearbyContext(amaranteFixture, { signal: callerB.signal });

    // Caller A unmounts/aborts while Caller B is still active.
    callerA.abort();
    const resA = await pA;
    expect(resA.status).toBe('error');
    expect(receivedSignal?.aborted).toBe(false);

    // Underlying fetch finishes cleanly for Caller B.
    resolveFetch(
      new Response(
        JSON.stringify({
          elements: [
            {
              type: 'way',
              id: 701,
              center: { lat: -6.2415, lon: -42.8547 },
              tags: { highway: 'residential', name: 'Avenida Desembargador Amaral' },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const resB = await pB;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(resB.status).toBe('ready');
    expect(resB.summary.nearestRoad?.name).toBe('Avenida Desembargador Amaral');
  });
});
