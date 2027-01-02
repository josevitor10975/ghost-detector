import type { NormalizedLocation } from '../location/location';
import { createEmptyGeographicSummary, normalizeOverpassPayload } from './contextEngine';
import {
  DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS,
  OSM_ATTRIBUTION_TEXT,
  clampQueryRadiusMeters,
  roundCoordinateForPrivacy,
  type GeographicDataProvider,
  type GeographicErrorCode,
  type GeographicQueryOptions,
  type GeographicQueryResult,
} from './geography';

export const DEFAULT_OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const DEFAULT_PROVIDER_NAME = 'OpenStreetMap / Overpass API';
const DEFAULT_TIMEOUT_MS = 9_000;
const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 20;

export interface OverpassProviderOptions {
  endpointUrl?: string;
  providerName?: string;
  attribution?: string;
  timeoutMs?: number;
  cacheTtlMs?: number;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

interface CacheEntry {
  expiresAt: number;
  result: GeographicQueryResult;
}

/**
 * Builds a single bounded Overpass QL query covering roads, parks/green areas,
 * named POIs, and nearby buildings while keeping response size and server load small.
 */
export function buildOverpassQuery(
  latitude: number,
  longitude: number,
  radiusMeters: number,
): string {
  const safeLat = roundCoordinateForPrivacy(latitude);
  const safeLon = roundCoordinateForPrivacy(longitude);
  const safeRadius = clampQueryRadiusMeters(radiusMeters);

  return [
    '[out:json][timeout:8][maxsize:2097152];',
    `way["highway"~"^(primary|secondary|tertiary|residential|living_street|pedestrian|unclassified|service)$"](around:${safeRadius},${safeLat},${safeLon});`,
    'out center tags 35;',
    '(',
    `  nwr["leisure"~"^(park|garden|nature_reserve|playground|common)$"](around:${safeRadius},${safeLat},${safeLon});`,
    `  way["landuse"~"^(grass|forest|meadow|recreation_ground|village_green)$"](around:${safeRadius},${safeLat},${safeLon});`,
    ');',
    'out center tags 20;',
    '(',
    `  nwr["amenity"]["name"](around:${safeRadius},${safeLat},${safeLon});`,
    `  nwr["tourism"]["name"](around:${safeRadius},${safeLat},${safeLon});`,
    `  nwr["historic"]["name"](around:${safeRadius},${safeLat},${safeLon});`,
    `  nwr["shop"]["name"](around:${safeRadius},${safeLat},${safeLon});`,
    ');',
    'out center tags 25;',
    `way["building"](around:${safeRadius},${safeLat},${safeLon});`,
    'out center tags 40;',
  ].join('\n');
}

function createErrorResult(
  code: GeographicErrorCode,
  message: string,
  radiusMeters: number,
  providerName: string,
  attribution: string,
): GeographicQueryResult {
  return {
    status: 'error',
    features: [],
    summary: createEmptyGeographicSummary({
      queryRadiusMeters: radiusMeters,
      providerName,
      attribution,
      fetchedAt: null,
    }),
    errorCode: code,
    message,
    fromCache: false,
  };
}

function resolveDefaultEndpoint(): string {
  const configured =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.VITE_OVERPASS_ENDPOINT === 'string' &&
    import.meta.env.VITE_OVERPASS_ENDPOINT.trim().length > 0
      ? import.meta.env.VITE_OVERPASS_ENDPOINT.trim()
      : null;

  return configured ?? DEFAULT_OVERPASS_ENDPOINT;
}

export function createOverpassGeographicProvider(
  options: OverpassProviderOptions = {},
): GeographicDataProvider {
  const endpointUrl = options.endpointUrl ?? resolveDefaultEndpoint();
  const providerName = options.providerName ?? DEFAULT_PROVIDER_NAME;
  const attribution = options.attribution ?? OSM_ATTRIBUTION_TEXT;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const now = options.now ?? Date.now;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis);

  const cache = new Map<string, CacheEntry>();
  const inFlight = new Map<string, Promise<GeographicQueryResult>>();

  function readCache(key: string): GeographicQueryResult | null {
    const entry = cache.get(key);
    if (!entry) {
      return null;
    }
    if (now() >= entry.expiresAt) {
      cache.delete(key);
      return null;
    }
    return {
      ...entry.result,
      fromCache: true,
    };
  }

