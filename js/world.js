import * as THREE from 'three';
import { tissue, xrayMaterial, metal } from './materials.js';
import LAYOUT from './layout.js';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const seg = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
export const D = { enamel: [.17, 0, 0], bone: [.058, 0, 0], jaw: [.05, 0, 0], gum: [0, 0, .035], metal: [0, .9, 0], ceramic: [.3, 0, 0], none: [0, 0, 0] };
export class World {
  constructor(stage, { keys, ref = 150, key = [30, 70, 60], keyI = 2.4, env = .8, shadow = false, fov = 26, area = 40 }) {
    this.stage = stage; const s = this.scene = new THREE.Scene(); s.environment = stage.env; s.environmentIntensity = env; this.env0 = env;
    this.root = new THREE.Group(); s.add(this.root); this.keys = keys; this.fov = fov; this.labels = []; this.expo = 1.2;
    this.camera = new THREE.PerspectiveCamera(fov, 1, 5, 900); this.target = new THREE.Vector3();
    const k = this.key = new THREE.DirectionalLight(0xfff1e2, keyI); k.position.set(...key); s.add(k, k.target);
    if (shadow && !stage.mobile) { k.castShadow = true; k.shadow.mapSize.set(1536, 1536); Object.assign(k.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 1, far: 260 }); k.shadow.bias = -.0006; k.shadow.normalBias = .12; k.shadow.radius = 5; this.shadow = true; }
    const r = new THREE.DirectionalLight(0xbcd4ff, .9); r.position.set(-60, 25, -70); s.add(r); this.rim = r;
    this.orbit = { x: 0, y: 0, tx: 0, ty: 0 };
  }
  add(geo, mat, density = D.none, parent = this.root) {
    const m = new THREE.Mesh(geo, mat); parent.add(m);
    if (geo.attributes.morphPos) { mat.defines = { ...mat.defines, USE_MORPHPOS: '' }; }
    m.userData.xr = xrayMaterial(density, mat); if (mat.defines) for (const d of ['USE_MORPHPOS', 'USE_WARP']) if (d in mat.defines) m.userData.xr.defines = { ...m.userData.xr.defines, [d]: '' };
    if (this.shadow) { m.castShadow = m.receiveShadow = true; } return m;
  }
  veil(mesh, from, to) { const m = mesh.material; m.userData.u.uVeil.value.set(from, to); m.transparent = true; m.depthFunc = THREE.LessEqualDepth; const d = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 })); d.renderOrder = -2; mesh.renderOrder = -1; mesh.parent.add(d); return mesh; }
  hiddenBone(geo, density = D.jaw, parent = this.root) { const m = this.add(geo, new THREE.MeshBasicMaterial(), density, parent); m.visible = false; m.userData.xrOnly = true; return m; }
  glow(geo, color, parent = this.root, k = 1) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); parent.add(m); return m; }
  label(at, text, from, to, { dx = 60, dy = -30, sub = '' } = {}) { this.labels.push({ at: Array.isArray(at) ? new THREE.Vector3(...at) : at, text, sub, from, to, dx, dy }); }
  frame(p, vw, vh, off) { // keys: [azimuth, elevation, distance, x, y, z]
    const K = this.keys, i = clamp(Math.floor(p), 0, K.length - 1), j = Math.min(i + 1, K.length - 1), f = seg(p - i, .12, .88), v = K[i].map((a, n) => lerp(a, K[j][n], f));
    const portrait = clamp((1.25 - vw / vh) / .8), dist = v[2] * lerp(1, this.wide || 1.5, portrait) * (vw > 820 && this.fit !== 0 ? clamp(Math.pow(1.78 / (vw / vh), this.fitP || 1), 1, 1.85) : 1);
    const o = this.orbit, az = (v[0] + o.x) * Math.PI / 180, el = clamp(v[1] + o.y, -80, 88) * Math.PI / 180;
    this.target.set(v[3], v[4], v[5]); const c = this.camera;
    c.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(this.target); c.lookAt(this.target);
    c.aspect = vw / vh; c.fov = this.fov; c.near = Math.max(2, dist - 160); c.far = dist + 260; c.setViewOffset(vw, vh, -off.x, -off.y, vw, vh); c.updateMatrixWorld(); this.ref = dist;
  }
}
// place teeth on an arch
const M4 = new THREE.Matrix4();
export function placeTooth(o, l) { const r = l.R, p = l.P, side = l.side; M4.set(r[0], r[1], r[2], p[0], r[3], r[4], r[5], p[1], r[6], r[7], r[8], p[2], 0, 0, 0, 1); o.matrixAutoUpdate = false; o.matrix.copy(M4); o.userData.base = M4.clone(); o.userData.l = l; return o; }
export const archTeeth = arch => LAYOUT.filter(l => l.a === arch);
export function setLocal(o, fn) { const g = setLocal.d; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); fn(g); g.updateMatrix(); o.matrix.multiplyMatrices(o.userData.base, g.matrix); } setLocal.d = new THREE.Object3D();
// ---------- precision parts ----------
export function revolve(fr, y0, y1, ny, nt) { // surface r(y,theta), closed when r→0
  const P = [], N = [], I = [], pt = (y, a) => { const r = fr(y, a); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nt; i++) { const y = lerp(y0, y1, j / ny), a = i / nt * Math.PI * 2, p = pt(y, a), e = 1e-3, u = pt(y + 2e-3, a), d = pt(y - 2e-3, a), l = pt(y, a - e * 5), r = pt(y, a + e * 5); P.push(...p);
    const A = [u[0] - d[0], u[1] - d[1], u[2] - d[2]], B = [r[0] - l[0], r[1] - l[1], r[2] - l[2]]; let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const L = Math.hypot(...n) || 1; N.push(...n.map(v => v / L)); }
  const w = nt + 1, flip = y1 > y0; for (let j = 0; j < ny; j++) for (let i = 0; i < nt; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const cap = (y, a, b, r) => clamp(Math.sqrt(Math.max(0, 1 - Math.pow(clamp((a + r - y) / r), 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp((y - (b - r)) / r), 2))));
export const implantGeo = (len = 11.4, r = 2.1, pitch = .82) => revolve((y, a) => {
  const d = -y, taper = lerp(1, .74, seg(d, len * .35, len)), th = seg(d, .9, 1.8) * (1 - seg(d, len - .9, len - .2)); const f = ((d / pitch + a / (Math.PI * 2)) % 1 + 1) % 1, tri = Math.pow(1 - Math.abs(f - .5) * 2, .75);
  const micro = d < 1 ? .035 * Math.cos(d * 22) : 0, flute = 1 - .22 * seg(d, len - 3.6, len - 1.6) * Math.pow(Math.max(0, Math.cos(a * 1.5 + d * .25)), 10);
  return ((r - .46) * taper + .46 * tri * th * taper + .42 * (1 - seg(d, .7, 1.7)) + micro) * flute * cap(y, -len, 0, .55); }, 0, -len, 230, 72);
export const abutGeo = (h = 6) => revolve(y => (y < .9 ? lerp(1.55, 2.35, seg(y, 0, .9)) : y < 1.4 ? lerp(2.35, 1.95, seg(y, .9, 1.4)) : lerp(1.95, 1.35, (y - 1.4) / (h - 1.4))) * cap(y, 0, h, .25), 0, h, 90, 48);
export const drillGeo = (len = 19, r = 1.95) => revolve((y, a) => { const tip = clamp(y / 1.5), k = Math.pow(Math.max(0, Math.cos(a - y * .55)), 5) + Math.pow(Math.max(0, Math.cos(a - y * .55 + Math.PI)), 5), f = 1 - seg(y, len - 4.5, len - 3); const mark = [4, 7, 9.5, 11.5].some(m => Math.abs(y - m) < .14) ? -.07 : 0; return (r * Math.pow(tip, .8) * (1 - .36 * k * f) + mark * tip) * cap(y, -.2, len, .3) * lerp(1, .62, seg(y, len - 4, len - 3.4)); }, 0, len, 210, 72);
export function handpiece() { // contra-angle head and neck, tracked by a marker plate
  const g = new THREE.Group(), body = metal(0xd9dbe0, .16, { clearcoat: .5 }), dark = metal(0x55585f, .35);
  const head = new THREE.Mesh(revolve(y => (4.6 + .25 * Math.cos(y * 1.1)) * cap(y, 0, 12.5, 2.2), 0, 12.5, 70, 56), body); head.position.y = 0; g.add(head);
  const collar = new THREE.Mesh(revolve(y => 2.7 * cap(y, -1.8, .6, .4), -1.8, .6, 24, 40), dark); g.add(collar);
  const curve = new THREE.CatmullRomCurve3([[0, 6.5, 0], [6, 8, -1], [16, 13.5, -3], [32, 19, -6], [62, 25, -12]].map(a => new THREE.Vector3(...a))); const tg = new THREE.TubeGeometry(curve, 90, 1, 36), P = tg.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= 90; i++) { curve.getPointAt(i / 90, c); const t = i / 90, k = lerp(3.6, 5.4, seg(t, .1, .55)) + (t > .55 && t < .9 ? .18 * Math.sign(Math.sin(t * 190)) : 0); for (let j = 0; j <= 36; j++) { const n = i * 37 + j; v.fromBufferAttribute(P, n).sub(c).multiplyScalar(k).add(c); P.setXYZ(n, v.x, v.y, v.z); } } tg.computeVertexNormals(); g.add(new THREE.Mesh(tg, body));
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#101114'; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (rnd() > .48) x.fillRect(i * 32, j * 32, 32, 32);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const plate = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 7, 48, 1, true), new THREE.MeshPhysicalMaterial({ map: tx, roughness: .5, clearcoat: .4, side: THREE.DoubleSide })); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(4, 1); plate.position.set(0, 17, 0); g.add(plate);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 9, 24), dark); post.position.y = 15; g.add(post); g.traverse(o => { if (o.isMesh) o.userData.xr = xrayMaterial([0, .06, 0]); }); return g;
}
export const tube = (pts, r, seg_ = 80) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg_, r, 14);
export { tissue, metal, xrayMaterial, THREE };
