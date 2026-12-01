// Starlight Salvage — synthesized sound effects. Everything is built
// with WebAudio oscillators and filtered noise at run time: no audio
// files, no network, nothing to load.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
  };

  function context() {
    if (!audio.ctx) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      audio.ctx = new Ctor();
    }
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  }

  function tone(freqStart, freqEnd, duration, type, gain) {
    if (audio.muted) return;
    const ctx = context();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, cutoff, gain) {
    if (audio.muted) return;
    const ctx = context();
    if (!ctx) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    source.start();
  }

  return {
    // A bright two-note blip when a shard is caught.
    pickup() {
      tone(660, 660, 0.07, 'sine', 0.16);
      window.setTimeout(() => tone(990, 990, 0.09, 'sine', 0.14), 55);
    },
    // A low thud plus noise when a rock hits the ship.
    hit() {
      tone(160, 48, 0.28, 'sawtooth', 0.22);
      noiseBurst(0.22, 900, 0.2);
    },
    // A rising shimmer when the ship rides a comet's tail.
    comet() {
      tone(320, 1240, 0.4, 'triangle', 0.14);
      tone(480, 1860, 0.4, 'sine', 0.08);
    },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
    get muted() {
      return audio.muted;
    },
  };
}
