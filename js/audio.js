// Dźwięk syntezowany w przeglądarce: silnik elektryczny, opony, klakson i sygnały. Muzyka jest w radio.js.
import { Radio } from './radio.js';
export class Audio {
  constructor() { this.on = true; this.station = 0; }
  tune(n) { this.station = n; this.r?.set(n); }
  start() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C(), m = this.m = c.createGain(); m.gain.value = this.on ? .6 : 0; m.connect(c.destination);
    const osc = (t, f, g) => { const o = c.createOscillator(), k = c.createGain(); o.type = t; o.frequency.value = f; k.gain.value = g; o.connect(k); k.connect(m); o.start(); return [o, k]; };
    this.e1 = osc('sine', 120, 0); this.e2 = osc('triangle', 240, 0);
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = (freq, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(m); s.start(); return [f, g]; };
    this.road = noise(300, .6); this.skid = noise(1500, 4); this.rain = noise(2600, .35); this.wind = noise(420, .9); this.buf = b;
    this.r = new Radio(c, m); this.r.set(this.station);
  }
  tone(f, t = .15, g = .15, type = 'sine', at = 0, slide) { if (!this.c) return; const c = this.c, o = c.createOscillator(), k = c.createGain(), T = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, T); if (slide) o.frequency.exponentialRampToValueAtTime(slide, T + t); k.gain.setValueAtTime(0, T); k.gain.linearRampToValueAtTime(g, T + .012); k.gain.exponentialRampToValueAtTime(.0008, T + t); o.connect(k); k.connect(this.m); o.start(T); o.stop(T + t + .02); }
  thud(v) { if (!this.c) return; this.tone(90, .25, Math.min(.5, .1 + v * .04), 'triangle', 0, 38); const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.buf; g.gain.setValueAtTime(Math.min(.35, v * .03), this.c.currentTime); g.gain.exponentialRampToValueAtTime(.001, this.c.currentTime + .22); s.connect(g); g.connect(this.m); s.start(0, Math.random(), .25); }
  thunder() { if (!this.c) return; const c = this.c, T = c.currentTime + .5, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(420, T); f.frequency.exponentialRampToValueAtTime(70, T + 2.6); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(.5, T + .06); g.gain.exponentialRampToValueAtTime(.12, T + .7); g.gain.exponentialRampToValueAtTime(.001, T + 3); s.connect(f); f.connect(g); g.connect(this.m); s.start(T); s.stop(T + 3.1); }
  horn() { for (const f of [392, 494]) this.tone(f, .45, .16, 'sawtooth'); }
  beep() { this.tone(520, .28, .07, 'sawtooth'); this.tone(415, .28, .05, 'sawtooth'); }
  clang(v) { this.thud(v); for (const f of [1240, 1910, 2730]) this.tone(f, .5, .05, 'triangle'); }
  ok() { [523, 659, 784].forEach((f, i) => this.tone(f, .22, .13, 'sine', i * .09)); }
  cash() { [784, 988, 1319, 1568].forEach((f, i) => this.tone(f, .28, .11, 'triangle', i * .07)); }
  bad() { this.tone(330, .2, .16, 'square', 0, 200); this.tone(220, .3, .14, 'square', .16, 150); }
  tick() { this.tone(1100, .03, .05, 'square'); }
  mute(on) { this.on = on; if (this.m) this.m.gain.value = on ? .6 : 0; }
  update(v, load, slip, quiet, w) {
    if (!this.c) return; const t = this.c.currentTime, set = (p, x) => p.setTargetAtTime(x, t, .06), k = quiet ? 0 : 1;
    set(this.e1[0].frequency, 90 + v * 26); set(this.e2[0].frequency, 180 + v * 52.5); set(this.e1[1].gain, k * (.012 + Math.min(.05, v * .002) + load * .03) * Math.min(1, v)); set(this.e2[1].gain, k * (Math.min(.012, v * .0006) + load * .008) * Math.min(1, v));
    set(this.road[1].gain, k * Math.min(.16, v * .006)); set(this.road[0].frequency, 180 + v * 22); set(this.skid[1].gain, k * Math.min(.2, Math.max(0, slip - 1.6) * .06) * (w ? 1 - w.cover * .85 - w.wet * (1 - w.cover) * .4 : 1)); if (w) { set(this.rain[1].gain, k * w.rain * .1); set(this.wind[1].gain, k * (w.wind * .07 + Math.abs(w.gust) * .06)); }
    if (this.r) { if (this.q !== quiet) { this.q = quiet; this.r.duck(quiet); } if (!quiet) this.r.tick(); }
  }
}
