// Pogoda: przebieg zmian, przyczepność i opady. Logika działa też w Node (testy), rysowanie dostaje THREE z zewnątrz.
// cloud = zachmurzenie, gloom = jak ciemno (zapala światła), near/far = widoczność w metrach, rain/snow = opad, wet = docelowa mokra nawierzchnia, wind = porywy
export const KINDS = {
  slonce: { name: 'słońce', cloud: 0, gloom: 0, near: 160, far: 720, rain: 0, snow: 0, wet: 0, cover: 0, wind: 0, next: { chmury: 6, mgla: 1 }, msg: 'Przejaśnia się. Droga powoli schnie.' },
  chmury: { name: 'chmury', cloud: .75, gloom: .08, near: 120, far: 660, rain: 0, snow: 0, wet: 0, cover: 0, wind: 0, next: { slonce: 3, deszcz: 4, snieg: 2, mgla: 1 }, msg: 'Zbierają się chmury.' },
  deszcz: { name: 'deszcz', cloud: .95, gloom: .3, near: 35, far: 430, rain: .6, snow: 0, wet: .8, cover: 0, wind: .15, next: { chmury: 4, burza: 3, slonce: 1 }, msg: 'Pada deszcz. Droga robi się śliska, hamuj wcześniej.' },
  burza: { name: 'burza', cloud: 1, gloom: .5, near: 20, far: 330, rain: 1, snow: 0, wet: 1, cover: 0, wind: 1, next: { deszcz: 4, chmury: 2 }, msg: 'Burza! Wiatr spycha auto, a przy dużej prędkości koła płyną po wodzie.' },
  mgla: { name: 'mgła', cloud: .7, gloom: .3, near: 1, far: 58, rain: 0, snow: 0, wet: .25, cover: 0, wind: 0, next: { slonce: 3, chmury: 3 }, msg: 'Gęsta mgła. Widać na kilkadziesiąt metrów, jedź powoli.' },
  snieg: { name: 'śnieg', cloud: .95, gloom: .25, near: 15, far: 300, rain: 0, snow: 1, wet: .3, cover: 1, wind: .25, next: { chmury: 3, slonce: 2 }, msg: 'Sypie śnieg. Hamujesz dużo dłużej, a auto łatwo wpada w poślizg.' },
};
export const MODES = ['auto', ...Object.keys(KINDS)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt / t));

// Przyczepność: 1 to sucha droga. Woda działa mocniej przy dużej prędkości (aquaplaning).
export const gripOf = (wet, cover, v = 0) => clamp(1 - .4 * wet - .52 * cover - .2 * Math.max(0, wet - .3) * (1 - cover) * clamp((Math.abs(v) - 18) / 12, 0, 1), .36, 1);

export class Weather {
  constructor(rnd = Math.random) { this.rnd = rnd; this.mode = 'auto'; this.left = 70; this.t = 0; this.flash = 0; this.bolt = 9; this.gust = 0; this.lift = 0; this.set('slonce', true); }
  get k() { return KINDS[this.kind]; }
  set(kind, now = false) { this.kind = kind; if (now) { const k = this.k; Object.assign(this, { cloud: k.cloud, gloom: k.gloom, near: k.near, far: k.far, rain: k.rain, snow: k.snow, wet: k.wet, cover: k.cover, wind: k.wind }); } }
  setMode(m) { this.mode = MODES.includes(m) ? m : 'auto'; if (this.mode !== 'auto' && this.mode !== this.kind) { this.set(this.mode); return true; } if (this.mode === 'auto') this.left = Math.min(this.left, 40); return false; }
  advance() { const n = Object.entries(this.k.next); let r = this.rnd() * n.reduce((a, [, w]) => a + w, 0), i = 0; while (i < n.length - 1 && (r -= n[i][1]) > 0) i++; this.set(n[i][0]); this.left = 90 + this.rnd() * 100; }
  grip(v) { return gripOf(this.wet, this.cover, v); }
  // run = czy płynie czas gry; zwraca true, gdy pogoda właśnie się zmieniła
  update(dt, run = true) {
    let changed = false; this.t += dt; if (run && this.mode === 'auto' && (this.left -= dt) <= 0) { this.advance(); changed = true; }
    const k = this.k; for (const p of ['cloud', 'gloom', 'near', 'far', 'rain', 'snow', 'wind']) this[p] = ease(this[p], k[p], dt, 6);
    this.cover = ease(this.cover, k.cover, dt, k.cover > this.cover ? 22 : 30);
    this.wet = ease(this.wet, Math.max(k.wet, Math.min(.8, this.cover * (1 - k.cover) * 1.6)), dt, k.wet > this.wet ? 9 : 32); // śnieg topnieje i zostawia wodę
    this.gust = this.wind * (Math.sin(this.t * .7) * .6 + Math.sin(this.t * 1.9 + 1) * .4);
    this.vis = this.far * (this.far < 200 ? 1 + .16 * Math.sin(this.t * .21) + .08 * Math.sin(this.t * .53) : 1); // mgła raz gęstnieje, raz rzednie
    this.thunder = false; this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.kind === 'burza' && this.wind > .5 && (this.bolt -= dt) <= 0) { this.bolt = 9 + this.rnd() * 13; this.flash = 1; this.thunder = true; }
    return changed;
  }
  state() { return { kind: this.kind, left: this.left, wet: this.wet, cover: this.cover }; }
  load(s) { if (!s || !KINDS[s.kind]) return; this.set(s.kind, true); for (const p of ['left', 'wet', 'cover']) if (Number.isFinite(s[p])) this[p] = p === 'left' ? clamp(s[p], 5, 200) : clamp(s[p], 0, 1); }
}

