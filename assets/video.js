// Video profil dengan musik latar yang dibuat di browser (Web Audio), sama seperti versi Framer.
(function () {
  var box = document.querySelector('.video-card');
  if (!box) return;
  var v = box.querySelector('video'), btn = box.querySelector('.music-btn');
  var DUR = 64, BPM = 96, BEAT = 60 / BPM, CH_LEN = 8 * BEAT;
  var CHORDS = [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], ROOTS = [36, 43, 45, 41];
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  function buildEvents() {
    var ev = [], nChords = Math.ceil(DUR / CH_LEN);
    var secArp = function (t) { return t < 10 ? 0.55 : 1; };
    var secDrums = function (t) { return t < 10 ? 0 : t < 20 ? 0.5 : t < 56 ? 1 : 0.35; };
    var secBass = function (t) { return t < 6 ? 0 : t < 20 ? 0.8 : 1; };
    var pattern = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 1, 3, 2];
    for (var c = 0; c < nChords; c++) {
      var t0 = c * CH_LEN;
      CHORDS[c % 4].forEach(function (m) { ev.push({ t: t0, kind: 'pad', f: hz(m), dur: Math.min(CH_LEN, DUR - t0) }); });
      for (var k = 0; k < 16; k++) {
        var t = t0 + (k * BEAT) / 2; if (t >= DUR) break;
        ev.push({ t: t, kind: 'pluck', f: hz(CHORDS[c % 4][pattern[k]] + 12), g: (k % 2 === 0 ? 1 : 0.8) * secArp(t) * 0.16, pan: k % 2 ? 0.35 : -0.15 });
      }
    }
    var nBeats = Math.floor(DUR / BEAT);
    for (var b = 0; b < nBeats; b++) {
      var tb = b * BEAT, bg = secBass(tb);
      if (bg > 0) ev.push({ t: tb, kind: 'bass', f: hz(ROOTS[Math.floor(tb / CH_LEN) % 4]), g: bg });
      var dg = secDrums(tb); if (dg === 0) continue;
      if (b % 4 === 0 || b % 4 === 2) ev.push({ t: tb, kind: 'kick', g: dg });
      if ((b % 4 === 1 || b % 4 === 3) && tb >= 20 && tb < 56) ev.push({ t: tb, kind: 'clap', g: dg });
      ev.push({ t: tb + BEAT / 2, kind: 'hat', g: 0.08 * dg, pan: 0.4 });
      if (tb >= 20 && tb < 56) ev.push({ t: tb, kind: 'hat', g: 0.045 * dg, pan: -0.15 });
    }
    return ev.sort(function (a, b) { return a.t - b.t; });
  }
  var fadeAt = function (p) { return Math.max(0, Math.min(1, p / 2.5, (DUR - p) / 3.5)); };

  function Engine() {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx = this.ctx = new AC();
    this.events = buildEvents(); this.bus = null; this.anchorCtx = 0; this.anchorPos = 0; this.scheduledTo = 0; this.timer = null; this.fadeLoops = {};
    this.out = ctx.createGain();
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    this.out.connect(comp).connect(ctx.destination);
    var irLen = Math.floor(2.2 * ctx.sampleRate), ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / ctx.sampleRate) * 2.6); }
    var verb = ctx.createConvolver(); verb.buffer = ir;
    this.verbIn = ctx.createGain(); var verbOut = ctx.createGain(); verbOut.gain.value = 0.28;
    this.verbIn.connect(verb).connect(verbOut).connect(this.out);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var nd = this.noise.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
  }
  Engine.prototype.setVolume = function (x) { this.out.gain.setTargetAtTime(x, this.ctx.currentTime, 0.05); };
  Engine.prototype.when = function (p) { return this.anchorCtx + (p - this.anchorPos); };
  Engine.prototype.position = function () { return this.anchorPos + (this.ctx.currentTime - this.anchorCtx); };
  Engine.prototype.start = function (pos) {
    this.stop();
    var ctx = this.ctx, bus = ctx.createGain(), self = this; this.bus = bus;
    var p = ((pos % DUR) + DUR) % DUR;
    this.anchorCtx = ctx.currentTime + 0.05; this.anchorPos = p; this.fadeLoops = {};
    bus.connect(this.out); bus.connect(this.verbIn);
    this.events.forEach(function (e) { if (e.kind === 'pad' && e.t < p && e.t + e.dur > p) self.play(e, self.anchorCtx, e.t + e.dur - p, true); });
    bus.gain.setValueAtTime(fadeAt(p), this.anchorCtx);
    this.scheduleFade(0, p); this.scheduledTo = p; this.tick();
    this.timer = setInterval(function () { self.tick(); }, 50);
  };
  Engine.prototype.scheduleFade = function (loop, from) {
    if (this.fadeLoops[loop] || !this.bus) return; this.fadeLoops[loop] = 1;
    var g = this.bus.gain, base = loop * DUR;
    if (from <= 0) g.setValueAtTime(0, this.when(base));
    if (from < 2.5) g.linearRampToValueAtTime(1, this.when(base + 2.5));
    if (from < DUR - 3.5) g.setValueAtTime(1, this.when(base + DUR - 3.5));
    g.linearRampToValueAtTime(0, this.when(base + DUR));
  };
  Engine.prototype.tick = function () {
    if (!this.bus) return;
    var horizon = this.position() + 0.35, self = this;
    while (this.scheduledTo < horizon) {
      var loop = Math.floor(this.scheduledTo / DUR + 1e-9), segEnd = Math.min(horizon, (loop + 1) * DUR);
      var from = this.scheduledTo - loop * DUR, to = segEnd - loop * DUR;
      this.scheduleFade(loop, from);
      this.events.forEach(function (e) { if (e.t >= from && e.t < to) self.play(e, self.when(loop * DUR + e.t), 0, false); });
      this.scheduledTo = segEnd;
    }
  };
  Engine.prototype.play = function (e, at, remain, partial) {
    var ctx = this.ctx, bus = this.bus; at = Math.max(at, ctx.currentTime);
    var pan = ctx.createStereoPanner(); pan.pan.value = e.pan || 0; pan.connect(bus);
    var g, o;
    if (e.kind === 'pad') {
      var len = partial ? remain : e.dur, lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.034, at + (partial ? 0.3 : 0.9));
      g.gain.setValueAtTime(0.034, at + len); g.gain.linearRampToValueAtTime(0, at + len + 1.2);
      lp.connect(g).connect(pan);
      [-12, 12].forEach(function (det) { var osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = e.f; osc.detune.value = det; osc.connect(lp); osc.start(at); osc.stop(at + len + 1.3); });
    } else if (e.kind === 'pluck') {
      g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(e.g, at + 0.005); g.gain.exponentialRampToValueAtTime(0.0005, at + 1.1); g.connect(pan);
      var o1 = ctx.createOscillator(); o1.frequency.value = e.f; var o2 = ctx.createOscillator(); o2.frequency.value = e.f * 2;
      var a2 = ctx.createGain(); a2.gain.value = 0.35; o1.connect(g); o2.connect(a2).connect(g);
      [o1, o2].forEach(function (x) { x.start(at); x.stop(at + 1.15); });
    } else if (e.kind === 'bass') {
      g = ctx.createGain(); var vv = 0.3 * e.g;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vv, at + 0.01); g.gain.linearRampToValueAtTime(vv * 0.6, at + 0.16);
      g.gain.setValueAtTime(vv * 0.6, at + BEAT * 0.85); g.gain.linearRampToValueAtTime(0, at + BEAT * 0.95); g.connect(pan);
      o = ctx.createOscillator(); o.frequency.value = e.f; o.connect(g); o.start(at); o.stop(at + BEAT);
    } else if (e.kind === 'kick') {
      o = ctx.createOscillator(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(50, at + 0.12);
      g = ctx.createGain(); g.gain.setValueAtTime(0.55 * e.g, at); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.45);
      o.connect(g).connect(pan); o.start(at); o.stop(at + 0.46);
    } else {
      var clap = e.kind === 'clap', l = clap ? 0.28 : 0.07, s = ctx.createBufferSource(); s.buffer = this.noise;
      var f = ctx.createBiquadFilter(); f.type = clap ? 'bandpass' : 'highpass'; f.frequency.value = clap ? 1800 : 7000;
      g = ctx.createGain(); g.gain.setValueAtTime(clap ? 0.16 * e.g : e.g, at); g.gain.exponentialRampToValueAtTime(0.0005, at + l);
      s.connect(f).connect(g).connect(pan); s.start(at, Math.random() * 0.5, l + 0.02);
    }
  };
  Engine.prototype.stop = function () {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    var bus = this.bus; this.bus = null;
    if (bus) { var t = this.ctx.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + 0.08); setTimeout(function () { bus.disconnect(); }, 200); }
  };

  var engine = null, on = false, VOL = 0.85, last = 0;
  var ICON_ON = 'M11 5 6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13';
  var ICON_OFF = 'M11 5 6 9H2v6h4l5 4V5Zm5 4 6 6m0-6-6 6';
  function ui() { btn.classList.toggle('on', on); btn.querySelector('path').setAttribute('d', on ? ICON_ON : ICON_OFF); btn.querySelector('span').textContent = on ? 'Musik nyala' : 'Putar musik'; btn.setAttribute('aria-label', on ? 'Matikan musik' : 'Putar musik'); }
  function sync() { if (!engine) return; if (on && !v.paused) engine.start(v.currentTime); else engine.stop(); }
  function vol() { if (engine) engine.setVolume(VOL * v.volume); }
  function enable() { on = true; if (!engine) engine = new Engine(); if (engine.ctx.state === 'suspended') engine.ctx.resume(); vol(); if (v.paused) v.play().catch(function () {}); sync(); ui(); }
  function disable() { on = false; if (engine) engine.stop(); ui(); }
  btn.addEventListener('click', function () { if (on) { v.muted = true; disable(); } else { v.muted = false; enable(); } });
  ['play', 'pause', 'seeked', 'playing'].forEach(function (n) { v.addEventListener(n, sync); });
  v.addEventListener('waiting', function () { if (engine) engine.stop(); });
  v.addEventListener('volumechange', function () { if (!v.muted && !on) enable(); else if (v.muted && on) disable(); vol(); });
  v.addEventListener('timeupdate', function () {
    var t = v.currentTime, looped = t + 1 < last; last = t;
    if (!on || !engine || !engine.bus) return;
    var drift = Math.abs((engine.position() % DUR) - (t % DUR));
    if (looped || (drift > 0.35 && drift < DUR - 0.35)) engine.start(t);
  });
})();
