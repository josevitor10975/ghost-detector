import { useEffect, useRef, useState } from 'react';
import type { InvestigationStatus } from '../entities/domain/entity';
import type { NormalizedLocation } from '../location/location';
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

  const [state, setState] = useState<GeographicContextState>(() => ({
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
  }, [investigationStatus, location, provider, radiusMeters]);

  return state;
}
