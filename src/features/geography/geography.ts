import type { NormalizedLocation } from '../location/location';

export type GeographicCategory = 'road' | 'building' | 'park' | 'poi';

export type GeographicContextStatus = 'idle' | 'loading' | 'ready' | 'partial' | 'empty' | 'error';

export type GeographicErrorCode =
  'network_error' | 'timeout' | 'rate_limited' | 'invalid_response' | 'provider_error';

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

export interface GeographicFeature {
  id: string;
  osmId: string;
  osmType: 'node' | 'way' | 'relation';
  category: GeographicCategory;
  /** Neutral OSM tag subcategory (e.g. 'residential', 'park', 'cafe', 'building'). */
  subcategory: string;
  name: string | null;
  center: GeoCoordinates;
  /** Approximate great-circle distance in meters from the session reference location. */
  distanceMeters: number;
  /** Estimated building height in meters only when explicitly derivable from OSM tags. */
  heightMeters: number | null;
}

export interface GeographicCategoryCounts {
  roads: number;
  buildings: number;
  parks: number;
  pois: number;
}

export interface GeographicContextSummary {
  counts: GeographicCategoryCounts;
  totalFeatures: number;
  nearestRoad: GeographicFeature | null;
  nearestPark: GeographicFeature | null;
  /** Closest named real features for neutral spatial context (never paranormal claims). */
  highlightedFeatures: GeographicFeature[];
  queryRadiusMeters: number;
  providerName: string;
  attribution: string;
  fetchedAt: number | null;
  hasPartialData: boolean;
  partialNotice: string | null;
}

export interface GeographicQueryOptions {
  radiusMeters?: number;
  signal?: AbortSignal;
}

export interface GeographicQueryResult {
  status: Exclude<GeographicContextStatus, 'idle' | 'loading'>;
  features: GeographicFeature[];
  summary: GeographicContextSummary;
  errorCode: GeographicErrorCode | null;
  message: string;
  fromCache: boolean;
}

export interface GeographicDataProvider {
  readonly providerName: string;
  readonly attribution: string;
  fetchNearbyContext(
    location: NormalizedLocation,
    options?: GeographicQueryOptions,
  ): Promise<GeographicQueryResult>;
}

export const DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS = 180;
export const MIN_GEOGRAPHIC_QUERY_RADIUS_METERS = 60;
export const MAX_GEOGRAPHIC_QUERY_RADIUS_METERS = 250;
export const OSM_ATTRIBUTION_TEXT = '© OpenStreetMap contributors (ODbL)';

const EARTH_RADIUS_METERS = 6_371_000;
const METERS_PER_DEGREE_LAT = 111_320;

export function clampQueryRadiusMeters(radiusMeters?: number): number {
  if (typeof radiusMeters !== 'number' || !Number.isFinite(radiusMeters)) {
    return DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS;
  }
  return Math.round(
    Math.max(
      MIN_GEOGRAPHIC_QUERY_RADIUS_METERS,
      Math.min(MAX_GEOGRAPHIC_QUERY_RADIUS_METERS, radiusMeters),
    ),
  );
}

/**
 * Rounds coordinates to 4 decimal places (~11 m grid) to minimize precision
 * exposed to third-party geographic data providers and enable session cache hits.
 */
export function roundCoordinateForPrivacy(value: number): number {
  return Number(value.toFixed(4));
}

export function isValidGeoCoordinates(coords: GeoCoordinates): boolean {
  return (
    Number.isFinite(coords.latitude) &&
    coords.latitude >= -90 &&
    coords.latitude <= 90 &&
    Number.isFinite(coords.longitude) &&
    coords.longitude >= -180 &&
    coords.longitude <= 180
  );
}

/**
 * Computes approximate Haversine distance in meters between two WGS84 points.
 */
export function calculateHaversineDistanceMeters(a: GeoCoordinates, b: GeoCoordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Number((EARTH_RADIUS_METERS * c).toFixed(1));
}

/**
 * Projects a relative meter offset (+eastMeters = East, +northMeters = North)
 * from a reference coordinate into approximate WGS84 coordinates for visual map overlays.
 */
export function offsetMetersToCoordinates(
  origin: GeoCoordinates,
  eastMeters: number,
  northMeters: number,
): GeoCoordinates {
  const latOffset = northMeters / METERS_PER_DEGREE_LAT;
  const cosLat = Math.max(0.01, Math.cos((origin.latitude * Math.PI) / 180));
  const lonOffset = eastMeters / (METERS_PER_DEGREE_LAT * cosLat);

  return {
    latitude: Number(Math.max(-85, Math.min(85, origin.latitude + latOffset)).toFixed(6)),
    longitude: Number(Math.max(-180, Math.min(180, origin.longitude + lonOffset)).toFixed(6)),
  };
}

/**
 * Builds a closed [longitude, latitude] polygon ring approximating a circle in meters.
 * Used for device uncertainty circles (coords.accuracy) and fictional signal interference zones.
 */
export function createCirclePolygonCoordinates(
  center: GeoCoordinates,
  radiusMeters: number,
  segments = 36,
): Array<[number, number]> {
  const safeRadius = Math.max(1, radiusMeters);
  const safeSegments = Math.max(12, Math.round(segments));
  const ring: Array<[number, number]> = [];

  for (let i = 0; i <= safeSegments; i += 1) {
    const angle = (i / safeSegments) * Math.PI * 2;
    const east = Math.sin(angle) * safeRadius;
    const north = Math.cos(angle) * safeRadius;
    const point = offsetMetersToCoordinates(center, east, north);
    ring.push([point.longitude, point.latitude]);
  }

  return ring;
}

export function getGeographicCategoryLabel(category: GeographicCategory): string {
  switch (category) {
    case 'road':
      return 'Via';
    case 'building':
      return 'Edifício';
    case 'park':
      return 'Área verde';
    case 'poi':
      return 'Ponto mapeado';
  }
}
