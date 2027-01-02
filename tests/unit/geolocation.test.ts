import { describe, expect, it, vi } from 'vitest';
import {
  createBrowserGeolocationProvider,
  type GeolocationLike,
} from '../../src/features/location/geolocationAdapter';
import {
  createSimulatedLocation,
  isReliableDeviceLocation,
  validateDeviceLocation,
} from '../../src/features/location/location';

function makeGeolocationPosition(overrides: {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  timestamp?: number;
}): GeolocationPosition {
  return {
    coords: {
      latitude: overrides.latitude ?? -23.55052,
      longitude: overrides.longitude ?? -46.633308,
      accuracy: overrides.accuracy ?? 24.4,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
    },
    timestamp: overrides.timestamp ?? 1_700_000_000_000,
    toJSON: () => ({}),
  };
}

function makeGeolocationError(
  code: number,
  message = 'Geolocation error',
): GeolocationPositionError {
  return {
    code,
    message,
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  };
}

describe('Location validation and simulated fallback', () => {
  it('creates an explicit simulated fallback location without inventing GPS precision', () => {
    const simulated = createSimulatedLocation(123_456);

    expect(simulated).toEqual({
      latitude: 0,
      longitude: 0,
      accuracyMeters: 0,
      timestamp: 123_456,
      source: 'simulated',
    });
  });

  it('validates finite device coordinates within range and acceptable accuracy', () => {
    const result = validateDeviceLocation({
      latitude: -23.55052,
      longitude: -46.633308,
      accuracyMeters: 32.25,
      timestamp: 1_700_000_000_000,
    });

    expect(result).toEqual({
      ok: true,
      location: {
        latitude: -23.55052,
        longitude: -46.633308,
        accuracyMeters: 32.3,
        timestamp: 1_700_000_000_000,
        source: 'device',
      },
    });
  });

  it('rejects out-of-range, NaN, negative accuracy, or invalid timestamp samples', () => {
    const invalidSamples = [
      { latitude: Number.NaN, longitude: -46.6, accuracyMeters: 10, timestamp: 1000 },
      { latitude: 91, longitude: -46.6, accuracyMeters: 10, timestamp: 1000 },
      { latitude: -23.5, longitude: -181, accuracyMeters: 10, timestamp: 1000 },
      { latitude: -23.5, longitude: -46.6, accuracyMeters: -5, timestamp: 1000 },
      { latitude: -23.5, longitude: -46.6, accuracyMeters: 10, timestamp: 0 },
    ];

    for (const sample of invalidSamples) {
      const result = validateDeviceLocation(sample);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.code).toBe('invalid_coordinates');
      }
    }
  });

  it('rejects samples with insufficient accuracy above configured threshold', () => {
    const result = validateDeviceLocation(
      {
        latitude: -23.55,
        longitude: -46.63,
        accuracyMeters: 420,
        timestamp: 1_700_000_000_000,
      },
      { maxAccuracyMeters: 150 },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('insufficient_accuracy');
      expect(result.message).toContain('±420 m');
    }
  });
});

