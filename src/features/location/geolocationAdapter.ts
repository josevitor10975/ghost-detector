import {
  DEFAULT_LOCATION_VALIDATION_CONFIG,
  createSimulatedFallbackResult,
  validateDeviceLocation,
  type LocationAcquisitionResult,
  type LocationErrorCode,
  type LocationValidationConfig,
} from './location';

export interface LocationProvider {
  acquireLocation: () => Promise<LocationAcquisitionResult>;
}

export interface GeolocationLike {
  getCurrentPosition: (
    successCallback: PositionCallback,
    errorCallback?: PositionErrorCallback | null,
    options?: PositionOptions,
  ) => void;
}

export interface BrowserGeolocationOptions {
  geolocation?: GeolocationLike | null;
  isSecureContext?: boolean;
  now?: () => number;
  timeoutMs?: number;
  maximumAgeMs?: number;
  enableHighAccuracy?: boolean;
  validation?: LocationValidationConfig;
}

const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_MAXIMUM_AGE_MS = 30_000;

const PERMISSION_DENIED_CODE = 1;
const POSITION_UNAVAILABLE_CODE = 2;
const TIMEOUT_CODE = 3;

function mapGeolocationErrorCode(errorCode: number): LocationErrorCode {
  switch (errorCode) {
    case PERMISSION_DENIED_CODE:
      return 'permission_denied';
    case POSITION_UNAVAILABLE_CODE:
      return 'position_unavailable';
    case TIMEOUT_CODE:
      return 'timeout';
    default:
      return 'position_unavailable';
  }
}

function resolveSecureContext(explicit?: boolean): boolean {
  if (typeof explicit === 'boolean') {
    return explicit;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  return window.isSecureContext !== false;
}

function resolveGeolocationApi(explicit?: GeolocationLike | null): GeolocationLike | null {
  if (explicit !== undefined) {
    return explicit;
  }
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return null;
  }
  return navigator.geolocation;
}

export function createBrowserGeolocationProvider(
  options: BrowserGeolocationOptions = {},
): LocationProvider {
  const {
    now = Date.now,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maximumAgeMs = DEFAULT_MAXIMUM_AGE_MS,
    enableHighAccuracy = false,
    validation = DEFAULT_LOCATION_VALIDATION_CONFIG,
  } = options;

  const acquireLocation = (): Promise<LocationAcquisitionResult> => {
    if (!resolveSecureContext(options.isSecureContext)) {
      return Promise.resolve(createSimulatedFallbackResult('insecure_context', now()));
    }

    const geolocation = resolveGeolocationApi(options.geolocation);
    if (!geolocation || typeof geolocation.getCurrentPosition !== 'function') {
      return Promise.resolve(createSimulatedFallbackResult('api_unavailable', now()));
    }

    return new Promise<LocationAcquisitionResult>((resolve) => {
      let settled = false;
      const safetyTimeoutMs = Math.max(1000, timeoutMs) + 1500;
      const safetyTimer = globalThis.setTimeout(() => {
        finish(createSimulatedFallbackResult('timeout', now()));
      }, safetyTimeoutMs);

      const finish = (result: LocationAcquisitionResult) => {
        if (settled) {
          return;
        }
        settled = true;
        globalThis.clearTimeout(safetyTimer);
        resolve(result);
      };

      try {
        geolocation.getCurrentPosition(
          (position) => {
            const coords = position?.coords;
            const sample = {
              latitude: coords?.latitude ?? Number.NaN,
              longitude: coords?.longitude ?? Number.NaN,
              accuracyMeters: coords?.accuracy ?? Number.NaN,
              timestamp: position?.timestamp ?? now(),
            };

            const validated = validateDeviceLocation(sample, validation);
            if (!validated.ok) {
              finish(createSimulatedFallbackResult(validated.code, now(), validated.message));
              return;
            }

            finish({
              location: validated.location,
              fallbackReason: null,
              message: `Localização aproximada obtida (±${Math.round(validated.location.accuracyMeters)} m).`,
            });
          },
          (error) => {
            const mappedCode = mapGeolocationErrorCode(error?.code ?? POSITION_UNAVAILABLE_CODE);
            finish(createSimulatedFallbackResult(mappedCode, now()));
          },
          {
            enableHighAccuracy,
            timeout: timeoutMs,
            maximumAge: maximumAgeMs,
          },
        );
      } catch {
        finish(createSimulatedFallbackResult('position_unavailable', now()));
      }
    });
  };

  return {
    acquireLocation,
  };
}
