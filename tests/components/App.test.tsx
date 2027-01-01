import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';

describe('App — v0.1 mobile-first simulated radar flow', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders standby radar, simulation notice, and safety guidance on load', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ghost Detector' })).toBeInTheDocument();
    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Pronto');
    expect(screen.getByRole('button', { name: 'Iniciar investigação' })).toBeInTheDocument();
    expect(screen.getByText(/Simulação fictícia:/i)).toBeInTheDocument();
    expect(screen.getByText(/pare em um local seguro/i)).toBeInTheDocument();
    expect(screen.queryAllByTestId('radar-signal-blip')).toHaveLength(0);
  });

  it('starts an investigation, renders simulated radar blips, advances over time, and stops cleanly', () => {
    vi.useFakeTimers();
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar investigação' }));

    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Ativa');
    expect(screen.getByRole('button', { name: 'Encerrar investigação' })).toBeInTheDocument();

    const blips = screen.getAllByTestId('radar-signal-blip');
    expect(blips.length).toBeGreaterThanOrEqual(1);
    expect(blips.length).toBeLessThanOrEqual(3);
    expect(screen.getByTestId('closest-distance').textContent).toMatch(/^~\d+ m$/);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByTestId('investigation-elapsed')).toHaveTextContent('00:02');

    fireEvent.click(screen.getByRole('button', { name: 'Encerrar investigação' }));

    expect(screen.getByTestId('investigation-status')).toHaveTextContent('Encerrada');
    expect(screen.getByRole('button', { name: 'Nova investigação' })).toBeInTheDocument();
    expect(screen.queryAllByTestId('radar-signal-blip')).toHaveLength(0);
    expect(screen.getByTestId('closest-distance')).toHaveTextContent('--');
  });
});