describe('BrowserGeolocationProvider (isolated Geolocation API adapter)', () => {
  it('acquires a normalized device location via one-shot getCurrentPosition on success', async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success(
        makeGeolocationPosition({
          latitude: -23.55052,
          longitude: -46.633308,
          accuracy: 18.6,
          timestamp: 1_700_000_005_000,
        }),
      );
    });
    const geolocation: GeolocationLike = { getCurrentPosition };

    const provider = createBrowserGeolocationProvider({
      geolocation,
      isSecureContext: true,
      now: () => 1_700_000_005_100,
    });

    const result = await provider.acquireLocation();

    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 30_000,
      }),
    );
    expect(result.fallbackReason).toBeNull();
    expect(result.location).toEqual({
      latitude: -23.55052,
      longitude: -46.633308,
      accuracyMeters: 18.6,
      timestamp: 1_700_000_005_000,
      source: 'device',
    });
    expect(result.message).toContain('±19 m');
  });

  it('falls back to simulated location when permission is denied', async () => {
    const geolocation: GeolocationLike = {
      getCurrentPosition: vi.fn((_success, error) => {
        error?.(makeGeolocationError(1, 'User denied Geolocation'));
      }),
    };

    const provider = createBrowserGeolocationProvider({
      geolocation,
      isSecureContext: true,
      now: () => 20_000,
    });

    const result = await provider.acquireLocation();

    expect(result.fallbackReason).toBe('permission_denied');
    expect(result.location.source).toBe('simulated');
    expect(result.location.timestamp).toBe(20_000);
    expect(result.message).toMatch(/Permissão de localização negada/i);
  });

  it('falls back to simulated location when position is unavailable', async () => {
    const geolocation: GeolocationLike = {
      getCurrentPosition: vi.fn((_success, error) => {
        error?.(makeGeolocationError(2, 'Position unavailable'));
      }),
    };

    const provider = createBrowserGeolocationProvider({
      geolocation,
      isSecureContext: true,
      now: () => 21_000,
    });

    const result = await provider.acquireLocation();

    expect(result.fallbackReason).toBe('position_unavailable');
    expect(result.location.source).toBe('simulated');
    expect(result.message).toMatch(/indisponível/i);
  });

  it('falls back to simulated location on geolocation timeout', async () => {
    const geolocation: GeolocationLike = {
      getCurrentPosition: vi.fn((_success, error) => {
        error?.(makeGeolocationError(3, 'Timeout expired'));
      }),
    };

    const provider = createBrowserGeolocationProvider({
      geolocation,
      isSecureContext: true,
      now: () => 22_000,
    });

    const result = await provider.acquireLocation();

    expect(result.fallbackReason).toBe('timeout');
    expect(result.location.source).toBe('simulated');
    expect(result.message).toMatch(/Tempo esgotado/i);
  });

  it('falls back to simulated location when Geolocation API is unavailable', async () => {
    const provider = createBrowserGeolocationProvider({
      geolocation: null,
      isSecureContext: true,
      now: () => 23_000,
    });

    const result = await provider.acquireLocation();

    expect(result.fallbackReason).toBe('api_unavailable');
    expect(result.location.source).toBe('simulated');
    expect(result.message).toMatch(/Geolocation API indisponível/i);
  });

  it('falls back to simulated location in an insecure context without invoking getCurrentPosition', async () => {
    const getCurrentPosition = vi.fn();
    const provider = createBrowserGeolocationProvider({
      geolocation: { getCurrentPosition },
      isSecureContext: false,
      now: () => 24_000,
    });

    const result = await provider.acquireLocation();

    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(result.fallbackReason).toBe('insecure_context');
    expect(result.location.source).toBe('simulated');
    expect(result.message).toMatch(/Contexto inseguro/i);
  });

  it('falls back to simulated location when device returns invalid coordinates', async () => {
    const geolocation: GeolocationLike = {
      getCurrentPosition: vi.fn((success) => {
        success(makeGeolocationPosition({ latitude: 120, longitude: Number.NaN, accuracy: 12 }));
      }),
    };

    const provider = createBrowserGeolocationProvider({
      geolocation,
      isSecureContext: true,
      now: () => 25_000,
    });

    const result = await provider.acquireLocation();

    expect(result.fallbackReason).toBe('invalid_coordinates');
    expect(result.location.source).toBe('simulated');
  });

  it('falls back to simulated location when device accuracy is insufficient', async () => {
    const geolocation: GeolocationLike = {
      getCurrentPosition: vi.fn((success) => {
        success(makeGeolocationPosition({ accuracy: 320 }));
      }),
    };

    const provider = createBrowserGeolocationProvider({
      geolocation,
      isSecureContext: true,
      now: () => 26_000,
      validation: { maxAccuracyMeters: 150 },
    });

    const result = await provider.acquireLocation();

    expect(result.fallbackReason).toBe('insufficient_accuracy');
    expect(result.location.source).toBe('simulated');
    expect(result.message).toContain('±320 m');
  });

  it('handles synchronous throws from getCurrentPosition safely with simulated fallback', async () => {
    const geolocation: GeolocationLike = {
      getCurrentPosition: vi.fn(() => {
        throw new Error('Blocked by Permissions-Policy');
      }),
    };

    const provider = createBrowserGeolocationProvider({
      geolocation,
      isSecureContext: true,
      now: () => 27_000,
    });

    const result = await provider.acquireLocation();

    expect(result.fallbackReason).toBe('position_unavailable');
    expect(result.location.source).toBe('simulated');
  });

  it('strictly enforces the 150 m boundary (accepts 150 m, rejects 150.1 m) and validates reliable device locations', () => {
    const atLimit = validateDeviceLocation({
      latitude: -6.2414,
      longitude: -42.8548,
      accuracyMeters: 150,
      timestamp: 1_700_000_000_000,
    });
    expect(atLimit.ok).toBe(true);
    if (atLimit.ok) {
      expect(isReliableDeviceLocation(atLimit.location)).toBe(true);
    }

    const aboveLimit = validateDeviceLocation({
      latitude: -6.2414,
      longitude: -42.8548,
      accuracyMeters: 150.1,
      timestamp: 1_700_000_000_000,
    });
    expect(aboveLimit.ok).toBe(false);
    if (!aboveLimit.ok) {
      expect(aboveLimit.code).toBe('insufficient_accuracy');
    }

    expect(
      isReliableDeviceLocation({
        latitude: -6.2414,
        longitude: -42.8548,
        accuracyMeters: 220,
        timestamp: 1_700_000_000_000,
        source: 'device',
      }),
    ).toBe(false);
    expect(isReliableDeviceLocation(createSimulatedLocation(1_700_000_000_000))).toBe(false);
  });

  it('never hangs indefinitely if the browser stalls without invoking geolocation callbacks', async () => {
    vi.useFakeTimers();
    const stalledGeolocation: GeolocationLike = {
      getCurrentPosition: vi.fn(),
    };

    const provider = createBrowserGeolocationProvider({
      geolocation: stalledGeolocation,
      isSecureContext: true,
      timeoutMs: 1_000,
      now: () => 28_000,
    });

    const pending = provider.acquireLocation();
    await vi.advanceTimersByTimeAsync(2_600);
    const result = await pending;

    expect(result.fallbackReason).toBe('timeout');
    expect(result.location.source).toBe('simulated');
    vi.useRealTimers();
  });
});
