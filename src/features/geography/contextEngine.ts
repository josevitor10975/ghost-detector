import {
  DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS,
  OSM_ATTRIBUTION_TEXT,
  calculateHaversineDistanceMeters,
  isValidGeoCoordinates,
  type GeoCoordinates,
  type GeographicCategory,
  type GeographicContextSummary,
  type GeographicFeature,
  type GeographicQueryResult,
} from './geography';

export interface RawOverpassElement {
  type?: unknown;
  id?: unknown;
  lat?: unknown;
  lon?: unknown;
  center?: {
    lat?: unknown;
    lon?: unknown;
  };
  tags?: Record<string, unknown>;
}

export interface RawOverpassResponse {
  elements?: unknown;
  remark?: unknown;
}

export interface NormalizationOptions {
  queryRadiusMeters?: number;
  providerName?: string;
  attribution?: string;
  fetchedAt?: number | null;
}

const PARK_LEISURE_VALUES = new Set(['park', 'garden', 'nature_reserve', 'playground', 'common']);
const PARK_LANDUSE_VALUES = new Set([
  'grass',
  'forest',
  'meadow',
  'recreation_ground',
  'village_green',
]);
const FLOOR_HEIGHT_METERS = 3.2;
const MAX_HIGHLIGHTED_FEATURES = 5;

