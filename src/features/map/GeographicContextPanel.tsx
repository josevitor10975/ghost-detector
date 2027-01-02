import { Building2, MapPin, RefreshCw, Trees, Waypoints } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  getGeographicCategoryLabel,
  type GeographicCategory,
  type GeographicContextStatus,
  type GeographicContextSummary,
} from '@/features/geography/geography';
import type { LocationSource } from '@/features/location/location';
import { cn } from '@/lib/utils';

export interface GeographicContextPanelProps {
  isActive: boolean;
  locationSource: LocationSource | null;
  status: GeographicContextStatus;
  summary: GeographicContextSummary;
  message: string | null;
  onRetry?: () => void;
}

function CategoryIcon({ category }: { category: GeographicCategory }) {
  switch (category) {
    case 'road':
      return <Waypoints className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />;
    case 'building':
      return <Building2 className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />;
    case 'park':
      return <Trees className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />;
    case 'poi':
      return <MapPin className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />;
  }
}

export function GeographicContextPanel({
  isActive,
  locationSource,
  status,
  summary,
  message,
  onRetry,
}: GeographicContextPanelProps) {
  if (!isActive) {
    return null;
  }

  return (
    <section
      className="flex flex-col gap-2.5 rounded-sm border border-border bg-surface px-3.5 py-3"
      aria-label="Contexto urbano real do OpenStreetMap"
      data-testid="geographic-context-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 className="m-0 text-xs font-medium text-secondary-foreground">
            Contexto urbano real
          </h3>
          <span className="text-[11px] text-muted-foreground">
            Dados factuais do OpenStreetMap (sem associação paranormal)
          </span>
        </div>

        <Badge
          variant="outline"
          className={cn(
            'h-5 shrink-0 rounded-sm border-border bg-surface-elevated px-2 font-mono text-[10px]',
            status === 'ready' && 'text-secondary-foreground',
            status === 'partial' && 'text-signal-high',
            (status === 'error' || status === 'empty' || status === 'loading') &&
              'text-muted-foreground',
          )}
          data-testid="geography-panel-status"
        >
          {locationSource === 'simulated'
            ? 'Simulado'
            : status === 'loading'
              ? 'Consultando'
              : status === 'ready'
                ? 'OSM'
                : status === 'partial'
                  ? 'OSM parcial'
                  : status === 'empty'
                    ? 'Sem dados'
                    : status === 'error'
                      ? 'Indisponível'
                      : 'Inativo'}
        </Badge>
      </div>

      {locationSource === 'simulated' ? (
        <p className="m-0 text-xs leading-relaxed text-muted-foreground">
          Sem posição real do dispositivo: nenhum elemento urbano real foi consultado ou inventado.
        </p>
      ) : status === 'loading' ? (
        <p className="m-0 font-mono text-xs text-muted-foreground">
          Consultando ruas, edifícios, parques e pontos mapeados em raio de{' '}
          {summary.queryRadiusMeters} m...
        </p>
      ) : status === 'error' ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="m-0 text-xs leading-relaxed text-muted-foreground">
            {message ??
              'Falha ao consultar dados geográficos (Overpass/OSM). O radar continua ativo.'}
          </p>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 rounded-sm border-border bg-surface-elevated px-2.5 text-[11px] text-secondary-foreground hover:border-signal-border hover:text-foreground"
              onClick={onRetry}
              data-testid="geography-retry-btn"
            >
              <RefreshCw className="size-3" aria-hidden="true" />
              Tentar novamente
            </Button>
          )}
        </div>
      ) : status === 'empty' ? (
        <p className="m-0 text-xs leading-relaxed text-muted-foreground">
          {message ?? 'Nenhum elemento mapeado encontrado neste raio no OpenStreetMap.'}
        </p>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-4 gap-1.5 font-mono text-[11px] tabular-nums">
            <div className="flex flex-col rounded-sm border border-border/70 bg-surface-elevated px-2 py-1.5">
              <span className="text-[10px] text-muted-foreground">Vias</span>
              <strong className="font-medium text-foreground">{summary.counts.roads}</strong>
            </div>
            <div className="flex flex-col rounded-sm border border-border/70 bg-surface-elevated px-2 py-1.5">
              <span className="text-[10px] text-muted-foreground">Edifícios</span>
              <strong className="font-medium text-foreground">{summary.counts.buildings}</strong>
            </div>
            <div className="flex flex-col rounded-sm border border-border/70 bg-surface-elevated px-2 py-1.5">
              <span className="text-[10px] text-muted-foreground">Parques</span>
              <strong className="font-medium text-foreground">{summary.counts.parks}</strong>
            </div>
            <div className="flex flex-col rounded-sm border border-border/70 bg-surface-elevated px-2 py-1.5">
              <span className="text-[10px] text-muted-foreground">POIs</span>
              <strong className="font-medium text-foreground">{summary.counts.pois}</strong>
            </div>
          </div>

          {summary.highlightedFeatures.length > 0 && (
            <ul
              className="m-0 flex list-none flex-col gap-1.5 p-0"
              aria-label="Elementos mapeados próximos"
            >
              {summary.highlightedFeatures.slice(0, 4).map((feature) => (
                <li
                  key={feature.id}
                  className="flex items-center justify-between gap-2 text-xs text-secondary-foreground"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <CategoryIcon category={feature.category} />
                    <span className="truncate">{feature.name}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {getGeographicCategoryLabel(feature.category)}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    ~{Math.round(feature.distanceMeters)} m
                  </span>
                </li>
              ))}
            </ul>
          )}

          {summary.hasPartialData && summary.partialNotice && (
            <p className="m-0 text-[11px] text-signal-high">{summary.partialNotice}</p>
          )}

          <p className="m-0 text-[10px] text-muted-foreground">
            Fonte: {summary.attribution}. A presença no mapa não garante acesso público ou
            segurança.
          </p>
        </div>
      )}
    </section>
  );
}
