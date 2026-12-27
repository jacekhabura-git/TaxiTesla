// Fizyka Tesli gracza: prosty model z poślizgiem bocznym, odzyskiem energii i kolizjami.
import { onRoad, nearest, riverDist, off } from './roads.js';
import { BOUNDS } from './map.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Player {
  constructor() { Object.assign(this, { x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, speed: 0, v: 0, tx: 0, tz: 1, battery: 100, damage: 0, odo: 0, power: 1, cap: 1, comfortK: 1, slip: 0, acc: 0, lat: 0, reverse: false, braking: false, len: 4.7, hw: .95, wb: 2.85, top: 44, pedal: 0, pull: 0, wx: null, mu: 1, ev: true }); }
  place(x, z, h) { Object.assign(this, { x, z, h, vx: 0, vz: 0, v: 0, steer: 0, speed: 0, tx: Math.sin(h), tz: Math.cos(h) }); }
  resetToRoad() { const n = nearest(this.x, this.z, true), p0 = off(n.e, n.s, 0), d = p0.tx * this.tx + p0.tz * this.tz >= 0 ? 1 : -1, s = clamp(n.s, n.e.trimA + 8, n.e.len - n.e.trimB - 8), p = off(n.e, s, d * (n.e.half / 2)); this.place(p.x, p.z, Math.atan2(p.tx * d, p.tz * d)); }
  circles = () => [-1, 0, 1].map((k) => { const o = k * (this.len / 2 - this.hw); return [this.x + this.tx * o, this.z + this.tz * o, this.hw]; });
  update(dt, inp, world, traffic, hit) {
    const fx = Math.sin(this.h), fz = Math.cos(this.h); let vf = this.vx * fx + this.vz * fz, vl = this.vx * -fz + this.vz * fx; const v0 = vf;
    const road = onRoad(this.x, this.z, 3.4), paved = road || this.paved, empty = this.battery <= 0, mu = this.mu = this.wx ? this.wx.grip(vf) : 1, firm = paved ? mu : Math.max(.3, mu - (1 - mu) * .3); // na mokrej trawie jest jeszcze gorzej
    const top = empty ? 5.5 : this.top * (1 - this.damage * .0045), pw = 6.6 * this.power * (1 - this.damage * .0045) * (empty ? .4 : 1);
    this.braking = false; let a = 0;
    this.pedal = inp.brake > 0 ? Math.min(1, this.pedal + dt * 2.6) : 0; // krótkie dotknięcie hamuje łagodnie, przytrzymanie mocno
    if (inp.gas > 0) { if (vf < -.3) { a += 12; this.braking = true; } else a += Math.min(inp.gas * pw, firm < .99 ? 9.5 * firm : 99) * Math.max(0, 1 - Math.pow(Math.max(0, vf) / top, 1.7)); }
    if (inp.brake > 0) { if (vf > .4) { a -= (inp.auto ? 12.5 : 11 + 9 * this.pedal) * inp.brake * firm; this.braking = true; } else if (vf > -8) a -= 4.2 * inp.brake; }
    if (!inp.gas && !inp.brake) { const rg = clamp(Math.abs(vf) * .5, 0, 2.3); a -= Math.sign(vf) * rg; if (Math.abs(vf) < .25) vf = 0; }
    if (inp.hand) { a -= Math.sign(vf) * 5.5 * firm; this.braking = true; }
    a -= vf * Math.abs(vf) * .0012; if (!paved) a -= clamp(vf, -1, 1) * clamp(Math.abs(vf) * .22, .4, 4.5);
    vf += a * dt; if (inp.hand && Math.abs(vf) < .3) vf = 0;
    const maxS = inp.auto ? .56 / (1 + Math.max(0, Math.abs(vf) - 4) * .075) : .5 / (1 + Math.max(0, Math.abs(vf) - 3) * .125), want = inp.steer * maxS, rate = inp.auto ? 2.6 : (Math.abs(want) > Math.abs(this.steer) || want * this.steer < 0 ? .85 : 1.9) / (1 + Math.abs(vf) * .03); this.steer += clamp(want - this.steer, -rate * dt, rate * dt); const pull = Math.max(0, this.damage - 30) * .00026 * clamp(this.pull, -1, 1) / (1 + Math.abs(vf) * .06); // pogięte zawieszenie ściąga w stronę uderzenia
    let yaw = -vf * Math.tan(this.steer + pull) / this.wb; if (mu < .99) { const m = 24 * firm / Math.max(3, Math.abs(vf)); yaw = clamp(yaw, -m, m); } // śliska droga: przód wyjeżdża z zakrętu
    this.h += yaw * dt * (inp.hand ? 1.35 : 1);
    const grip = (inp.hand ? 2.2 : paved ? 9.5 : 5) * (firm < .99 ? firm * firm * (inp.brake > .5 && !inp.auto ? .75 : 1) : 1); 
    // obrót nadwozia zostawia część prędkości z boku, przyczepność ją wygasza
    const nfx = Math.sin(this.h), nfz = Math.cos(this.h), wx = fx * vf - fz * vl, wz = fz * vf + fx * vl; let nf = wx * nfx + wz * nfz, nl = wx * -nfz + wz * nfx; nl *= Math.exp(-grip * dt); if (!inp.hand) nf = Math.sign(nf || 1) * Math.min(Math.abs(vf), Math.hypot(nf, nl) + Math.abs(vf) * .02 + .05);
    this.vx = nfx * nf - nfz * nl; this.vz = nfz * nf + nfx * nl; this.tx = nfx; this.tz = nfz; this.slip = Math.abs(nl);
    if (this.wx && this.speed > 4) { const g = this.wx.gust * dt * Math.min(1, this.speed / 18) * (this.h2 > 1.8 ? 2.1 : 1.2); this.vx += g; this.vz += g * .4; } // wysokie auta wiatr spycha mocniej
    const ox = this.x, oz = this.z; this.x += this.vx * dt; this.z += this.vz * dt;
    for (let k = 0; k < 2; k++) for (const [x, z, r] of this.circles()) { const c = world.colliders.hit(x, z, r); if (!c) continue; this.x += c.nx * c.depth; this.z += c.nz * c.depth; const vn = this.vx * c.nx + this.vz * c.nz; if (vn < 0) { this.vx -= vn * c.nx * 1.25; this.vz -= vn * c.nz * 1.25; hit('wall', -vn, null, { x: x - c.nx * r, z: z - c.nz * r, nx: c.nx, nz: c.nz }); } }
    if (riverDist(this.x, this.z) < .5 && !onRoad(this.x, this.z, 3)) { this.x = ox; this.z = oz; const s = Math.hypot(this.vx, this.vz); this.vx *= -.3; this.vz *= -.3; if (s > 1) hit('river', s); }
    this.x = clamp(this.x, BOUNDS.x0, BOUNDS.x1); this.z = clamp(this.z, BOUNDS.z0, BOUNDS.z1);
    traffic.collide(this, this.circles, hit);
    this.v = this.vx * nfx + this.vz * nfz; this.speed = Math.hypot(this.vx, this.vz); this.reverse = this.v < -.3;
    this.acc += ((this.v - v0) / dt - this.acc) * Math.min(1, dt * 8); this.lat = yaw * this.v; this.odo += this.speed * dt; this.road = road;
    if (this.speed > .5) this.battery = clamp(this.battery - this.speed * dt * (.0068 + this.speed * .00016) / this.cap + (this.ev && a < 0 && !this.braking && this.v > 2 ? dt * .035 : 0), 0, 100);
  }
}
