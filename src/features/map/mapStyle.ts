import type { ExpressionSpecification, Map as MapLibreMap } from 'maplibre-gl';

export const MAP_SOURCE_IDS = {
  playerUncertainty: 'gd-player-uncertainty',
  playerCenter: 'gd-player-center',
  osmFeatures: 'gd-osm-features',
  signalZones: 'gd-signal-zones',
  signalVectors: 'gd-signal-vectors',
  signalCores: 'gd-signal-cores',
} as const;

export const MAP_LAYER_IDS = {
  buildings3d: 'gd-buildings-3d',
  playerUncertaintyFill: 'gd-player-uncertainty-fill',
  playerUncertaintyStroke: 'gd-player-uncertainty-stroke',
  playerCenterHalo: 'gd-player-center-halo',
  playerCenterCore: 'gd-player-center-core',
  osmFeaturesCircle: 'gd-osm-features-circle',
  signalVectorsLine: 'gd-signal-vectors-line',
  signalZonesFill: 'gd-signal-zones-fill',
  signalZonesStroke: 'gd-signal-zones-stroke',
  signalCoresDot: 'gd-signal-cores-dot',
} as const;

export interface MapInstrumentPalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  foreground: string;
  mutedForeground: string;
  signal: string;
  signalAccent: string;
  signalHigh: string;
  destructive: string;
  buildingLow: string;
  buildingMid: string;
  buildingTall: string;
  roadMinor: string;
  roadMajor: string;
  parkFill: string;
  waterFill: string;
}

const FALLBACK_PALETTE: MapInstrumentPalette = {
  background: '#080b09',
  surface: '#101612',
  surfaceElevated: '#151d17',
  border: '#243329',
  foreground: '#f1f5f2',
  mutedForeground: '#89958c',
  signal: '#39d879',
  signalAccent: '#8bffac',
  signalHigh: '#e5a93b',
  destructive: '#f05252',
  buildingLow: '#141d17',
  buildingMid: '#1b2820',
  buildingTall: '#24362b',
  roadMinor: '#1d2a22',
  roadMajor: '#2d4135',
  parkFill: '#0e1d14',
  waterFill: '#0a1417',
};

function readCssToken(styles: CSSStyleDeclaration, token: string, fallback: string): string {
  const value = styles.getPropertyValue(token).trim();
  return value.length > 0 ? value : fallback;
}

/**
 * Resolves concrete color strings from the Dark Scientific Instrument CSS tokens
 * for WebGL/MapLibre style expressions (which cannot evaluate CSS var() at shader time).
 */
export function resolveMapInstrumentPalette(): MapInstrumentPalette {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return FALLBACK_PALETTE;
  }

  const styles = window.getComputedStyle(document.documentElement);
  return {
    background: readCssToken(styles, '--background', FALLBACK_PALETTE.background),
    surface: readCssToken(styles, '--surface', FALLBACK_PALETTE.surface),
    surfaceElevated: readCssToken(styles, '--surface-elevated', FALLBACK_PALETTE.surfaceElevated),
    border: readCssToken(styles, '--border', FALLBACK_PALETTE.border),
    foreground: readCssToken(styles, '--foreground', FALLBACK_PALETTE.foreground),
    mutedForeground: readCssToken(styles, '--muted-foreground', FALLBACK_PALETTE.mutedForeground),
    signal: readCssToken(styles, '--signal', FALLBACK_PALETTE.signal),
    signalAccent: readCssToken(styles, '--signal-accent', FALLBACK_PALETTE.signalAccent),
    signalHigh: readCssToken(styles, '--signal-high', FALLBACK_PALETTE.signalHigh),
    destructive: readCssToken(styles, '--destructive', FALLBACK_PALETTE.destructive),
    buildingLow: readCssToken(styles, '--map-building-low', FALLBACK_PALETTE.buildingLow),
    buildingMid: readCssToken(styles, '--map-building-mid', FALLBACK_PALETTE.buildingMid),
    buildingTall: readCssToken(styles, '--map-building-tall', FALLBACK_PALETTE.buildingTall),
    roadMinor: readCssToken(styles, '--map-road-minor', FALLBACK_PALETTE.roadMinor),
    roadMajor: readCssToken(styles, '--map-road-major', FALLBACK_PALETTE.roadMajor),
    parkFill: readCssToken(styles, '--map-park-fill', FALLBACK_PALETTE.parkFill),
    waterFill: readCssToken(styles, '--map-water-fill', FALLBACK_PALETTE.waterFill),
  };
}

function safeSetPaint(
  map: MapLibreMap,
  layerId: string,
  property: Parameters<MapLibreMap['setPaintProperty']>[1],
  value: string,
): void {
  if (!map.getLayer(layerId)) {
    return;
  }
  try {
    map.setPaintProperty(layerId, property, value);
  } catch {
    // Ignore optional style layer adjustments when using a custom/non-OpenFreeMap style.
  }
}

