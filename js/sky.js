// Niebo, słońce i pora dnia.
import * as THREE from '../vendor/three.module.min.js';
const C = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t;
// godzina, zenit, horyzont, słońce, siła słońca, otoczenie, noc
const KEYS = [[0, '#07101f', '#1a2a42', '#8fa9d8', .35, .55, 1], [4.6, '#0d1a33', '#33415c', '#9db2dc', .35, .6, 1], [6, '#4a78ad', '#f0b98c', '#ffb27a', 1.5, 1.2, .45], [7.6, '#3f86c8', '#cfe0ea', '#ffe2b8', 2.8, 1.7, 0], [12, '#2f7cc7', '#c3dded', '#fff4df', 3.4, 1.9, 0], [16.5, '#3a80bf', '#dbe0dc', '#ffe3b0', 3, 1.75, 0], [18.6, '#48629a', '#f3a66e', '#ff9a56', 1.9, 1.2, .35], [20, '#16233f', '#4a4460', '#9aa6d6', .45, .65, .95], [24, '#07101f', '#1a2a42', '#8fa9d8', .35, .55, 1]];

export class Sky {
  grey = new THREE.Color();
  constructor(scene, renderer, shadows) {
    this.scene = scene; this.exposure = renderer.toneMappingExposure;
    this.u = { top: { value: C('#2f7cc7') }, bot: { value: C('#c3dded') }, sun: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: C('#fff') }, night: { value: 0 }, time: { value: 0 }, cov: { value: 0 }, dark: { value: 1 }, mist: { value: 0 } }; this.wx = { cloud: 0, gloom: 0, near: 160, far: 720, flash: 0 }; this.reach = 1; // wx: pogoda, reach: zasięg widoku w trybie oszczędnym
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*100.,1.); gl_Position=p; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,bot,sun,sc; uniform float night,time,cov,dark,mist;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(bot,top,pow(y,.55)); float s=max(dot(v,sun),0.); c+=sc*(1.-cov)*(pow(s,900.)*3.+pow(s,24.)*.22+pow(s,5.)*.08);
          if(v.y>.015){ vec2 q=v.xz/(v.y+.12)*1.6+time*.004; float f=n(q)*.5+n(q*2.1)*.28+n(q*4.3)*.15+n(q*9.)*.07; float k=smoothstep(.5-cov*.45,.78-cov*.3,f)*smoothstep(.015,.2,v.y); c=mix(c,mix(vec3(1.),sc,.25)*mix(1.,.16,night)*(.82+.3*f)*mix(vec3(1.),bot*1.15,cov)*dark,k*.8*(1.-mist));
            float st=step(.9975,h(floor(v.xz/(v.y+.3)*170.))); c+=st*night*(1.-k)*.8; }
          gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`.replace(/gl_FragColor=vec4\(c,1\.\); #include/, 'gl_FragColor=vec4(c,1.);\n#include') }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -100; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = shadows; const s = this.sun.shadow; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 420 }); s.bias = -.0006; s.normalBias = .06; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#dcebf7', '#a39f88', 1.8); scene.add(this.hemi); scene.fog = new THREE.Fog('#c3dded', 160, 720);
    // odbicia: jednorazowo zapieczone dzienne niebo z ciemnym gruntem
    const es = new THREE.Scene(), dome = this.dome.clone(); es.add(dome); const g = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({ color: '#6e7069' })); es.add(g); this.set(10.5);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .02, .1, 200).texture; pm.dispose();
  }
  // three.js nakłada mgłę po mapowaniu tonów (NeutralToneMapping), więc jej kolor przeliczamy tak samo jak niebo
  toned(c) { c.multiplyScalar(this.exposure); const m = Math.min(c.r, c.g, c.b), o = m < .08 ? m - 6.25 * m * m : .04; c.r -= o; c.g -= o; c.b -= o; const p = Math.max(c.r, c.g, c.b); if (p < .76) return c; const q = 1 - .0576 / (p + .24 - .76); c.multiplyScalar(q / p); const g = 1 - 1 / (.15 * (p - q) + 1); c.r += (q - c.r) * g; c.g += (q - c.g) * g; c.b += (q - c.b) * g; return c; }
  set(h) {
    h = (h + 24) % 24; let i = 1; while (KEYS[i][0] < h) i++; const a = KEYS[i - 1], b = KEYS[i], t = (h - a[0]) / (b[0] - a[0]); this.h = h;
    this.u.top.value.set(a[1]).lerp(C(b[1]), t); this.u.bot.value.set(a[2]).lerp(C(b[2]), t); const sc = C(a[3]).lerp(C(b[3]), t); this.night = lerp(a[6], b[6], t); this.u.night.value = this.night; this.u.sc.value.copy(sc);
    const day = (h - 5.4) / 14.2 * Math.PI, up = h > 5.4 && h < 19.6, el = up ? Math.max(.16, Math.sin(day) * .95) : .8, az = up ? day : 2.2;
    // chmury i mgła szarzą niebo, przygaszają słońce i skracają widok
    const W = this.wx, bot = this.u.bot.value, top = this.u.top.value, l = (bot.r * .3 + bot.g * .59 + bot.b * .11) * (1 - W.gloom * .45); bot.lerp(this.grey.setRGB(l * .95, l, l * 1.06), W.cloud * .9); top.lerp(this.grey, W.cloud * .7); const mist = this.u.mist.value = Math.max(0, Math.min(1, (260 - W.far) / 110)); top.lerp(bot, mist); if (W.flash > 0) { const f = W.flash * .22; for (const c of [bot, top]) { c.r += f; c.g += f; c.b += f * 1.1; } } this.u.cov.value = W.cloud; this.u.dark.value = 1 - W.gloom * .4;
    this.dir = new THREE.Vector3(Math.cos(az), el, up ? .55 : -.4).normalize(); this.u.sun.value.copy(up ? new THREE.Vector3(Math.cos(day), Math.sin(day) * .95, .55).normalize() : new THREE.Vector3(0, -1, 0));
    this.sun.color.copy(sc); this.sun.intensity = lerp(a[4], b[4], t) * (1 - W.cloud * .8); this.hemi.intensity = lerp(a[5], b[5], t) * (1 - W.gloom * .3) * (1 + (W.cover || 0) * .3) + W.flash * 1.1; this.hemi.color.copy(this.u.top.value).lerp(C('#ffffff'), .55); this.toned(this.scene.fog.color.copy(this.u.bot.value)); this.scene.environmentIntensity = lerp(1, .18, this.night) * (1 - W.cloud * .35); this.scene.fog.near = Math.min(W.near, W.far * this.reach * .4); const far = W.vis ?? W.far; this.scene.fog.near += W.lift || 0; this.scene.fog.far = Math.max(Math.min(far, 200), far * this.reach) + (W.lift || 0); // lift: kamera z góry patrzy ponad mgłą this.night = Math.max(this.night, W.gloom);
  }
  follow(x, z, dt) { this.u.time.value += dt; const q = 150 / 2048 * 4, X = Math.round(x / q) * q, Z = Math.round(z / q) * q; this.sun.target.position.set(X, 0, Z); this.sun.position.set(X, 0, Z).addScaledVector(this.dir, 210); }
}
