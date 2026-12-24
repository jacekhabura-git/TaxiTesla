// Radio: muzyka generowana na żywo, bez plików. Stacje: 1 = relaks, 2 = techno, 3 = rock.
export const STATIONS = ['wyłączone', 'Planty FM, relaks', 'Nowa Huta Techno', 'Zakrzówek Rock'];
const BPM = [0, 74, 126, 128], VOL = [0, .32, .5, .3], PLAY = ['', 'relax', 'techno', 'rock'];
const hz = (m) => 440 * 2 ** ((m - 69) / 12), rnd = (a) => a[Math.random() * a.length | 0];

export class Radio {
  constructor(c, out) {
    this.c = c; this.st = 0; this.next = 0; this.step = 0;
    this.bus = c.createGain(); this.bus.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 12; comp.attack.value = .001; comp.release.value = .12; this.bus.connect(comp); comp.connect(out);
    this.pump = c.createGain(); this.pump.connect(this.bus); // tłumienie w rytm stopy
    const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain(); d.delayTime.value = .346; fb.gain.value = .42; wet.gain.value = .5; this.send = c.createGain(); this.send.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.bus); this.delay = d;
    const n = c.sampleRate, b = this.noise = c.createBuffer(1, n, n), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    // pogłos sali, przester basu i dwa wzmacniacze gitarowe rozstawione w stereo
    const ir = c.createBuffer(2, n * 1.5 | 0, n); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2; }
    this.room = c.createConvolver(); this.room.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; this.room.connect(rg); rg.connect(this.bus);
    const shape = (k, to) => { const w = c.createWaveShaper(), q = new Float32Array(1025); for (let i = 0; i < 1025; i++) q[i] = Math.tanh((i / 512 - 1) * k); w.curve = q; w.oversample = '2x'; w.connect(to); return w; };
    const bassOut = c.createGain(); bassOut.gain.value = .34; bassOut.connect(this.pump); this.bassIn = shape(3, bassOut);
    this.side = [-.6, .6].map((x) => { if (!c.createStereoPanner) return this.pump; const q = c.createStereoPanner(); q.pan.value = x; q.connect(this.pump); return q; });
    const amp = (pan, vol, k) => { const o = c.createGain(); o.gain.value = vol; let to = this.bus; if (c.createStereoPanner) { to = c.createStereoPanner(); to.pan.value = pan; to.connect(this.bus); } o.connect(to); const rv = c.createGain(); rv.gain.value = .16; o.connect(rv); rv.connect(this.room);
      const mid = c.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1500; mid.gain.value = 4; mid.Q.value = .8; mid.connect(this.filt('lowpass', 3600, .7, this.filt('lowpass', 4400, .7, o))); return this.filt('highpass', 95, .7, shape(k, mid)); };
    this.gtr = [amp(-.75, .17, 14), amp(.75, .17, 14)]; this.solo = amp(.08, .15, 18); this.strings = new Map();
  }
  set(st) { this.st = st; this.step = 0; this.next = this.c.currentTime + .1; this.pump.gain.cancelScheduledValues(0); this.pump.gain.value = 1; this.bus.gain.setTargetAtTime(VOL[st], this.c.currentTime, .08); this.delay.delayTime.value = st === 1 ? .405 : 60 / (BPM[st] || 120) * .75; this.motif = null; }
  duck(q) { this.bus.gain.setTargetAtTime(q ? 0 : VOL[this.st], this.c.currentTime, .1); }
  env(T, a, peak, len, to) { const g = this.c.createGain(); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(peak, T + a); g.gain.exponentialRampToValueAtTime(.0005, T + len); g.connect(to || this.bus); return g; }
  osc(type, f, T, len, to, det = 0) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, T); o.detune.value = det; o.connect(to); o.start(T); o.stop(T + len + .03); return o; }
  hit(T, len, peak, type, f, q = .7) { const s = this.c.createBufferSource(), l = this.c.createBiquadFilter(); s.buffer = this.noise; l.type = type; l.frequency.value = f; l.Q.value = q; s.connect(l); l.connect(this.env(T, .001, peak, len)); s.start(T, Math.random() * .7, len + .03); }
  kick(T, peak, f0, f1, len) { this.osc('sine', f0, T, len, this.env(T, .002, peak, len)).frequency.exponentialRampToValueAtTime(f1, T + .09); }
  filt(type, f, q, to) { const l = this.c.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; l.connect(to); return l; }

  relax(i, T, d) {
    const s = i % 16, bar = Math.floor(i / 16), CH = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62], [53, 57, 60, 64, 69], [55, 59, 62, 65, 69], [52, 55, 59, 62, 66], [57, 60, 64, 67, 71]], ch = CH[bar % 8], drums = bar % 16 >= 2;
    if (s === 0 || (s === 10 && bar % 2)) ch.forEach((m, k) => { const len = s ? 1.6 : 3.4, g = this.env(T + k * .018, .03, .062, len, this.pump); this.osc('triangle', hz(m), T, len, this.filt('lowpass', 1500, .4, g), k % 2 ? 5 : -5); this.osc('sine', hz(m + 12), T, len * .6, this.env(T, .01, .013, len * .6, this.send)); });
    if (s === 0 || s === 7 || s === 10) { const g = this.env(T, .02, s ? .15 : .22, d * (s ? 3 : 6), this.pump); this.osc('sine', hz(ch[0] - 12), T, d * 6, g); }
    if (drums) { if (s === 0 || s === 9 || (s === 6 && bar % 4 === 3)) this.kick(T, .34, 105, 46, .24); if (s === 4 || s === 12) { this.hit(T, .16, .14, 'bandpass', 1700, .6); this.hit(T, .06, .06, 'highpass', 5200); } if (s % 2 === 0) this.hit(T, .045, s % 4 ? .035 : .02, 'highpass', 7800); }
    if (bar % 4 === 0 && s === 0) this.motif = [0, 3, 6, 8, 11, 14, 19, 22, 24, 27].filter(() => Math.random() < .62).map((p) => [p, rnd([72, 74, 76, 79, 81, 84])]);
    if (bar % 8 >= 2) for (const [p, m] of this.motif || []) if (i % 32 === p) { const g = this.env(T, .012, .075, 1.1, this.bus); this.osc('sine', hz(m), T, 1.1, g); this.osc('sine', hz(m) * 2.004, T, .5, this.env(T, .004, .016, .5)); this.osc('sine', hz(m), T, .5, this.env(T, .01, .05, .5, this.send)); }
    if (Math.random() < .16) this.hit(T, .012, .03, 'highpass', 3500); // trzaski płyty
  }
  techno(i, T, d) {
    const s = i % 16, bar = Math.floor(i / 16), ph = bar % 64, P = this.pump.gain;
    if (ph === 0 && s === 0 || !this.motif) { // nowy utwór: progresja akordów i motyw, który wraca przez całość
      const shape = rnd([[0, 3, 6, 8, 11, 14], [0, 2, 3, 6, 8, 10, 11, 14], [0, 3, 6, 9, 12, 14]]);
      this.motif = { prog: rnd([[33, 29, 36, 31], [33, 33, 29, 31], [33, 36, 31, 29]]), hook: shape.map((q, k) => [q, k % 3 === 0 ? rnd([0, 2]) : rnd([1, 2, 3, 4])]), arp: rnd([[0, 1, 2, 3, 2, 1], [0, 2, 1, 3], [0, 1, 2, 4, 3]]) };
    }
    const M = this.motif, root = M.prog[Math.floor(bar / 2) % 4], maj = root !== 33, tones = [0, maj ? 4 : 3, 7, 12, maj ? 16 : 15], brk = ph >= 24 && ph < 28, build = ph >= 28 && ph < 32, drop = ph >= 32 && ph < 56, gap = ph === 31 && s >= 12, kick = !brk && !gap && !(build && ph === 31);
    if (s % 4 === 0) { if (kick) { this.kick(T, .62, 190, 48, .24); this.osc('triangle', 95, T, .07, this.env(T, .001, .3, .07)); this.hit(T, .01, .2, 'highpass', 3200); P.cancelScheduledValues(T); P.setValueAtTime(.12, T); P.linearRampToValueAtTime(1, T + d * 3.1); } else if (s === 0) { P.cancelScheduledValues(T); P.setValueAtTime(1, T); } }
    if (!brk && !gap) {
      if (s % 4 === 2) this.hit(T, .11, .3, 'highpass', 6800); this.hit(T, .03, s % 4 === 0 ? .08 : s % 2 ? .09 : .14, 'highpass', 9000);
      if (s === 4 || s === 12) { this.hit(T, .16, .5, 'bandpass', 1500, .7); this.hit(T + .011, .11, .3, 'bandpass', 2100, .8); this.hit(T, .05, .1, 'bandpass', 1600, .7); }
      if ((ph % 16 >= 8 || drop) && [3, 6, 11, 14].includes(s)) this.osc('sine', s % 2 ? 420 : 310, T, .07, this.env(T, .001, .1, .07, s === 14 ? this.send : this.bus));
      if (s % 4 && !build) { const g = this.env(T, .004, s % 4 === 2 ? .15 : .11, d * .95, this.bassIn), l = this.filt('lowpass', 420, 3, g); l.frequency.setValueAtTime(900, T); l.frequency.exponentialRampToValueAtTime(260, T + d * .8); const m = root + (s === 14 ? 12 : 0); this.osc('sawtooth', hz(m), T, d, l); this.osc('sine', hz(m), T, d, g); }
    }
    // pady: szeroki akord, który pompuje razem ze stopą
    if (s === 0 && bar % 2 === 0 && (ph >= 8 && ph < 56)) for (const [k, t] of tones.slice(0, 4).entries()) { const L = d * 32, g = this.c.createGain(), v = brk || build ? .075 : .06; g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(v, T + .12); g.gain.setValueAtTime(v, T + L * .92); g.gain.linearRampToValueAtTime(.0001, T + L + .05); g.connect(this.side[k % 2]); if (brk) g.connect(this.room); const l = this.filt('lowpass', brk || build ? 700 + (ph - 24) * 230 : 1900, .6, g); this.osc('sawtooth', hz(root + 24 + t), T, L + .05, l, 7 + k); this.osc('sawtooth', hz(root + 24 + t), T, L + .05, l, -7 - k); }
    // motyw przewodni
    const h = M.hook.find((q) => q[0] === s), open = brk ? .35 : build ? .4 + (ph - 28 + s / 16) * .15 : drop ? 1 : ph < 24 ? .4 + ph / 24 * .5 : .5;
    if (h && ph < 60) { const L = d * 1.9, v = drop ? .24 : .3, g = this.env(T, .004, v, L, this.side[0]), g2 = this.env(T, .004, v, L, this.side[1]), l = this.filt('lowpass', 700 + open * 4600, 2.5, g), l2 = this.filt('lowpass', 700 + open * 4600, 2.5, g2), m = root + 36 + tones[(h[1] + (bar % 4 === 3 && s > 8 ? 1 : 0)) % 5]; for (const q of [l, l2]) q.frequency.setTargetAtTime(500 + open * 1500, T, .09); this.osc('sawtooth', hz(m), T, L, l, 9); this.osc('sawtooth', hz(m), T, L, l2, -9); if (drop) this.osc('square', hz(m - 12), T, L, l); const w = this.c.createGain(); w.gain.value = .55; l.connect(w); const e = this.env(T, .004, .2, L, this.send); w.connect(e); }
    if ((brk || build || (drop && ph >= 40)) && !gap) { const m = root + 48 + tones[M.arp[i % M.arp.length]], g = this.env(T, .003, .07, d * 1.4, this.side[i % 2]); this.osc('square', hz(m), T, d * 1.4, this.filt('lowpass', 2600, 1, g)); if (s % 4 === 3) this.osc('triangle', hz(m), T, .1, this.env(T, .003, .05, .1, this.send)); }
    if (build && s % (ph === 31 ? 1 : ph === 30 ? 2 : 4) === 0 && !gap) this.hit(T, .1, .07 + (ph - 28 + s / 16) * .04, 'bandpass', 1500 + (ph - 28) * 500);
    if (s === 0 && ph === 28) { const L = d * 60, g = this.c.createGain(), n = this.c.createBufferSource(), l = this.filt('bandpass', 500, 1.2, g); n.buffer = this.noise; n.loop = true; g.gain.setValueAtTime(.001, T); g.gain.exponentialRampToValueAtTime(.12, T + L); g.connect(this.bus); l.frequency.setValueAtTime(500, T); l.frequency.exponentialRampToValueAtTime(7000, T + L); n.connect(l); n.start(T); n.stop(T + L); }
    if (s === 0 && (ph === 32 || ph === 8 || ph === 0)) { this.hit(T, .9, .16, 'highpass', 5000); this.hit(T, .5, .12, 'bandpass', 900); }
  }

  // struna metodą Karplusa-Stronga; bufor liczony raz na dźwięk i wzmacniacz
  string(m, take, soft) {
    const key = `${m}|${take}|${soft}`; let b = this.strings.get(key); if (b) return b;
    const sr = this.c.sampleRate, D = sr / hz(m) - soft, N = Math.floor(D), fr = D - N, L = sr * 2.4 | 0; b = this.c.createBuffer(1, L, sr); const y = b.getChannelData(0); let p = 0, sum = 0;
    for (let i = 0; i <= N; i++) { p += (Math.random() * 2 - 1 - p) * .55; y[i] = p; sum += p; } for (let i = 0; i <= N; i++) y[i] -= sum / (N + 1);
    for (let i = N + 1, q = 0; i < L; i++) { const x = (1 - fr) * y[i - N] + fr * y[i - N - 1]; y[i] = .9985 * ((1 - soft) * x + soft * q); q = x; }
    let mx = 0; for (let i = 0; i < L; i++) mx = Math.max(mx, Math.abs(y[i])); for (let i = 0; i < L; i++) y[i] /= mx; this.strings.set(key, b); return b;
  }
  pluck(m, T, len, vol, amp, take, mute, bend) {
    const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.string(m, take, amp === this.solo ? .12 : .42); s.detune && (s.detune.value = (Math.random() - .5) * 8);
    if (bend && s.detune) { s.detune.setValueAtTime(-180, T); s.detune.linearRampToValueAtTime(0, T + .09); if (len > .35) { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = 5.6; k.gain.setValueAtTime(0, T + .15); k.gain.linearRampToValueAtTime(28, T + .4); o.connect(k); k.connect(s.detune); o.start(T); o.stop(T + len + .1); } }
    g.gain.setValueAtTime(vol, T); if (mute) g.gain.exponentialRampToValueAtTime(.002, T + Math.min(.13, len)); else { g.gain.setValueAtTime(vol, T + len * .9); g.gain.exponentialRampToValueAtTime(.001, T + len + .03); }
    s.connect(mute ? this.filt('lowpass', 900, .8, g) : g); g.connect(amp); s.start(T); s.stop(T + len + .05);
  }
  chord(m, T, len, mute) { this.gtr.forEach((a, k) => [0, 7, 12].slice(0, mute ? 2 : 3).forEach((x, n) => this.pluck(m + x, T + k * .007 + (mute ? 0 : n * .004), len, mute ? .5 : .3, a, k, mute))); }
  rock(i, T, d) {
    const s = i % 16, bar = Math.floor(i / 16), ph = bar % 40, sec = Math.floor(ph / 8), b8 = ph % 8, st2 = i % 32;
    if (ph === 0 && s === 0 || !this.motif) this.motif = { key: rnd([40, 42, 45 - 5]), riff: rnd([ // [krok, półtony, długość, tłumione]
      [[0, 0, 3], [3, 0, 1, 1], [4, 0, 2, 1], [6, 3, 2], [8, 5, 3], [11, 0, 1, 1], [12, 0, 2, 1], [14, 3, 2], [16, 0, 3], [19, 0, 1, 1], [20, 0, 2, 1], [22, 7, 2], [24, 5, 2], [26, 3, 2], [28, 0, 4]],
      [[0, 0, 2, 1], [2, 0, 1, 1], [3, 0, 1, 1], [4, 3, 2], [6, 0, 2, 1], [8, 5, 3], [11, 3, 3], [14, 0, 2, 1], [16, 0, 2, 1], [18, 0, 1, 1], [19, 0, 1, 1], [20, 3, 2], [22, 0, 2, 1], [24, -2, 4], [28, 0, 4]],
      [[0, 0, 4], [4, 0, 2, 1], [6, 0, 2, 1], [8, 3, 3], [11, 5, 5], [16, 0, 4], [20, 0, 2, 1], [22, 0, 2, 1], [24, 7, 2], [26, 5, 2], [28, 3, 2], [30, -2, 2]]]),
      ver: rnd([[0, 0, 8, 10], [0, 3, 8, 10], [0, 0, 5, 3]]), cho: rnd([[8, 3, 10, 0], [0, 8, 3, 10], [3, 10, 0, 8]]), tune: Array.from({ length: 4 }, () => rnd([[0, 6, 12], [0, 3, 6, 12], [0, 4, 6, 8, 12]])), pos: 5 };
    const M = this.motif, K = M.key, riff = sec === 0, chorus = sec === 2 || sec === 4, solo = sec === 3, deg = (chorus ? M.cho : M.ver)[b8 % 4], low = K + (deg > 7 ? deg - 12 : deg), fill = b8 === 7 && s >= 8;
    let bass = null;
    if (riff) { const n = M.riff.find((q) => q[0] === st2); if (n) { this.chord(K + n[1], T, n[2] * d * .95, n[3]); bass = [K + n[1] - 12, n[2]]; } }
    else if (chorus) { const n = { 0: 6, 6: 4, 10: 2, 12: 4 }[s]; if (n) this.chord(low, T, n * d * .97); if (s % 2 === 0) bass = [low - 12, 2]; }
    else { if (s === 0 || (s === 6 && !solo)) this.chord(low, T, d * (solo ? 7 : 1.9)); else if (s % 2 === 0 && !(solo && s < 8)) this.chord(low, T, d * 1.8, 1); if (s % 2 === 0) bass = [low - 12, 2]; }
    if (bass) { const L = bass[1] * d * .92, g = this.env(T, .004, .5, L + .12, this.bassIn); this.osc('sawtooth', hz(bass[0] + 12), T, L + .1, this.filt('lowpass', 620, 1, g)); this.osc('triangle', hz(bass[0]), T, L + .1, g); }
    // gitara prowadząca: solo i melodia w refrenie, pentatonika molowa
    const pen = (n) => K + 24 + [0, 3, 5, 7, 10][(n % 5 + 5) % 5] + 12 * Math.floor(n / 5);
    if (solo) { const hot = b8 % 4 === 3 ? s === 0 : b8 % 2 ? s % 2 === 0 && s < 12 && Math.random() < .85 : [0, 3, 6, 8, 12].includes(s); if (hot) { M.pos = Math.max(0, Math.min(11, M.pos + rnd([-2, -1, -1, 1, 1, 2]) + (M.pos > 8 ? -1 : M.pos < 2 ? 1 : 0))); if (b8 % 4 === 3) M.pos = rnd([0, 3, 5]); this.pluck(pen(M.pos), T, b8 % 4 === 3 ? d * 13 : b8 % 2 ? d * 1.9 : d * (s === 12 ? 4 : 2.8), .5, this.solo, 2, 0, b8 % 4 === 3 || Math.random() < .3); } }
    if (chorus) { const t = M.tune[b8 % 4], k = t.indexOf(s); if (k >= 0) { const near = [low + 24, low + 31, low + 36, low + 31, low + 24]; this.pluck(near[k], T, ((t[k + 1] ?? 16) - s) * d * .95, .26, this.solo, 2, 0, k === 0); } }
    // perkusja
    const v = .85 + Math.random() * .15;
    if (fill) { if (s === 8 || s === 10 || s === 11) this.snare(T, .75 * v); else if (s > 11) this.kick(T, .6 * v, [210, 170, 140, 115][s - 12], [120, 95, 78, 62][s - 12], .28); if (s === 8 || s === 12) this.kick(T, .75, 150, 50, .2); }
    else {
      if ((chorus ? [0, 6, 8, 10] : riff ? [0, 3, 8, 11] : [0, 8, 10]).includes(s)) { this.kick(T, .8, 160, 52, .2); this.hit(T, .012, .16, 'bandpass', 3200); } if (s === 4 || s === 12) this.snare(T, v);
      if (s % 2 === 0) chorus ? this.hit(T, .22, (s % 4 ? .05 : .085) * v, 'highpass', 6200) : this.hit(T, s === 14 && b8 % 2 ? .22 : .05, (s % 4 ? .06 : .1) * v, 'highpass', 7800);
    }
    if (s === 0 && b8 === 0) { this.hit(T, 1.7, .26, 'highpass', 4300); this.hit(T, .9, .1, 'bandpass', 2600, .5); }
  }
  snare(T, v) { this.osc('triangle', 215, T, .11, this.env(T, .001, .38 * v, .11)).frequency.exponentialRampToValueAtTime(165, T + .08); this.hit(T, .17, .36 * v, 'highpass', 1700); const w = this.env(T, .001, .22 * v, .16, this.room), n = this.c.createBufferSource(); n.buffer = this.noise; n.connect(w); n.start(T, Math.random() * .7, .2); }

  tick(now = this.c.currentTime, ahead = .3) {
    if (!this.st) return; if (this.next < now - .5) this.next = now + .05;
    const d = 60 / BPM[this.st] / 4;
    while (this.next < now + ahead) { const sw = this.st === 1 && this.step % 2 ? d * .28 : 0; this[PLAY[this.st]](this.step, this.next + sw, d); this.next += d; this.step++; }
  }
}