function findFirstSymbolLayerId(map: MapLibreMap): string | undefined {
  const layers = map.getStyle()?.layers ?? [];
  const symbolLayer = layers.find((layer) => layer.type === 'symbol');
  return symbolLayer?.id;
}

function findBuildingVectorSource(map: MapLibreMap): string | null {
  const style = map.getStyle();
  if (!style) {
    return null;
  }

  const buildingLayer = style.layers?.find(
    (layer) => 'source-layer' in layer && layer['source-layer'] === 'building',
  );
  if (buildingLayer && 'source' in buildingLayer && typeof buildingLayer.source === 'string') {
    return buildingLayer.source;
  }

  if (style.sources && 'openmaptiles' in style.sources) {
    return 'openmaptiles';
  }

  return null;
}

export function isValidLoadedMapStyle(map: MapLibreMap): boolean {
  try {
    const style = map.getStyle();
    return Boolean(
      style &&
      typeof style === 'object' &&
      Array.isArray(style.layers) &&
      style.layers.length > 0 &&
      style.sources &&
      typeof style.sources === 'object',
    );
  } catch {
    return false;
  }
}

/**
 * Enhances an OpenFreeMap / OpenMapTiles dark style with Dark Scientific Instrument
 * contrast, 3D building extrusions (when vector building data exists), and isolated
 * GeoJSON overlay layers for player reference, real OSM context, and fictional signals.
 */
