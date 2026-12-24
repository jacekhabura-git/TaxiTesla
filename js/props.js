// Znaki, tablice i latarnie, które można przewrócić. Po odjechaniu służby ustawiają je z powrotem.
import * as THREE from '../vendor/three.module.min.js';
const M = new THREE.Matrix4(), R = new THREE.Matrix4(), Y = new THREE.Matrix4(), S = new THREE.Matrix4(), AX = new THREE.Vector3();

export class Props {
  constructor() { this.g = new Map(); this.active = []; this.all = []; }
  // parts: [{ mesh, i }] (instancja) albo [{ obj }] (zwykły obiekt); hide: instancje znikające po przewróceniu
  add(p) { p.parts = p.parts || []; p.hide = p.hide || []; p.down = false; this.all.push(p); const k = Math.floor(p.x / 40) * 100003 + Math.floor(p.z / 40); if (!this.g.has(k)) this.g.set(k, []); this.g.get(k).push(p); return p; }
  pose(p, ang) {
    M.makeTranslation(p.x, 0, p.z).multiply(R.makeRotationAxis(AX.set(p.dz || 0, 0, -(p.dx || 0)).normalize(), ang)).multiply(Y.makeRotationY(p.yaw)).multiply(S.makeScale(p.sx || 1, 1, 1));
    if (!ang) M.makeTranslation(p.x, 0, p.z).multiply(Y).multiply(S);
    for (const q of p.parts) if (q.mesh) { q.mesh.setMatrixAt(q.i, M); q.mesh.instanceMatrix.needsUpdate = true; } else { q.obj.matrix.copy(M); q.obj.matrixWorldNeedsUpdate = true; }
    for (const q of p.hide) { q.mesh.setMatrixAt(q.i, ang ? S.makeScale(0, 0, 0) : M); q.mesh.instanceMatrix.needsUpdate = true; }
  }
  update(dt, P, onHit) {
    if (P.speed > 1.2) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of this.g.get((Math.floor(P.x / 40) + i) * 100003 + Math.floor(P.z / 40) + j) || []) {
      if (p.down) continue; const dx = p.x - P.x, dz = p.z - P.z, f = dx * P.tx + dz * P.tz, l = dx * -P.tz + dz * P.tx, w = p.w || 0, along = Math.abs(Math.cos(p.yaw) * -P.tz - Math.sin(p.yaw) * P.tx);
      if (Math.abs(f) > P.len / 2 + .15 + w * (1 - along) || Math.abs(l) > P.hw + .1 + w * along) continue;
      const s = P.speed; Object.assign(p, { down: true, t: 0, dx: P.vx / s, dz: P.vz / s, spd: 2.2 + s * .16 }); this.active.push(p); onHit(p, s);
    }
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i]; p.t += dt;
      if (p.t < 2) { const a = Math.min(1.5, (p.t * p.spd) ** 1.6 * .8), b = a >= 1.5 ? Math.max(0, .09 * Math.sin((p.t * 9) % Math.PI) * (1 - p.t / 2)) : 0; this.pose(p, Math.max(.001, a - b)); }
      else if (p.t > 25 && Math.hypot(p.x - P.x, p.z - P.z) > 170) { p.down = false; this.pose(p, 0); this.active.splice(i, 1); }
    }
  }
}

// Tarcze znaków drogowych rysowane w kodzie
export function signFace(kind, font) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (kind === 'cross') { g.fillStyle = '#1857a8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 112); g.lineTo(12, 112); g.fill(); g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(65, 47, 6, 0, 7); g.fill(); g.beginPath(); g.moveTo(64, 58); g.lineTo(62, 78); g.lineTo(74, 98); g.moveTo(62, 78); g.lineTo(50, 98); g.moveTo(64, 62); g.lineTo(78, 72); g.moveTo(64, 62); g.lineTo(50, 74); g.stroke(); }
  else if (kind === 'mpk') { g.fillStyle = '#1c5fb0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = `800 58px ${font}`; g.fillText('MPK', 64, 46); g.fillRect(22, 78, 84, 28); g.fillStyle = '#1c5fb0'; for (let i = 0; i < 4; i++) g.fillRect(28 + i * 19, 83, 14, 11); }
  else { g.fillStyle = '#c91820'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 47, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `800 62px ${font}`; g.fillText(kind, 64, 68); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
