// Senja Grand Prix — engine and collision audio.
// One job: synthesize every sound with WebAudio from code — no audio files.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 55;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
  }

  return {
    get muted() {
      return muted;
    },
    start() {
      ensure();
      if (!ctx || started) return;
      started = true;
      if (ctx.state === "suspended") ctx.resume();
      if (engineGain) engineGain.gain.setTargetAtTime(muted ? 0 : 0.05, ctx.currentTime, 0.1);
    },
    setEngine(speed, boosting) {
      if (!ctx || !engineOsc || !engineGain) return;
      const revs = 55 + Math.min(1, Math.abs(speed) / 700) * 165 + (boosting ? 30 : 0);
      engineOsc.frequency.setTargetAtTime(revs, ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(muted || !started ? 0 : 0.045 + Math.min(1, Math.abs(speed) / 700) * 0.03, ctx.currentTime, 0.1);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain && ctx) {
        engineGain.gain.setTargetAtTime(muted ? 0 : 0.05, ctx.currentTime, 0.05);
      }
      return muted;
    },
    beep(freq = 660, duration = 0.12) {
      if (!ctx || muted) return;
      ensure();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    },
    thud() {
      if (!ctx || muted) return;
      ensure();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    },
  };
}
