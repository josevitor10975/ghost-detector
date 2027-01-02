export type LocationSource = 'device' | 'simulated';

export type LocationErrorCode =
  | 'permission_denied'
  | 'position_unavailable'
  | 'timeout'
  | 'api_unavailable'
  | 'insecure_context'
  | 'invalid_coordinates'
  | 'insufficient_accuracy';

export interface NormalizedLocation {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  timestamp: number;
  source: LocationSource;
}

export interface RawLocationSample {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  timestamp: number;
}

export interface LocationValidationConfig {
  /** Maximum acceptable estimated accuracy radius in meters for device positions. */
  maxAccuracyMeters: number;
}

export interface LocationAcquisitionResult {
  location: NormalizedLocation;
  fallbackReason: LocationErrorCode | null;
  message: string;
}

export type LocationValidationResult =
  | {
      ok: true;
      location: NormalizedLocation;
    }
  | {
      ok: false;
      code: 'invalid_coordinates' | 'insufficient_accuracy';
      message: string;
    };

export const DEFAULT_LOCATION_VALIDATION_CONFIG: Readonly<LocationValidationConfig> = {
  maxAccuracyMeters: 150,
};

const FALLBACK_MESSAGES: Record<LocationErrorCode, string> = {
  permission_denied: 'Permissão de localização negada. Operando com localização simulada.',
  position_unavailable: 'Posição do dispositivo indisponível. Operando com localização simulada.',
  timeout: 'Tempo esgotado ao obter localização. Operando com localização simulada.',
  api_unavailable:
    'Geolocation API indisponível neste navegador. Operando com localização simulada.',
  insecure_context:
    'Contexto inseguro (HTTPS necessário para GPS). Operando com localização simulada.',
  invalid_coordinates: 'Coordenadas recebidas são inválidas. Operando com localização simulada.',
  insufficient_accuracy: 'Precisão de localização insuficiente. Operando com localização simulada.',
};

export function getLocationFallbackMessage(code: LocationErrorCode): string {
  return FALLBACK_MESSAGES[code];
}

export function createSimulatedLocation(now: number = Date.now()): NormalizedLocation {
  const safeTimestamp = Number.isFinite(now) && now > 0 ? Math.round(now) : 0;

  return {
    latitude: 0,
    longitude: 0,
    accuracyMeters: 0,
    timestamp: safeTimestamp,
    source: 'simulated',
  };
}

export function createSimulatedFallbackResult(
  code: LocationErrorCode,
  now: number = Date.now(),
  customMessage?: string,
): LocationAcquisitionResult {
  return {
    location: createSimulatedLocation(now),
    fallbackReason: code,
    message: customMessage ?? getLocationFallbackMessage(code),
  };
}

export function validateDeviceLocation(
  sample: RawLocationSample,
  config: LocationValidationConfig = DEFAULT_LOCATION_VALIDATION_CONFIG,
): LocationValidationResult {
  const { latitude, longitude, accuracyMeters, timestamp } = sample;

  const hasValidCoordinates =
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180;

  const hasValidAccuracy = Number.isFinite(accuracyMeters) && accuracyMeters >= 0;
  const hasValidTimestamp = Number.isFinite(timestamp) && timestamp > 0;

  if (!hasValidCoordinates || !hasValidAccuracy || !hasValidTimestamp) {
    return {
      ok: false,
      code: 'invalid_coordinates',
      message: getLocationFallbackMessage('invalid_coordinates'),
    };
  }

  if (accuracyMeters > config.maxAccuracyMeters) {
    return {
      ok: false,
      code: 'insufficient_accuracy',
      message: `Precisão insuficiente (±${Math.round(accuracyMeters)} m; limite de ${config.maxAccuracyMeters} m). Operando com localização simulada.`,
    };
  }

  return {
    ok: true,
    location: {
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
      accuracyMeters: Number(accuracyMeters.toFixed(1)),
      timestamp: Math.round(timestamp),
      source: 'device',
    },
  };
}

/**
 * Defense-in-depth check ensuring downstream consumers (Overpass, Map) never treat
 * simulated, malformed, or low-accuracy (> maxAccuracyMeters) locations as reliable GPS fixes.
 */
export function isReliableDeviceLocation(
  location: NormalizedLocation | null | undefined,
  config: LocationValidationConfig = DEFAULT_LOCATION_VALIDATION_CONFIG,
): location is NormalizedLocation {
  if (!location || location.source !== 'device') {
    return false;
  }

  return validateDeviceLocation(
    {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracyMeters: location.accuracyMeters,
      timestamp: location.timestamp,
    },
    config,
  ).ok;
}