function readStringTag(tags: Record<string, unknown>, key: string): string | null {
  const value = tags[key];
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parsePositiveNumber(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const match = raw.replace(',', '.').match(/^\d+(\.\d+)?/);
  if (!match) {
    return null;
  }
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function extractBuildingHeightMeters(tags: Record<string, unknown>): number | null {
  const explicitHeight = parsePositiveNumber(readStringTag(tags, 'height'));
  if (explicitHeight !== null) {
    return Number(Math.min(400, explicitHeight).toFixed(1));
  }

  const levels = parsePositiveNumber(readStringTag(tags, 'building:levels'));
  if (levels !== null) {
    return Number(Math.min(400, levels * FLOOR_HEIGHT_METERS).toFixed(1));
  }

  return null;
}

export function classifyOsmTags(
  tags: Record<string, unknown> | undefined,
): { category: GeographicCategory; subcategory: string } | null {
  if (!tags || typeof tags !== 'object') {
    return null;
  }

  const highway = readStringTag(tags, 'highway');
  if (highway) {
    return { category: 'road', subcategory: highway };
  }

  const leisure = readStringTag(tags, 'leisure');
  if (leisure && PARK_LEISURE_VALUES.has(leisure)) {
    return { category: 'park', subcategory: leisure };
  }

  const landuse = readStringTag(tags, 'landuse');
  if (landuse && PARK_LANDUSE_VALUES.has(landuse)) {
    return { category: 'park', subcategory: landuse };
  }

  const amenity = readStringTag(tags, 'amenity');
  const tourism = readStringTag(tags, 'tourism');
  const historic = readStringTag(tags, 'historic');
  const shop = readStringTag(tags, 'shop');
  const manMade = readStringTag(tags, 'man_made');
  const poiSubcategory = amenity ?? tourism ?? historic ?? shop ?? manMade;
  const building = readStringTag(tags, 'building');

  // Prefer POI classification when an explicit named landmark/venue also has a building tag.
  if (poiSubcategory && (readStringTag(tags, 'name') || !building)) {
    return { category: 'poi', subcategory: poiSubcategory };
  }

  if (building && building !== 'no') {
    return { category: 'building', subcategory: building };
  }

  return null;
}

function extractElementCenter(element: RawOverpassElement): GeoCoordinates | null {
  const lat =
    typeof element.lat === 'number'
      ? element.lat
      : typeof element.center?.lat === 'number'
        ? element.center.lat
        : null;
  const lon =
    typeof element.lon === 'number'
      ? element.lon
      : typeof element.center?.lon === 'number'
        ? element.center.lon
        : null;

  if (lat === null || lon === null) {
    return null;
  }

  const coords: GeoCoordinates = {
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lon.toFixed(6)),
  };

  return isValidGeoCoordinates(coords) ? coords : null;
}

export function createEmptyGeographicSummary(
  options: NormalizationOptions = {},
): GeographicContextSummary {
  return {
    counts: {
      roads: 0,
      buildings: 0,
      parks: 0,
      pois: 0,
    },
    totalFeatures: 0,
    nearestRoad: null,
    nearestPark: null,
    highlightedFeatures: [],
    queryRadiusMeters: options.queryRadiusMeters ?? DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS,
    providerName: options.providerName ?? 'OpenStreetMap / Overpass API',
    attribution: options.attribution ?? OSM_ATTRIBUTION_TEXT,
    fetchedAt: options.fetchedAt ?? null,
    hasPartialData: false,
    partialNotice: null,
  };
}

export function summarizeGeographicFeatures(
  features: GeographicFeature[],
  options: NormalizationOptions & {
    hasPartialData?: boolean;
    partialNotice?: string | null;
  } = {},
): GeographicContextSummary {
  const counts = {
    roads: 0,
    buildings: 0,
    parks: 0,
    pois: 0,
  };

  let nearestRoad: GeographicFeature | null = null;
  let nearestPark: GeographicFeature | null = null;

  for (const feature of features) {
    if (feature.category === 'road') {
      counts.roads += 1;
      if (
        !nearestRoad ||
        (feature.name && !nearestRoad.name) ||
        (Boolean(feature.name) === Boolean(nearestRoad.name) &&
          feature.distanceMeters < nearestRoad.distanceMeters)
      ) {
        nearestRoad = feature;
      }
    } else if (feature.category === 'building') {
      counts.buildings += 1;
    } else if (feature.category === 'park') {
      counts.parks += 1;
      if (!nearestPark || feature.distanceMeters < nearestPark.distanceMeters) {
        nearestPark = feature;
      }
    } else if (feature.category === 'poi') {
      counts.pois += 1;
    }
  }

  const seenHighlightNames = new Set<string>();
  const highlightedFeatures: GeographicFeature[] = [];

  for (const feature of features) {
    if (!feature.name) {
      continue;
    }
    const dedupKey = `${feature.category}:${feature.name.toLowerCase()}`;
    if (seenHighlightNames.has(dedupKey)) {
      continue;
    }
    seenHighlightNames.add(dedupKey);
    highlightedFeatures.push(feature);
    if (highlightedFeatures.length >= MAX_HIGHLIGHTED_FEATURES) {
      break;
    }
  }

  return {
    counts,
    totalFeatures: features.length,
    nearestRoad,
    nearestPark,
    highlightedFeatures,
    queryRadiusMeters: options.queryRadiusMeters ?? DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS,
    providerName: options.providerName ?? 'OpenStreetMap / Overpass API',
    attribution: options.attribution ?? OSM_ATTRIBUTION_TEXT,
    fetchedAt: options.fetchedAt ?? null,
    hasPartialData: Boolean(options.hasPartialData),
    partialNotice: options.partialNotice ?? null,
  };
}

/**
 * Location Context Engine: validates, normalizes, deduplicates, and summarizes
 * raw OSM/Overpass responses into neutral internal geographic models.
 */
export function normalizeOverpassPayload(
  rawPayload: unknown,
  origin: GeoCoordinates,
  options: NormalizationOptions = {},
): GeographicQueryResult {
  const baseSummary = createEmptyGeographicSummary(options);

  if (!rawPayload || typeof rawPayload !== 'object') {
    return {
      status: 'error',
      features: [],
      summary: baseSummary,
      errorCode: 'invalid_response',
      message: 'Resposta inválida do provedor geográfico. O radar continua disponível.',
      fromCache: false,
    };
  }

  const payload = rawPayload as RawOverpassResponse;
  if (!Array.isArray(payload.elements)) {
    return {
      status: 'error',
      features: [],
      summary: baseSummary,
      errorCode: 'invalid_response',
      message: 'Estrutura inesperada nos dados geográficos. O radar continua disponível.',
      fromCache: false,
    };
  }

  const remark =
    typeof payload.remark === 'string' && payload.remark.trim().length > 0
      ? payload.remark.trim()
      : null;

  const byId = new Map<string, GeographicFeature>();
  const roadByName = new Map<string, GeographicFeature>();
  let skippedInvalidCount = 0;

  for (const rawItem of payload.elements) {
    if (!rawItem || typeof rawItem !== 'object') {
      skippedInvalidCount += 1;
      continue;
    }

    const element = rawItem as RawOverpassElement;
    const osmType =
      element.type === 'node' || element.type === 'way' || element.type === 'relation'
        ? element.type
        : null;
    const osmId =
      typeof element.id === 'number' || typeof element.id === 'string' ? String(element.id) : null;

    if (!osmType || !osmId) {
      skippedInvalidCount += 1;
      continue;
    }

    const center = extractElementCenter(element);
    if (!center) {
      skippedInvalidCount += 1;
      continue;
    }

    const tags =
      element.tags && typeof element.tags === 'object'
        ? (element.tags as Record<string, unknown>)
        : undefined;
    const classified = classifyOsmTags(tags);
    if (!classified) {
      continue;
    }

    const id = `${osmType}/${osmId}`;
    if (byId.has(id)) {
      continue;
    }

    const name = tags ? readStringTag(tags, 'name') : null;
    const distanceMeters = calculateHaversineDistanceMeters(origin, center);
    const heightMeters =
      classified.category === 'building' && tags ? extractBuildingHeightMeters(tags) : null;

    const feature: GeographicFeature = {
      id,
      osmId,
      osmType,
      category: classified.category,
      subcategory: classified.subcategory,
      name,
      center,
      distanceMeters,
      heightMeters,
    };

    // Merge segmented ways of the same named street, keeping the closest segment.
    if (feature.category === 'road' && feature.name) {
      const roadKey = feature.name.toLowerCase();
      const existing = roadByName.get(roadKey);
      if (existing) {
        if (feature.distanceMeters < existing.distanceMeters) {
          byId.delete(existing.id);
          byId.set(feature.id, feature);
          roadByName.set(roadKey, feature);
        }
        continue;
      }
      roadByName.set(roadKey, feature);
    }

    byId.set(id, feature);
  }

  const features = Array.from(byId.values()).sort((a, b) => a.distanceMeters - b.distanceMeters);

  const hasPartialData = Boolean(remark) || skippedInvalidCount > 0;
  let partialNotice: string | null = null;
  if (remark) {
    partialNotice = 'O provedor geográfico retornou dados parciais nesta consulta.';
  } else if (skippedInvalidCount > 0 && features.length > 0) {
    partialNotice = 'Alguns elementos incompletos do OpenStreetMap foram ignorados.';
  }

  const summary = summarizeGeographicFeatures(features, {
    ...options,
    hasPartialData,
    partialNotice,
  });

  if (features.length === 0) {
    if (remark) {
      return {
        status: 'error',
        features: [],
        summary,
        errorCode: 'timeout',
        message: 'O provedor geográfico limitou ou interrompeu a consulta. O radar continua ativo.',
        fromCache: false,
      };
    }

    return {
      status: 'empty',
      features: [],
      summary,
      errorCode: null,
      message: 'Nenhum elemento mapeado encontrado neste raio no OpenStreetMap.',
      fromCache: false,
    };
  }

  if (hasPartialData) {
    return {
      status: 'partial',
      features,
      summary,
      errorCode: null,
      message: partialNotice ?? 'Contexto urbano carregado parcialmente do OpenStreetMap.',
      fromCache: false,
    };
  }

  return {
    status: 'ready',
    features,
    summary,
    errorCode: null,
    message: `Contexto urbano real carregado (${summary.totalFeatures} elementos OSM).`,
    fromCache: false,
  };
}
