import { describe, expect, it } from 'vitest';
import type { RadarSignal } from '../../src/features/entities/domain/entity';
import type { GeographicFeature } from '../../src/features/geography/geography';
import {
  buildGeographicFeaturesGeoJson,
  buildPlayerReferenceGeoJson,
  buildSimulatedSignalsGeoJson,
} from '../../src/features/map/mapConfig';

const ORIGIN = {
  latitude: -23.55052,
  longitude: -46.633308,
};

describe('map — GeoJSON overlay builders & spatial honesty', () => {
  it('renders an uncertainty circle matching coords.accuracy for real device locations', () => {
    const data = buildPlayerReferenceGeoJson(ORIGIN, 35, false);

    expect(data.uncertainty.features).toHaveLength(1);
    expect(data.uncertainty.features[0].properties?.accuracyMeters).toBe(35);
    expect(data.uncertainty.features[0].geometry.coordinates[0].length).toBeGreaterThanOrEqual(13);

    expect(data.center.features).toHaveLength(1);
    expect(data.center.features[0].properties?.isDemonstrative).toBe(false);
    expect(data.center.features[0].geometry.coordinates).toEqual([
      ORIGIN.longitude,
      ORIGIN.latitude,
    ]);
  });

  it('omits GPS accuracy ring and flags demonstrative center explicitly in demonstrative preview mode', () => {
    const data = buildPlayerReferenceGeoJson(ORIGIN, 25, true);

    expect(data.uncertainty.features).toHaveLength(0);
    expect(data.center.features).toHaveLength(1);
    expect(data.center.features[0].properties?.isDemonstrative).toBe(true);
    expect(data.center.features[0].properties?.accuracyMeters).toBe(0);
  });

  it('projects only visible fictional signals into approximate interference zones separate from real OSM POIs', () => {
    const signals: RadarSignal[] = [
      {
        id: 'sig-1',
        x: 20,
        y: 30,
        normalizedX: 0.2,
        normalizedY: 0.3,
        distanceMeters: 36.1,
        bearingDegrees: 34,
        cardinalDirection: 'NE',
        intensity: 0.64,
        level: 'moderate',
        visible: true,
        unstable: false,
        isWithinCriticalDistance: false,
      },
      {
        id: 'sig-2',
        x: -10,
        y: 5,
        normalizedX: -0.1,
        normalizedY: 0.05,
        distanceMeters: 11.2,
        bearingDegrees: 297,
        cardinalDirection: 'O',
        intensity: 0,
        level: 'none',
        visible: false,
        unstable: true,
        isWithinCriticalDistance: false,
      },
    ];

    const overlays = buildSimulatedSignalsGeoJson(ORIGIN, signals);

    expect(overlays.zones.features).toHaveLength(1);
    expect(overlays.vectors.features).toHaveLength(1);
    expect(overlays.cores.features).toHaveLength(1);
    expect(overlays.cores.features[0].properties?.id).toBe('sig-1');
    expect(overlays.cores.features[0].geometry.coordinates[0]).toBeGreaterThan(ORIGIN.longitude);
    expect(overlays.cores.features[0].geometry.coordinates[1]).toBeGreaterThan(ORIGIN.latitude);
  });

  it('exports only named real OSM parks and POIs to the neutral cartographic highlight layer', () => {
    const osmFeatures: GeographicFeature[] = [
      {
        id: 'way/1',
        osmId: '1',
        osmType: 'way',
        category: 'road',
        subcategory: 'residential',
        name: 'Rua Direita',
        center: ORIGIN,
        distanceMeters: 15,
        heightMeters: null,
      },
      {
        id: 'way/2',
        osmId: '2',
        osmType: 'way',
        category: 'park',
        subcategory: 'park',
        name: 'Praça da Sé',
        center: { latitude: -23.5503, longitude: -46.6334 },
        distanceMeters: 28,
        heightMeters: null,
      },
      {
        id: 'node/3',
        osmId: '3',
        osmType: 'node',
        category: 'poi',
        subcategory: 'monument',
        name: 'Marco Zero',
        center: { latitude: -23.5506, longitude: -46.6332 },
        distanceMeters: 12,
        heightMeters: null,
      },
      {
        id: 'node/4',
        osmId: '4',
        osmType: 'node',
        category: 'poi',
        subcategory: 'bench',
        name: null,
        center: ORIGIN,
        distanceMeters: 5,
        heightMeters: null,
      },
    ];

    const geojson = buildGeographicFeaturesGeoJson(osmFeatures);
    expect(geojson.features).toHaveLength(2);
    expect(geojson.features.map((f) => f.properties?.name)).toEqual(['Praça da Sé', 'Marco Zero']);
  });
});