  function writeCache(key: string, result: GeographicQueryResult): void {
    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) {
        cache.delete(oldestKey);
      }
    }
    cache.set(key, {
      expiresAt: now() + cacheTtlMs,
      result,
    });
  }

  return {
    providerName,
    attribution,
    async fetchNearbyContext(
      location: NormalizedLocation,
      queryOptions: GeographicQueryOptions = {},
    ): Promise<GeographicQueryResult> {
      const radiusMeters = clampQueryRadiusMeters(
        queryOptions.radiusMeters ?? DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS,
      );

      // Never send simulated/null-island coordinates to external geographic services.
      if (location.source !== 'device') {
        return {
          status: 'empty',
          features: [],
          summary: createEmptyGeographicSummary({
            queryRadiusMeters: radiusMeters,
            providerName,
            attribution,
            fetchedAt: null,
          }),
          errorCode: null,
          message: 'Localização simulada ativa — consulta geográfica externa não realizada.',
          fromCache: false,
        };
      }

      const roundedLat = roundCoordinateForPrivacy(location.latitude);
      const roundedLon = roundCoordinateForPrivacy(location.longitude);
      const cacheKey = `${roundedLat}:${roundedLon}:${radiusMeters}`;

      const cached = readCache(cacheKey);
      if (cached) {
        return cached;
      }

      const pending = inFlight.get(cacheKey);
      if (pending) {
        return pending;
      }

      if (typeof fetchImpl !== 'function') {
        return createErrorResult(
          'network_error',
          'Cliente HTTP indisponível para consultar contexto geográfico. O radar continua ativo.',
          radiusMeters,
          providerName,
          attribution,
        );
      }

      const queryBody = new URLSearchParams({
        data: buildOverpassQuery(roundedLat, roundedLon, radiusMeters),
      }).toString();

      const requestPromise = (async (): Promise<GeographicQueryResult> => {
        const controller = new AbortController();
        let timedOut = false;

        const onExternalAbort = () => {
          controller.abort();
        };

        if (queryOptions.signal) {
          if (queryOptions.signal.aborted) {
            return createErrorResult(
              'timeout',
              'Consulta geográfica cancelada. O radar continua ativo.',
              radiusMeters,
              providerName,
              attribution,
            );
          }
          queryOptions.signal.addEventListener('abort', onExternalAbort, { once: true });
        }

        const timeoutHandle = globalThis.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs);

        try {
          const response = await fetchImpl(endpointUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
              Accept: 'application/json',
            },
            body: queryBody,
            signal: controller.signal,
          });

          if (response.status === 429) {
            return createErrorResult(
              'rate_limited',
              'Limite temporário do servidor OpenStreetMap/Overpass atingido. O radar continua ativo.',
              radiusMeters,
              providerName,
              attribution,
            );
          }

          if (response.status === 504 || response.status === 408) {
            return createErrorResult(
              'timeout',
              'Tempo esgotado no provedor geográfico. O radar continua ativo.',
              radiusMeters,
              providerName,
              attribution,
            );
          }

          if (!response.ok) {
            return createErrorResult(
              'provider_error',
              `Provedor geográfico indisponível (HTTP ${response.status}). O radar continua ativo.`,
              radiusMeters,
              providerName,
              attribution,
            );
          }

          let rawJson: unknown;
          try {
            rawJson = await response.json();
          } catch {
            return createErrorResult(
              'invalid_response',
              'Não foi possível ler os dados geográficos retornados. O radar continua ativo.',
              radiusMeters,
              providerName,
              attribution,
            );
          }

          const normalized = normalizeOverpassPayload(
            rawJson,
            { latitude: location.latitude, longitude: location.longitude },
            {
              queryRadiusMeters: radiusMeters,
              providerName,
              attribution,
              fetchedAt: now(),
            },
          );

          if (normalized.status !== 'error') {
            writeCache(cacheKey, normalized);
          }

          return normalized;
        } catch (error) {
          if (timedOut) {
            return createErrorResult(
              'timeout',
              'Tempo esgotado ao carregar o contexto geográfico. O radar continua ativo.',
              radiusMeters,
              providerName,
              attribution,
            );
          }

          if (error instanceof DOMException && error.name === 'AbortError') {
            return createErrorResult(
              'timeout',
              'Consulta geográfica interrompida. O radar continua ativo.',
              radiusMeters,
              providerName,
              attribution,
            );
          }

          return createErrorResult(
            'network_error',
            'Sem conexão com o provedor geográfico. O radar continua ativo.',
            radiusMeters,
            providerName,
            attribution,
          );
        } finally {
          globalThis.clearTimeout(timeoutHandle);
          queryOptions.signal?.removeEventListener('abort', onExternalAbort);
          inFlight.delete(cacheKey);
        }
      })();

      inFlight.set(cacheKey, requestPromise);
      return requestPromise;
    },
  };
}
