import { afterEach, describe, expect, it, vi } from 'vitest';
import { createManifestationAudioPlayer } from '../../src/lib/manifestationAudio';

const originalAudioContext = window.AudioContext;

function restoreAudioContext() {
  Object.defineProperty(window, 'AudioContext', {
    configurable: true,
    writable: true,
    value: originalAudioContext,
  });
  Object.defineProperty(window, 'webkitAudioContext', {
    configurable: true,
    writable: true,
    value: undefined,
  });
}

describe('ManifestationAudioPlayer (Web Audio API adapter)', () => {
  afterEach(() => {
    restoreAudioContext();
  });

  it('degrades gracefully without throwing when Web Audio API is unsupported', async () => {
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    const player = createManifestationAudioPlayer();

    expect(player.isSupported()).toBe(false);
    await expect(player.unlock()).resolves.toBe(false);
    await expect(player.playManifestation()).resolves.toBe(false);
    expect(() => player.dispose()).not.toThrow();
  });

  it('returns false safely when browser autoplay policy blocks AudioContext resume', async () => {
    class BlockedAudioContext {
      state: AudioContextState = 'suspended';
      resume = vi.fn().mockRejectedValue(new Error('Autoplay blocked'));
      close = vi.fn().mockResolvedValue(undefined);
    }

    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      writable: true,
      value: BlockedAudioContext,
    });

    const player = createManifestationAudioPlayer();

    expect(player.isSupported()).toBe(true);
    await expect(player.unlock()).resolves.toBe(false);
    await expect(player.playManifestation()).resolves.toBe(false);
    player.dispose();
  });

  it('synthesizes a short manifestation sound when AudioContext is supported and running', async () => {
    const startMock = vi.fn();
    const stopMock = vi.fn();
    const connectMock = vi.fn();
    const closeMock = vi.fn().mockResolvedValue(undefined);

    class FakeAudioContext {
      state: AudioContextState = 'running';
      currentTime = 0;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      close = closeMock;

      createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: connectMock,
        start: startMock,
        stop: stopMock,
      }));

      createGain = vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: connectMock,
      }));

      createBiquadFilter = vi.fn(() => ({
        type: 'lowpass',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: connectMock,
      }));
    }

    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      writable: true,
      value: FakeAudioContext,
    });

    const player = createManifestationAudioPlayer();

    expect(player.isSupported()).toBe(true);
    await expect(player.playManifestation()).resolves.toBe(true);
    expect(startMock).toHaveBeenCalledTimes(2);
    expect(stopMock).toHaveBeenCalledTimes(2);

    player.dispose();
    expect(closeMock).toHaveBeenCalledTimes(1);
  });
});
