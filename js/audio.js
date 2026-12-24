// Dźwięk syntezowany w przeglądarce: silnik elektryczny, opony, klakson, sygnały i spokojne radio.
export class Audio {
  constructor() { this.on = true; this.radio = false; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C(), m = this.m = c.createGain(); m.gain.value = this.on ? .6 : 0; m.connect(c.destination);
    const osc = (t, f, g) => { const o = c.createOscillator(), k = c.createGain(); o.type = t; o.frequency.value = f; k.gain.value = g; o.connect(k); k.connect(m); o.start(); return [o, k]; };
    this.e1 = osc('sine', 120, 0); this.e2 = osc('triangle', 240, 0);
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = (freq, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(m); s.start(); return [f, g]; };
    this.road = noise(300, .6); this.skid = noise(1500, 4); this.buf = b;
  }
  tone(f, t = .15, g = .15, type = 'sine', at = 0, slide) { if (!this.c) return; const c = this.c, o = c.createOscillator(), k = c.createGain(), T = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, T); if (slide) o.frequency.exponentialRampToValueAtTime(slide, T + t); k.gain.setValueAtTime(0, T); k.gain.linearRampToValueAtTime(g, T + .012); k.gain.exponentialRampToValueAtTime(.0008, T + t); o.connect(k); k.connect(this.m); o.start(T); o.stop(T + t + .02); }
  thud(v) { if (!this.c) return; this.tone(90, .25, Math.min(.5, .1 + v * .04), 'triangle', 0, 38); const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.buf; g.gain.setValueAtTime(Math.min(.35, v * .03), this.c.currentTime); g.gain.exponentialRampToValueAtTime(.001, this.c.currentTime + .22); s.connect(g); g.connect(this.m); s.start(0, Math.random(), .25); }
  horn() { for (const f of [392, 494]) this.tone(f, .45, .16, 'sawtooth'); }
  ok() { [523, 659, 784].forEach((f, i) => this.tone(f, .22, .13, 'sine', i * .09)); }
  cash() { [784, 988, 1319, 1568].forEach((f, i) => this.tone(f, .28, .11, 'triangle', i * .07)); }
  bad() { this.tone(330, .2, .16, 'square', 0, 200); this.tone(220, .3, .14, 'square', .16, 150); }
  tick() { this.tone(1100, .03, .05, 'square'); }
  mute(on) { this.on = on; if (this.m) this.m.gain.value = on ? .6 : 0; }
  update(v, load, slip, quiet) {
    if (!this.c) return; const t = this.c.currentTime, set = (p, x) => p.setTargetAtTime(x, t, .06), k = quiet ? 0 : 1;
    set(this.e1[0].frequency, 90 + v * 26); set(this.e2[0].frequency, 180 + v * 52.5); set(this.e1[1].gain, k * (.012 + Math.min(.05, v * .002) + load * .03) * Math.min(1, v)); set(this.e2[1].gain, k * (Math.min(.012, v * .0006) + load * .008) * Math.min(1, v));
    set(this.road[1].gain, k * Math.min(.16, v * .006)); set(this.road[0].frequency, 180 + v * 22); set(this.skid[1].gain, k * Math.min(.2, Math.max(0, slip - 1.6) * .06));
    if (this.radio && !quiet && t > (this.next || 0) - .2) { // proste, generowane akordy
      const T0 = Math.max(this.next || 0, t + .05) - t, ch = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [261.6, 329.6, 392, 493.9], [196, 246.9, 293.7, 392]][(this.bar = (this.bar || 0) + 1) % 4];
      ch.forEach((f) => this.tone(f, 2.3, .028, 'triangle', T0)); this.tone(ch[0] / 2, 1, .08, 'sine', T0); this.tone(ch[0] / 2, .5, .06, 'sine', T0 + 1.4);
      const sc = [440, 523.3, 587.3, 659.3, 784, 880]; for (let i = 0; i < 8; i++) if (Math.random() < .5) this.tone(sc[Math.random() * 6 | 0], .5, .03, 'sine', T0 + i * .3);
      for (let i = 0; i < 4; i++) { this.tone(i % 2 ? 190 : 62, .12, i % 2 ? .035 : .1, i % 2 ? 'triangle' : 'sine', T0 + i * .6, i % 2 ? 120 : 40); } this.next = t + T0 + 2.4;
    }
  }
}
