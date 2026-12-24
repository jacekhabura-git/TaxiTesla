// Radio: muzyka generowana na żywo, bez plików. Stacje: 1 = relaks, 2 = techno.
export const STATIONS = ['wyłączone', 'Planty FM, relaks', 'Nowa Huta Techno'];
const hz = (m) => 440 * 2 ** ((m - 69) / 12), rnd = (a) => a[Math.random() * a.length | 0];

export class Radio {
  constructor(c, out) {
    this.c = c; this.st = 0; this.next = 0; this.step = 0;
    this.bus = c.createGain(); this.bus.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 12; comp.attack.value = .001; comp.release.value = .12; this.bus.connect(comp); comp.connect(out);
    this.pump = c.createGain(); this.pump.connect(this.bus); // tłumienie w rytm stopy
    const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain(); d.delayTime.value = .346; fb.gain.value = .42; wet.gain.value = .5; this.send = c.createGain(); this.send.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.bus); this.delay = d;
    const n = c.sampleRate, b = this.noise = c.createBuffer(1, n, n), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
  }
  set(st) { this.st = st; this.step = 0; this.next = this.c.currentTime + .1; this.bus.gain.setTargetAtTime(st ? (st === 1 ? .32 : .42) : 0, this.c.currentTime, .08); this.delay.delayTime.value = st === 1 ? .405 : 60 / 132 * .75; this.motif = null; }
  duck(q) { this.bus.gain.setTargetAtTime(q || !this.st ? 0 : this.st === 1 ? .32 : .42, this.c.currentTime, .1); }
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
    const s = i % 16, bar = Math.floor(i / 16), ph = bar % 32, root = [33, 33, 36, 31][Math.floor(bar / 8) % 4], brk = ph >= 24 && ph < 28, build = ph >= 28, K = !brk && !(build && ph === 31 && s >= 8);
    if (s % 4 === 0 && K) { this.kick(T, .95, 165, 47, .27); this.hit(T, .012, .16, 'highpass', 2600); this.pump.gain.cancelScheduledValues(T); this.pump.gain.setValueAtTime(.18, T); this.pump.gain.linearRampToValueAtTime(1, T + d * 3); } else if (brk && s === 0) this.pump.gain.setValueAtTime(1, T);
    if (s % 4 === 2 && ph >= 2 && !brk) this.hit(T, .12, .15, 'highpass', 7600); if (ph >= 8 && !brk) this.hit(T, .03, s % 2 ? .045 : .07, 'highpass', 9500); if ((s === 4 || s === 12) && ph >= 4 && !brk) { this.hit(T, .19, .24, 'bandpass', 1450, .8); this.hit(T + .012, .1, .12, 'bandpass', 1900, .8); }
    if (!brk && s % 4) { const g = this.env(T, .003, .3, d * 1.05, this.pump), l = this.filt('lowpass', 230 + 170 * Math.sin(bar * .5) ** 2 + (s % 4 === 2 ? 120 : 0), 5, g); this.osc('sawtooth', hz(root), T, d, l); }
    if (ph >= 6) { // kwaśna linia z otwierającym się filtrem
      if (bar % 8 === 0 && s === 0 || !this.motif) this.motif = Array.from({ length: 16 }, () => (Math.random() < .68 ? rnd([0, 0, 12, 3, 7, 10, 15, 12]) : null));
      const m = this.motif[s]; if (m !== null) { const sw = brk ? (ph - 24 + s / 16) / 4 : build ? 1 : .5 - .5 * Math.cos(bar / 16 * Math.PI * 2), g = this.env(T, .003, .13, d * 1.5, this.pump), l = this.filt('lowpass', 420 + sw * 2700, 11, g); l.frequency.setTargetAtTime(260 + sw * 500, T, .06); this.osc('sawtooth', hz(root + 24 + m), T, d * 1.5, l); if (s % 3 === 0) l.connect(this.send); }
    }
    if ((brk || ph >= 16) && [0, 3, 6, 11].includes(s)) for (const m of [0, 3, 7, 10]) { const g = this.env(T, .005, brk ? .055 : .035, .26, this.pump), l = this.filt('lowpass', 1900, 1, g); this.osc('sawtooth', hz(root + 36 + m), T, .26, l, m); if (s === 11) l.connect(this.send); }
    if (build && s % (ph === 31 ? 1 : ph === 30 ? 2 : 4) === 0) this.hit(T, .09, .05 + (ph - 28) * .035, 'bandpass', 1800 + (ph - 28) * 500);
  }
  tick(now = this.c.currentTime, ahead = .3) {
    if (!this.st) return; if (this.next < now - .5) this.next = now + .05;
    const d = 60 / (this.st === 1 ? 74 : 132) / 4;
    while (this.next < now + ahead) { const sw = this.st === 1 && this.step % 2 ? d * .28 : 0; this[this.st === 1 ? 'relax' : 'techno'](this.step, this.next + sw, d); this.next += d; this.step++; }
  }
}
