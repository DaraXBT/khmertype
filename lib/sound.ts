let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  // Browsers create the context in a "suspended" state until a user gesture.
  // Keystroke/composition events are user gestures, so resume here on demand;
  // without this the first tones are silently dropped under autoplay policy.
  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }
  return audioContext;
}

function playTone(frequency: number, durationMs: number, volume = 0.04): void {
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
}

export function playKeystrokeSound(kind: 'correct' | 'incorrect' | 'complete'): void {
  if (kind === 'correct') playTone(880, 35);
  if (kind === 'incorrect') playTone(220, 60, 0.05);
  if (kind === 'complete') {
    playTone(660, 80);
    window.setTimeout(() => playTone(880, 100), 90);
  }
}