export function applyDarkInstrumentMapLayers(
  map: MapLibreMap,
  palette: MapInstrumentPalette,
): boolean {
  const firstSymbolId = findFirstSymbolLayerId(map);

  // Subtle Dark Scientific Instrument cartographic tuning for street & block clarity.
  safeSetPaint(map, 'background', 'background-color', palette.background);
  safeSetPaint(map, 'water', 'fill-color', palette.waterFill);
  safeSetPaint(map, 'park', 'fill-color', palette.parkFill);
  safeSetPaint(map, 'landcover_grass', 'fill-color', palette.parkFill);
  safeSetPaint(map, 'landcover_wood', 'fill-color', palette.parkFill);
  safeSetPaint(map, 'building', 'fill-color', palette.surface);
  safeSetPaint(map, 'building', 'fill-outline-color', palette.border);
  safeSetPaint(map, 'highway_minor', 'line-color', palette.roadMinor);
  safeSetPaint(map, 'highway_major_inner', 'line-color', palette.roadMajor);
  safeSetPaint(map, 'highway_major_subtle', 'line-color', palette.roadMinor);
  safeSetPaint(map, 'highway_motorway_inner', 'line-color', palette.roadMajor);

  // Add 3D building extrusion layer when the vector source supports OpenMapTiles building heights.
  let has3dBuildings = false;
  const buildingSource = findBuildingVectorSource(map);
  if (buildingSource && !map.getLayer(MAP_LAYER_IDS.buildings3d)) {
    const heightExpr: ExpressionSpecification = [
      'interpolate',
      ['linear'],
      ['zoom'],
      14.5,
      0,
      15.2,
      ['coalesce', ['get', 'render_height'], 9],
    ];
    const baseExpr: ExpressionSpecification = [
      'interpolate',
      ['linear'],
      ['zoom'],
      14.5,
      0,
      15.2,
      ['coalesce', ['get', 'render_min_height'], 0],
    ];
    const colorExpr: ExpressionSpecification = [
      'interpolate',
      ['linear'],
      ['coalesce', ['get', 'render_height'], 9],
      0,
      palette.buildingLow,
      18,
      palette.buildingMid,
      48,
      palette.buildingTall,
    ];

    try {
      map.addLayer(
        {
          id: MAP_LAYER_IDS.buildings3d,
          source: buildingSource,
          'source-layer': 'building',
          type: 'fill-extrusion',
          minzoom: 14.5,
          filter: ['!=', ['get', 'hide_3d'], true],
          paint: {
            'fill-extrusion-color': colorExpr,
            'fill-extrusion-height': heightExpr,
            'fill-extrusion-base': baseExpr,
            'fill-extrusion-opacity': 0.88,
            'fill-extrusion-vertical-gradient': true,
          },
        },
        firstSymbolId,
      );
      has3dBuildings = true;
    } catch {
      // Incomplete styles without matching building vector attributes degrade gracefully to 2D.
      has3dBuildings = false;
    }
  }

  const emptyCollection = { type: 'FeatureCollection' as const, features: [] };

  // Register GeoJSON sources for separated layers.
  const sourceIds = Object.values(MAP_SOURCE_IDS);
  for (const sourceId of sourceIds) {
    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: emptyCollection,
      });
    }
  }

  // 1. Real OSM context highlights (neutral architectural slate markers — never green/red paranormal).
  if (!map.getLayer(MAP_LAYER_IDS.osmFeaturesCircle)) {
    map.addLayer(
      {
        id: MAP_LAYER_IDS.osmFeaturesCircle,
        type: 'circle',
        source: MAP_SOURCE_IDS.osmFeatures,
        paint: {
          'circle-radius': ['match', ['get', 'category'], 'park', 5, 4],
          'circle-color': palette.surfaceElevated,
          'circle-stroke-color': palette.mutedForeground,
          'circle-stroke-width': 1.5,
          'circle-opacity': 0.9,
        },
      },
      firstSymbolId,
    );
  }

  // 2. Player reference uncertainty ring & center marker.
  if (!map.getLayer(MAP_LAYER_IDS.playerUncertaintyFill)) {
    map.addLayer(
      {
        id: MAP_LAYER_IDS.playerUncertaintyFill,
        type: 'fill',
        source: MAP_SOURCE_IDS.playerUncertainty,
        paint: {
          'fill-color': palette.foreground,
          'fill-opacity': 0.06,
        },
      },
      firstSymbolId,
    );
  }

  if (!map.getLayer(MAP_LAYER_IDS.playerUncertaintyStroke)) {
    map.addLayer(
      {
        id: MAP_LAYER_IDS.playerUncertaintyStroke,
        type: 'line',
        source: MAP_SOURCE_IDS.playerUncertainty,
        paint: {
          'line-color': palette.foreground,
          'line-width': 1.25,
          'line-opacity': 0.42,
          'line-dasharray': [3, 2],
        },
      },
      firstSymbolId,
    );
  }

  // 3. Fictional simulated paranormal signal overlays (approximate interference zones + sector lines).
  const signalColorExpr: ExpressionSpecification = [
    'match',
    ['get', 'level'],
    'critical',
    palette.destructive,
    'high',
    palette.signalHigh,
    palette.signal,
  ];

  if (!map.getLayer(MAP_LAYER_IDS.signalVectorsLine)) {
    map.addLayer({
      id: MAP_LAYER_IDS.signalVectorsLine,
      type: 'line',
      source: MAP_SOURCE_IDS.signalVectors,
      paint: {
        'line-color': signalColorExpr,
        'line-width': 1.25,
        'line-opacity': 0.45,
        'line-dasharray': [2.5, 3],
      },
    });
  }

  if (!map.getLayer(MAP_LAYER_IDS.signalZonesFill)) {
    map.addLayer({
      id: MAP_LAYER_IDS.signalZonesFill,
      type: 'fill',
      source: MAP_SOURCE_IDS.signalZones,
      paint: {
        'fill-color': signalColorExpr,
        'fill-opacity': ['case', ['==', ['get', 'unstable'], true], 0.14, 0.22],
      },
    });
  }

  if (!map.getLayer(MAP_LAYER_IDS.signalZonesStroke)) {
    map.addLayer({
      id: MAP_LAYER_IDS.signalZonesStroke,
      type: 'line',
      source: MAP_SOURCE_IDS.signalZones,
      paint: {
        'line-color': signalColorExpr,
        'line-width': 1.6,
        'line-opacity': 0.85,
      },
    });
  }

  if (!map.getLayer(MAP_LAYER_IDS.signalCoresDot)) {
    map.addLayer({
      id: MAP_LAYER_IDS.signalCoresDot,
      type: 'circle',
      source: MAP_SOURCE_IDS.signalCores,
      paint: {
        'circle-radius': ['match', ['get', 'level'], 'critical', 6.5, 5],
        'circle-color': signalColorExpr,
        'circle-stroke-color': palette.background,
        'circle-stroke-width': 2,
        'circle-opacity': 0.95,
      },
    });
  }

  // Player reference center sits on top for unmistakable spatial orientation.
  if (!map.getLayer(MAP_LAYER_IDS.playerCenterHalo)) {
    map.addLayer({
      id: MAP_LAYER_IDS.playerCenterHalo,
      type: 'circle',
      source: MAP_SOURCE_IDS.playerCenter,
      paint: {
        'circle-radius': 11,
        'circle-color': [
          'case',
          ['==', ['get', 'isDemonstrative'], true],
          palette.signalHigh,
          palette.foreground,
        ],
        'circle-opacity': 0.18,
      },
    });
  }

  if (!map.getLayer(MAP_LAYER_IDS.playerCenterCore)) {
    map.addLayer({
      id: MAP_LAYER_IDS.playerCenterCore,
      type: 'circle',
      source: MAP_SOURCE_IDS.playerCenter,
      paint: {
        'circle-radius': 5,
        'circle-color': [
          'case',
          ['==', ['get', 'isDemonstrative'], true],
          palette.signalHigh,
          palette.foreground,
        ],
        'circle-stroke-color': palette.background,
        'circle-stroke-width': 2,
      },
    });
  }

  return has3dBuildings;
}
