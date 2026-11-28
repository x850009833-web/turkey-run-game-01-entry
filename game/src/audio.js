// All sound is synthesised with WebAudio — no audio files, no network.
// The context is created on the first user gesture; every call before that is
// a no-op, so the title screen stays silent until the player presses a key.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, lowpass, delay = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.25, 880);
    },
    /** The turkey's signature: a quick gobble-gobble. */
    gobble() {
      tone(300, 0.09, 'square', 0.22, 180);
      tone(340, 0.09, 'square', 0.22, 200, 0.1);
      tone(300, 0.12, 'square', 0.22, 160, 0.2);
    },
    jump() {
      noise(0.16, 0.2, 1200);
      tone(320, 0.16, 'sine', 0.2, 620);
    },
    land() {
      noise(0.08, 0.16, 500);
    },
    pickup() {
      tone(880, 0.08, 'triangle', 0.28, 1320);
    },
    golden() {
      tone(784, 0.09, 'triangle', 0.3, 784);
      tone(1047, 0.09, 'triangle', 0.3, 1047, 0.08);
      tone(1319, 0.14, 'triangle', 0.3, 1319, 0.16);
    },
    feather() {
      tone(523, 0.1, 'sine', 0.25, 784);
      tone(659, 0.14, 'sine', 0.25, 988, 0.1);
    },
    dash() {
      noise(0.22, 0.28, 2400);
      tone(220, 0.2, 'sawtooth', 0.14, 520);
    },
    hit() {
      noise(0.25, 0.4, 700);
      tone(160, 0.25, 'sawtooth', 0.3, 60);
    },
    knife() {
      tone(1800, 0.3, 'sine', 0.12, 300);
    },
    stage() {
      tone(523, 0.12, 'triangle', 0.28, 523);
      tone(659, 0.12, 'triangle', 0.28, 659, 0.12);
      tone(784, 0.2, 'triangle', 0.28, 784, 0.24);
    },
    win() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.3, f, i * 0.13));
    },
    lose() {
      [392, 370, 349, 311].forEach((f, i) => tone(f, 0.28, 'sawtooth', 0.2, f * 0.94, i * 0.22));
    },
  };
}