// --- wygląd ---------------------------------------------------------------------
const NOISE = `float wxh(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);} float wxn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wxh(i),wxh(i+vec2(1,0)),f.x),mix(wxh(i+vec2(0,1)),wxh(i+vec2(1,1)),f.x),f.y);}`;
// Śnieg na wszystkim, co patrzy w górę, oraz mokry, lśniący asfalt
export function coat(objects, u) {
  const seen = new Set();
  for (const o of objects) o.traverse((q) => { for (const m of [q.material].flat()) {
    if (!m || seen.has(m) || !(m.isMeshLambertMaterial || m.isMeshStandardMaterial) || m.name === 'water') continue; seen.add(m);
    const g = m.userData?.ground, hard = g && [-7, -6, -5, -4].includes(m.userData.order), k = { value: [g ? (m.userData.order >= -5 ? .5 : hard ? .8 : 1) : .9, hard ? 1 : 0] };
    const patch = m.userData?.patch; m.onBeforeCompile = (s) => {
      patch?.(s);
      Object.assign(s.uniforms, u, { wxK: k });
      s.vertexShader = 'varying vec3 wxP; varying vec3 wxN;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.); vec3 n=objectNormal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
        #endif
        wxP=(modelMatrix*q).xyz; wxN=mat3(modelMatrix)*n; }`);
      s.fragmentShader = `varying vec3 wxP; varying vec3 wxN; uniform float wxWet,wxCover; uniform vec3 wxSky; uniform vec2 wxK;\n${NOISE}\n` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        float wxS=0.; if(wxCover>.01){ float n=wxn(wxP.xz*.35)*.6+wxn(wxP.xz*1.7)*.4; wxS=smoothstep(.3,.75,normalize(wxN).y)*wxK.x*smoothstep(1.-wxCover*1.15,1.35-wxCover*1.15,n*.5+.35+wxCover*.15); }
        diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.38*wxWet*wxK.y),vec3(1.,1.03,1.07),wxS);`)
        .replace('#include <opaque_fragment>', `if(wxWet*wxK.y>.01){ vec3 v=normalize(cameraPosition-wxP); float f=pow(1.-max(v.y,0.),4.),p=smoothstep(.55,.72,wxn(wxP.xz*.16)*.7+wxn(wxP.xz*.6)*.3); outgoingLight=mix(outgoingLight,wxSky,clamp(wxWet*(1.-wxS)*(f*.5+p*(.12+f*.4)),0.,.85)); }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => (patch ? 'wx-car' : 'wx'); m.needsUpdate = true;
  } });
}

// Krople i płatki: wąskie prostokąty zawijane w pudełku wokół kamery
export class Fall {
  constructor(THREE, scene, n, snow) {
    const B = new Float32Array(n * 12), C = new Float32Array(n * 8), I = []; for (let i = 0; i < n; i++) { const b = [Math.random(), Math.random(), Math.random()]; for (let j = 0; j < 4; j++) { B.set(b, i * 12 + j * 3); C.set([j & 1, j >> 1], i * 8 + j * 2); } const q = i * 4; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(B, 3)); g.setAttribute('corner', new THREE.BufferAttribute(C, 2)); g.setIndex(I); this.n = n; this.snow = snow;
    this.u = { off: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3() }, col: { value: new THREE.Color() }, a: { value: 0 }, t: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: snow ? { SNOW: 1 } : {},
      vertexShader: `attribute vec2 corner; uniform vec3 off,vel; uniform float t; varying vec2 q; varying float fade; const vec3 box=vec3(44.,24.,44.);
        void main(){ q=corner*2.-1.; vec3 p=mod(position*box+off-cameraPosition,box)-box*.5;
        #ifdef SNOW
          p.x+=sin(t*1.3+position.z*40.)*.35; p.z+=cos(t*1.1+position.x*40.)*.35; vec4 v=viewMatrix*vec4(p+cameraPosition,1.); v.xy+=q*(.022+.022*position.y);
        #else
          vec3 d=vel*.032, s=normalize(cross(d,p)+1e-4); vec4 v=viewMatrix*vec4(p+cameraPosition+d*q.y*.5+s*q.x*.014,1.);
        #endif
        fade=smoothstep(22.,14.,length(p.xz))*smoothstep(1.2,3.,length(p)); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform vec3 col; uniform float a; varying vec2 q; varying float fade;
        void main(){
        #ifdef SNOW
          float k=smoothstep(1.,.35,length(q));
        #else
          float k=(1.-abs(q.x))*(1.-q.y*q.y);
        #endif
        gl_FragColor=vec4(col,k*a*fade);
        #include <colorspace_fragment>
        }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false; scene.add(this.mesh);
  }
  update(dt, w, P, col) {
    const k = this.snow ? w.snow : w.rain; this.mesh.visible = k > .02; if (!this.mesh.visible) return;
    this.mesh.geometry.setDrawRange(0, Math.ceil(this.n * Math.min(1, k)) * 6); const o = this.u.off.value, wx = (this.snow ? 1.2 : 2) + w.gust * 5, vy = this.snow ? -2.6 : -21;
    o.x += wx * dt; o.y += vy * dt; o.z += .8 * dt; o.x %= 44 * 4; o.y %= 24 * 4; o.z %= 44 * 4; this.u.t.value = (this.u.t.value + dt) % 6283; this.u.vel.value.set(wx - P.vx * .55, vy, .8 - P.vz * .55); // smugi pochylają się w pędzie
    this.u.col.value.copy(col).lerp(this.white ||= col.clone().set('#ffffff'), this.snow ? .75 : .45); this.u.a.value = this.snow ? .9 : .52;
  }
}
