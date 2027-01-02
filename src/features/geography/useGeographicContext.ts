import { useCallback, useEffect, useRef, useState } from 'react';
import type { InvestigationStatus } from '../entities/domain/entity';
import {
  DEFAULT_LOCATION_VALIDATION_CONFIG,
  isReliableDeviceLocation,
  type NormalizedLocation,
} from '../location/location';
import { createEmptyGeographicSummary } from './contextEngine';
import {
  DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS,
  type GeographicContextStatus,
  type GeographicContextSummary,
  type GeographicDataProvider,
  type GeographicErrorCode,
  type GeographicFeature,
} from './geography';
import { createOverpassGeographicProvider } from './overpassAdapter';

export interface UseGeographicContextOptions {
  provider?: GeographicDataProvider;
  radiusMeters?: number;
}

export interface GeographicContextState {
  status: GeographicContextStatus;
  features: GeographicFeature[];
  summary: GeographicContextSummary;
  errorCode: GeographicErrorCode | null;
  message: string | null;
  fromCache: boolean;
  retry: () => void;
}

export function useGeographicContext(
  investigationStatus: InvestigationStatus,
  location: NormalizedLocation | null,
  options: UseGeographicContextOptions = {},
): GeographicContextState {
  const { provider: injectedProvider, radiusMeters = DEFAULT_GEOGRAPHIC_QUERY_RADIUS_METERS } =
    options;

  const internalProviderRef = useRef<GeographicDataProvider | null>(null);
  if (!injectedProvider && !internalProviderRef.current) {
    internalProviderRef.current = createOverpassGeographicProvider();
  }
  const provider = injectedProvider ?? internalProviderRef.current!;

  const [retryTick, setRetryTick] = useState<number>(0);

  const [state, setState] = useState<Omit<GeographicContextState, 'retry'>>(() => ({
    status: 'idle',
    features: [],
    summary: createEmptyGeographicSummary({
      queryRadiusMeters: radiusMeters,
      providerName: provider.providerName,
      attribution: provider.attribution,
    }),
    errorCode: null,
    message: null,
    fromCache: false,
  }));

  const retry = useCallback(() => {
    setRetryTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const emptySummary = createEmptyGeographicSummary({
      queryRadiusMeters: radiusMeters,
      providerName: provider.providerName,
      attribution: provider.attribution,
    });

    if (investigationStatus !== 'active' || !location) {
      setState({
        status: 'idle',
        features: [],
        summary: emptySummary,
        errorCode: null,
        message: null,
        fromCache: false,
      });
      return undefined;
    }

    if (location.source !== 'device') {
      setState({
        status: 'idle',
        features: [],
        summary: emptySummary,
        errorCode: null,
        message: 'Modo simulado ativo — sem consulta a dados geográficos reais.',
        fromCache: false,
      });
      return undefined;
    }

    if (!isReliableDeviceLocation(location, DEFAULT_LOCATION_VALIDATION_CONFIG)) {
      setState({
        status: 'idle',
        features: [],
        summary: emptySummary,
        errorCode: null,
        message: `Localização rejeitada por precisão acima de ${DEFAULT_LOCATION_VALIDATION_CONFIG.maxAccuracyMeters} m ou coordenadas inválidas.`,
        fromCache: false,
      });
      return undefined;
    }

    const abortController = new AbortController();
    let cancelled = false;

    setState({
      status: 'loading',
      features: [],
      summary: emptySummary,
      errorCode: null,
      message: 'Consultando ruas, edifícios e pontos mapeados no OpenStreetMap...',
      fromCache: false,
    });

    void provider
      .fetchNearbyContext(location, {
        radiusMeters,
        signal: abortController.signal,
      })
      .then((result) => {
        if (cancelled) {
          return;
        }
        setState({
          status: result.status,
          features: result.features,
          summary: result.summary,
          errorCode: result.errorCode,
          message: result.message,
          fromCache: result.fromCache,
        });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setState({
          status: 'error',
          features: [],
          summary: emptySummary,
          errorCode: 'provider_error',
          message: 'Contexto geográfico indisponível no momento. O radar continua ativo.',
          fromCache: false,
        });
      });

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [investigationStatus, location, provider, radiusMeters, retryTick]);

  // Automatically attempt recovery when network connectivity returns after a provider failure.
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      investigationStatus !== 'active' ||
      state.status !== 'error' ||
      !isReliableDeviceLocation(location, DEFAULT_LOCATION_VALIDATION_CONFIG)
    ) {
      return undefined;
    }

    const handleOnline = () => {
      setRetryTick((prev) => prev + 1);
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [investigationStatus, location, state.status]);

  return {
    ...state,
    retry,
  };
}
