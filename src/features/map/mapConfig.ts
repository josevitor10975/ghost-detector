import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import type { RadarSignal } from '../entities/domain/entity';
import {
  createCirclePolygonCoordinates,
  offsetMetersToCoordinates,
  type GeoCoordinates,
  type GeographicFeature,
} from '../geography/geography';

export const DEFAULT_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';
export const DEFAULT_MAP_PROVIDER_NAME = 'OpenFreeMap (OpenMapTiles / OpenStreetMap)';
export const DEFAULT_MAP_ATTRIBUTION =
  'OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors (ODbL)';

export const DEFAULT_MAP_CAMERA = {
  zoom: 17.1,
  pitch3d: 54,
  pitch2d: 0,
  bearing: -18,
  minZoom: 13.5,
  maxZoom: 19,
} as const;

/**
 * Explicit demonstrative urban block (Praça da Sé, São Paulo) used ONLY when the player
 * opts in during simulated mode to inspect the 3D cartographic rendering.
 * Never treated or labeled as the player's real device location.
 */
export const DEMONSTRATIVE_URBAN_AREA = {
  label: 'Área demonstrativa (Centro Histórico, São Paulo)',
  coordinates: {
    latitude: -23.55052,
    longitude: -46.633308,
  } satisfies GeoCoordinates,
} as const;

export function resolveDefaultMapStyleUrl(): string {
  const configured =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.VITE_MAP_STYLE_URL === 'string' &&
    import.meta.env.VITE_MAP_STYLE_URL.trim().length > 0
      ? import.meta.env.VITE_MAP_STYLE_URL.trim()
      : null;

  return configured ?? DEFAULT_MAP_STYLE_URL;
}

export interface PlayerReferenceOverlayData {
  uncertainty: FeatureCollection<Polygon>;
  center: FeatureCollection<Point>;
}

/**
 * Builds GeoJSON layers for the player's reference location.
 * - For real device locations: renders an honest uncertainty circle using coords.accuracy
 *   so visual precision never exceeds reported GPS accuracy.
 * - For demonstrative preview mode: omits GPS accuracy ring and flags the reticle as demonstrative.
 */
export function buildPlayerReferenceGeoJson(
  origin: GeoCoordinates | null,
  accuracyMeters: number,
  isDemonstrative: boolean,
): PlayerReferenceOverlayData {
  if (!origin) {
    return {
      uncertainty: { type: 'FeatureCollection', features: [] },
      center: { type: 'FeatureCollection', features: [] },
    };
  }

  const uncertaintyFeatures: Array<Feature<Polygon>> = [];
  if (!isDemonstrative && Number.isFinite(accuracyMeters) && accuracyMeters > 0) {
    const visualRadius = Math.max(4, accuracyMeters);
    uncertaintyFeatures.push({
      type: 'Feature',
      properties: {
        accuracyMeters,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [createCirclePolygonCoordinates(origin, visualRadius, 48)],
      },
    });
  }

  const centerFeatures: Array<Feature<Point>> = [
    {
      type: 'Feature',
      properties: {
        isDemonstrative,
        accuracyMeters: isDemonstrative ? 0 : accuracyMeters,
      },
      geometry: {
        type: 'Point',
        coordinates: [origin.longitude, origin.latitude],
      },
    },
  ];

  return {
    uncertainty: {
      type: 'FeatureCollection',
      features: uncertaintyFeatures,
    },
    center: {
      type: 'FeatureCollection',
      features: centerFeatures,
    },
  };
}

/**
 * Builds GeoJSON point features for real OpenStreetMap context highlights (parks and POIs).
 * Kept strictly separated from fictional paranormal signal overlays.
 */
export function buildGeographicFeaturesGeoJson(
  features: GeographicFeature[],
): FeatureCollection<Point> {
  const highlighted = features.filter(
    (item) => (item.category === 'poi' || item.category === 'park') && Boolean(item.name),
  );

  return {
    type: 'FeatureCollection',
    features: highlighted.slice(0, 24).map((item) => ({
      type: 'Feature',
      properties: {
        id: item.id,
        category: item.category,
        subcategory: item.subcategory,
        name: item.name ?? '',
        distanceMeters: item.distanceMeters,
      },
      geometry: {
        type: 'Point',
        coordinates: [item.center.longitude, item.center.latitude],
      },
    })),
  };
}

export interface SimulatedSignalsOverlayData {
  zones: FeatureCollection<Polygon>;
  vectors: FeatureCollection<LineString>;
  cores: FeatureCollection<Point>;
}

/**
 * Projects fictional simulated signals into approximate interference zones around the
 * session reference point. Never snaps signals to real OSM buildings, addresses, or POIs.
 */
export function buildSimulatedSignalsGeoJson(
  origin: GeoCoordinates | null,
  signals: RadarSignal[],
): SimulatedSignalsOverlayData {
  if (!origin) {
    return {
      zones: { type: 'FeatureCollection', features: [] },
      vectors: { type: 'FeatureCollection', features: [] },
      cores: { type: 'FeatureCollection', features: [] },
    };
  }

  const visibleSignals = signals.filter((signal) => signal.visible);
  const zones: Array<Feature<Polygon>> = [];
  const vectors: Array<Feature<LineString>> = [];
  const cores: Array<Feature<Point>> = [];

  for (const signal of visibleSignals) {
    const projected = offsetMetersToCoordinates(origin, signal.x, signal.y);
    // Approximate interference area preserves uncertainty instead of claiming exact coordinates.
    const zoneRadiusMeters = signal.level === 'critical' ? 10 : 12 + (1 - signal.intensity) * 7;

    zones.push({
      type: 'Feature',
      properties: {
        id: signal.id,
        level: signal.level,
        unstable: signal.unstable,
        intensity: signal.intensity,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [createCirclePolygonCoordinates(projected, zoneRadiusMeters, 28)],
      },
    });

    vectors.push({
      type: 'Feature',
      properties: {
        id: signal.id,
        level: signal.level,
      },
      geometry: {
        type: 'LineString',
        coordinates: [
          [origin.longitude, origin.latitude],
          [projected.longitude, projected.latitude],
        ],
      },
    });

    cores.push({
      type: 'Feature',
      properties: {
        id: signal.id,
        level: signal.level,
        unstable: signal.unstable,
        label: `~${Math.round(signal.distanceMeters)}m ${signal.cardinalDirection}`,
      },
      geometry: {
        type: 'Point',
        coordinates: [projected.longitude, projected.latitude],
      },
    });
  }

  return {
    zones: { type: 'FeatureCollection', features: zones },
    vectors: { type: 'FeatureCollection', features: vectors },
    cores: { type: 'FeatureCollection', features: cores },
  };
}
