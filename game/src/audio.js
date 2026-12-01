// Sound effects, synthesised with WebAudio: no audio files, nothing fetched.
// Each effect is a few oscillators and gain envelopes, original by construction.
// The context is created on the first user gesture (browsers require that) and
// stays silent until then; M toggles mute.

const SHOTS = {
  shoot: { type: 'square', from: 880, to: 440, dur: 0.07, vol: 0.12 },
  kill: { type: 'sawtooth', from: 320, to: 60, dur: 0.22, vol: 0.18 },
  core: { type: 'sine', from: 660, to: 1320, dur: 0.12, vol: 0.16 },
  hit: { type: 'sawtooth', from: 180, to: 40, dur: 0.35, vol: 0.25 },
  wave: { type: 'triangle', from: 523, to: 784, dur: 0.18, vol: 0.15 },
  over: { type: 'triangle', from: 392, to: 98, dur: 0.6, vol: 0.2 },
};

/** The game's sound board: unlock() after a gesture, play(name), toggleMute(). */
export function createAudio() {
  let context = null;
  let muted = false;

  const unlock = () => {
    if (context !== null) {
      if (context.state === 'suspended') void context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (Ctor === undefined) return;
      context = new Ctor();
    } catch {
      context = null;
    }
  };

  const play = (name) => {
    if (muted || context === null || context.state !== 'running') return;
    const spec = SHOTS[name];
    if (spec === undefined) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(spec.from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, spec.to), now + spec.dur);
    gain.gain.setValueAtTime(spec.vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + spec.dur);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(now);
    osc.stop(now + spec.dur + 0.02);
  };

  return {
    unlock,
    play,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
