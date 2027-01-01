import { useInvestigation } from '../features/exploration/useInvestigation';
import { RadarDisplay } from '../features/radar/RadarDisplay';
import { SignalMeter } from '../features/radar/SignalMeter';
import '../styles/App.css';

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function App() {
  const { status, snapshot, lastEvent, elapsedSeconds, config, start, stop } = useInvestigation();

  const isActive = status === 'active';
  const strongest = snapshot.strongestSignal;

  const statusLabel = status === 'active' ? 'Ativa' : status === 'ended' ? 'Encerrada' : 'Pronto';

  return (
    <div className="app-shell">
      <header className="instrument-header">
        <div className="instrument-header__identity">
          <h1 className="instrument-title">Ghost Detector</h1>
          <p className="instrument-subtitle">v0.1 · Radar em modo simulado</p>
        </div>
        <span className={`status-tag status-tag--${status}`} data-testid="investigation-status">
          {statusLabel}
        </span>
      </header>

      <main className="instrument-main">
        <RadarDisplay
          status={status}
          signals={snapshot.signals}
          detectionRadiusMeters={config.detectionRadiusMeters}
          criticalDistanceMeters={config.criticalDistanceMeters}
          maxEntities={config.maxEntities}
          hasCriticalSignal={snapshot.hasCriticalSignal}
        />

        <section className="telemetry-panel" aria-label="Leituras do detector">
          <div className="telemetry-grid">
            <div className="telemetry-cell">
              <span className="telemetry-label">Distância</span>
              <strong className="telemetry-value" data-testid="closest-distance">
                {isActive && strongest ? `~${Math.round(strongest.distanceMeters)} m` : '--'}
              </strong>
            </div>

            <div className="telemetry-cell">
              <span className="telemetry-label">Direção</span>
              <strong className="telemetry-value" data-testid="closest-bearing">
                {isActive && strongest
                  ? `${strongest.cardinalDirection} · ${String(strongest.bearingDegrees).padStart(3, '0')}°`
                  : '--'}
              </strong>
            </div>

            <div className="telemetry-cell">
              <span className="telemetry-label">Duração</span>
              <strong className="telemetry-value" data-testid="investigation-elapsed">
                {status === 'idle' ? '00:00' : formatElapsed(elapsedSeconds)}
              </strong>
            </div>
          </div>

          <SignalMeter
            intensity={isActive ? snapshot.overallIntensity : 0}
            level={isActive ? snapshot.overallLevel : 'none'}
          />

          <p className="telemetry-log" role="status" aria-live="polite" data-testid="event-log">
            {lastEvent
              ? lastEvent.message
              : 'Inicie uma investigação para ativar a varredura simulada.'}
          </p>
        </section>

        <div className="controls-bar">
          {isActive ? (
            <button
              id="investigation-toggle-btn"
              type="button"
              className="control-btn control-btn--stop"
              onClick={stop}
            >
              Encerrar investigação
            </button>
          ) : (
            <button
              id="investigation-toggle-btn"
              type="button"
              className="control-btn control-btn--start"
              onClick={start}
            >
              {status === 'ended' ? 'Nova investigação' : 'Iniciar investigação'}
            </button>
          )}
        </div>
      </main>

      <footer className="safety-footer">
        <p>
          <strong>Simulação fictícia:</strong> todos os sinais, distâncias e entidades são simulados
          para entretenimento.
        </p>
        <p>
          <strong>Segurança:</strong> pare em um local seguro para olhar a tela. Nunca atravesse
          ruas, corra ou entre em propriedades privadas ou áreas restritas.
        </p>
      </footer>
    </div>
  );
}
