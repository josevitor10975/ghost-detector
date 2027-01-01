export interface ManifestationAudioPlayer {
  isSupported: () => boolean;
  unlock: () => Promise<boolean>;
  playManifestation: () => Promise<boolean>;
  dispose: () => void;
}

type AudioContextConstructor = new () => AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const audioWindow = window as Window & {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };

  return audioWindow.AudioContext ?? audioWindow.webkitAudioContext ?? null;
}

export function createManifestationAudioPlayer(): ManifestationAudioPlayer {
  let context: AudioContext | null = null;

  const isSupported = (): boolean => getAudioContextConstructor() !== null;

  const ensureContext = (): AudioContext | null => {
    if (context && context.state !== 'closed') {
      return context;
    }

    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) {
      return null;
    }

    try {
      context = new AudioCtx();
      return context;
    } catch {
      return null;
    }
  };

  const isContextRunning = (ctx: AudioContext): boolean => ctx.state === 'running';

  const unlock = async (): Promise<boolean> => {
    const ctx = ensureContext();
    if (!ctx) {
      return false;
    }

    if (isContextRunning(ctx)) {
      return true;
    }

    try {
      if (typeof ctx.resume === 'function') {
        await ctx.resume();
      }
      return isContextRunning(ctx);
    } catch {
      return false;
    }
  };

  const playManifestation = async (): Promise<boolean> => {
    const ready = await unlock();
    if (!ready || !context) {
      return false;
    }

    try {
      const now = context.currentTime;
      const duration = 0.62;

      const voiceOsc = context.createOscillator();
      const lfoOsc = context.createOscillator();
      const lfoGain = context.createGain();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();

      // Short spectral "buuuh" downward glide with subtle vibrato.
      voiceOsc.type = 'sawtooth';
      voiceOsc.frequency.setValueAtTime(295, now);
      voiceOsc.frequency.exponentialRampToValueAtTime(118, now + duration);

      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(6.5, now);
      lfoGain.gain.setValueAtTime(9, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(980, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + duration);

      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.linearRampToValueAtTime(0.24, now + 0.06);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      lfoOsc.connect(lfoGain);
      lfoGain.connect(voiceOsc.frequency);

      voiceOsc.connect(filter);
      filter.connect(envelope);
      envelope.connect(context.destination);

      voiceOsc.start(now);
      lfoOsc.start(now);
      voiceOsc.stop(now + duration + 0.02);
      lfoOsc.stop(now + duration + 0.02);

      return true;
    } catch {
      return false;
    }
  };

  const dispose = (): void => {
    if (!context) {
      return;
    }
    const current = context;
    context = null;
    try {
      if (current.state !== 'closed' && typeof current.close === 'function') {
        void current.close().catch(() => undefined);
      }
    } catch {
      // Ignore cleanup errors on constrained browsers.
    }
  };

  return {
    isSupported,
    unlock,
    playManifestation,
    dispose,
  };
}
