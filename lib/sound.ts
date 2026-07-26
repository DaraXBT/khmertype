let audioContext: AudioContext | null = null;
let audioUnavailable = false;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || audioUnavailable) return null;
  if (!audioContext) {
    // Sound is decorative; a browser refusing an AudioContext (exhausted
    // contexts, policy restrictions, no Web Audio) must never break typing
    // input, which calls this synchronously from the input handler.
    try {
      const Ctor =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) {
        audioUnavailable = true;
        return null;
      }
      audioContext = new Ctor();
    } catch {
      audioUnavailable = true;
      return null;
    }
  }
  // Browsers create the context in a "suspended" state until a user gesture.
  // Keystroke/composition events are user gestures, so resume here on demand;
  // without this the first tones are silently dropped under autoplay policy.
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function playTone(frequency: number, durationMs: number, volume = 0.04): void {
  try {
    const ctx = getContext();
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // A failed tone is silence, never a crash.
  }
}

export function playKeystrokeSound(kind: 'correct' | 'incorrect' | 'complete'): void {
  if (kind === 'correct') playTone(880, 35);
  if (kind === 'incorrect') playTone(220, 60, 0.05);
  if (kind === 'complete') {
    playTone(660, 80);
    window.setTimeout(() => playTone(880, 100), 90);
  }
}
