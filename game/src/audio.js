// Verdant Plot — tiny synthesized sound effects (WebAudio, no audio files).
// Everything is guarded: with no user gesture yet the context stays suspended
// and play() simply does nothing.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  const sounds = {
    planted() { tone(420, 0.12, 'sine', 0.12, 300); },
    watered() { tone(900, 0.18, 'sine', 0.08, 500); tone(1200, 0.1, 'sine', 0.05, 800); },
    harvested() { tone(660, 0.1, 'triangle', 0.14); setTimeout(() => tone(880, 0.14, 'triangle', 0.14), 90); },
    bought() { tone(980, 0.08, 'square', 0.05); },
    denied() { tone(180, 0.15, 'square', 0.06, 120); },
    selected() { tone(520, 0.06, 'sine', 0.08); },
    weed() { tone(300, 0.1, 'sawtooth', 0.05, 200); },
    bee() { tone(1100, 0.12, 'triangle', 0.12, 1500); },
    season() { tone(523, 0.15, 'triangle', 0.1); setTimeout(() => tone(784, 0.2, 'triangle', 0.1), 120); },
    rain() { tone(300, 0.4, 'sine', 0.05, 180); },
    over() { tone(392, 0.2, 'triangle', 0.12); setTimeout(() => tone(523, 0.25, 'triangle', 0.12), 180); setTimeout(() => tone(659, 0.3, 'triangle', 0.12), 360); },
  };

  return {
    play(name) {
      if (sounds[name]) sounds[name]();
    },
    resume() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
