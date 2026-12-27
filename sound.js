// Kitten via Sound. Interactive wind, UI and impact effects use Web Audio.
(() => {
  'use strict';
  const meowPath = 'assets/audio/kitten.mp3';
  const local = location.protocol === 'file:' && !meowPath.startsWith('data:');
  const kittenBytes = local ? null : fetch(meowPath).then(r => r.arrayBuffer()).catch(() => null);
  let ctx, bus, noise, kitten, wind, localCat;
  let enabled = true, flying = false, paused = false;
  let coinTime = -1, coinCombo = 0, pendingMeow = -1;

  function sync() {
    if (!ctx) return;
    const now = ctx.currentTime, audible = enabled && !paused;
    if (audible && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!audible && localCat) localCat.pause();
    bus.gain.setTargetAtTime(audible ? 1 : 0, now, 0.005);

    // A low, slowly changing band of wind behind the much brighter pickups.
    if (audible && flying && !wind) {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      const gust = ctx.createOscillator(), depth = ctx.createGain(), gain = ctx.createGain();
      source.buffer = noise;
      source.loop = true;
      filter.type = 'lowpass';
      filter.frequency.value = 470;
      gust.frequency.value = 0.21;
      depth.gain.value = 220;
      gust.connect(depth).connect(filter.frequency);
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(0.069, now, 0.32);
      source.connect(filter).connect(gain).connect(bus);
      gust.start();
      source.start();
      wind = { source, gust, gain };
    } else if ((!audible || !flying) && wind) {
      wind.gain.gain.setTargetAtTime(0, now, 0.05);
      wind.source.stop(now + 0.28);
      wind.gust.stop(now + 0.28);
      wind = null;
    }
  }

  function unlock() {
    if (ctx) return sync();
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try { ctx = new Context(); } catch { return; }
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    if (local) localCat = new Audio(meowPath);
    else kittenBytes.then(b => ctx.decodeAudioData(b)).then(b => {
      kitten = b;
      if (enabled && !paused && ctx.currentTime - pendingMeow < 0.36) meow(1, 0.04);
    }).catch(() => {});
    sync();
  }

  function meow(rate, delay) {
    if (localCat) {
      localCat.volume = 0.43;
      localCat.playbackRate = rate;
      localCat.currentTime = 0;
      localCat.play().catch(() => {});
    } else if (kitten) {
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = kitten;
      source.playbackRate.value = rate;
      gain.gain.value = 0.43;
      source.connect(gain).connect(bus);
      source.start(ctx.currentTime + delay);
    } else pendingMeow = ctx.currentTime;
  }

  // Exponential pitch bends for a springy arcade feel.
  function sweep(start, end, seconds, level, delay = 0, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(start, t);
    o.frequency.exponentialRampToValueAtTime(end, t + seconds * 0.75);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + seconds);
  }

  function rush(start, end, seconds, level, attack = 0.02) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    const t = ctx.currentTime;
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(start, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + seconds);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    source.connect(filter).connect(gain).connect(bus);
    source.start(t);
    source.stop(t + seconds);
  }

  function play(name) {
    if (!ctx || paused || !enabled) return;
    switch (name) {
      case 'tap':
        sweep(620, 260, 0.10, 0.13);
        sweep(980, 1220, 0.06, 0.053);
        break;
      case 'start':
        rush(170, 2900, 0.73, 0.25, 0.26);
        sweep(90, 540, 0.65, 0.15, 0, 'triangle');
        meow(1, 0.04);
        break;
      case 'alarm':
        for (const offset of [0, 0.18, 0.48, 0.66]) {
          sweep(450, 380, 0.24, 0.085, offset, 'square');
          sweep(879, 882, 0.18, 0.067, offset);
        }
        break;
      case 'coin': {
        const gap = ctx.currentTime - coinTime;
        if (gap < 0.04) return;
        coinTime = ctx.currentTime;
        coinCombo = gap < 0.40 ? Math.min(6, coinCombo + 1) : 0;
        const f = 945 + coinCombo * 54;
        sweep(f, f * 0.99, 0.10, 0.085, 0, 'triangle');
        sweep(f * 1.41, f * 1.43, 0.22, 0.075, 0.034);
        break;
      }
      case 'stamp':
        rush(2200, 410, 0.12, 0.31, 0.003);
        sweep(196, 71, 0.18, 0.23);
        sweep(562, 1280, 0.26, 0.12, 0.068, 'triangle');
        sweep(1350, 1570, 0.38, 0.08, 0.165);
        break;
      case 'hit':
        rush(3200, 120, 0.36, 0.31, 0.006);
        sweep(185, 41, 0.35, 0.23);
        sweep(342, 90, 0.29, 0.086, 0.04, 'square');
        break;
      case 'boost':
        rush(240, 3400, 0.81, 0.42, 0.27);
        for (let i = 0; i < 4; i++) sweep(300 + i * 133, 2190, 0.35, 0.09, i * 0.065, 'triangle');
        break;
      case 'finish':
        rush(3400, 450, 0.46, 0.29, 0.035);
        for (let i = 0; i < 7; i++) sweep(730 + i * 126, 950 + i * 152, 0.34, 0.075, i * 0.05);
        meow(1.1, 0.33);
        break;
      case 'fail':
        sweep(504, 106, 0.85, 0.16, 0, 'triangle');
        meow(0.72, 0.18);
        break;
      case 'whoosh':
        rush(2300, 260, 0.41, 0.24, 0.09);
        break;
    }
  }

  window.SFX = {
    unlock, play,
    setEnabled(value) { enabled = !!value; sync(); },
    music(value) { flying = !!value; sync(); },
    pause(value) { paused = !!value; sync(); }
  };
})();
