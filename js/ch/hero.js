import { World, D, seg, lerp, clamp, placeTooth, archTeeth, tissue, THREE } from '../world.js';
export const packs = ['teeth', 'arches'];
export function build(stage, P) {
  const w = new World(stage, { fov: 24, keys: [[0, 1, 232, 0, -10, -10], [0, 3, 92, 0, -14, -22], [0, 3, 92, 0, -14, -22]], key: [36, 60, 90], keyI: 2.1, env: .82 }); w.wide = 1.42; w.fit = 0;
  const T = P.teeth, A = P.arches, en = tissue('enamel', { uShade: new THREE.Color(.93, .89, .80) }), gum = tissue('gum'), gum2 = tissue('gum');
  const up = new THREE.Group(), lo = new THREE.Group(), hinge = new THREE.Group(); w.root.add(up, hinge); hinge.position.set(0, 19, -80); hinge.add(lo); lo.position.set(0, -33.4, 80);
  w.expo = 1.42; w.veil(w.add(A.gumU, gum, D.gum, up), 6, 20); w.veil(w.add(A.gumL, gum2, D.gum, lo), -6, -20); w.hiddenBone(A.mandible, D.jaw, lo); w.hiddenBone(A.maxilla, D.jaw, up);
  for (const l of archTeeth('upper')) placeTooth(w.add(T['tooth_' + l.t], en, D.enamel, up), l);
  for (const l of archTeeth('lower')) placeTooth(w.add(T['tooth_' + l.t], en, D.enamel, lo), l);
  // the title lives inside the mouth
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 1180; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '500 560px "Bodoni Moda"'; if ('fontVariationSettings' in cv.style) cv.style.fontVariationSettings = '"opsz" 96';
  x.fillText('Open', 768, 520); x.fillText('wide.', 768, 1010);
  const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8; tx.generateMipmaps = true; const tm = new THREE.MeshBasicMaterial({ map: tx, transparent: true, color: new THREE.Color(1.5, 1.32, 1.16), depthWrite: false, premultipliedAlpha: false });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(31, 31 * 1180 / 1536), tm); text.position.set(0, -13.6, -17); w.root.add(text);
  let t0 = null;
  w.update = (p, dt, t, ctx) => {
    if (t0 === null) t0 = t; const intro = ctx.still ? 1 : seg(t - t0, .5, 3.1), open = lerp(.015, .43, intro) + .20 * seg(p, .05, .9);
    hinge.rotation.x = open; up.rotation.x = -open * .16; up.position.y = open * 6; text.position.y = -17.6 - (open - .40) * 26; tm.opacity = intro * intro * (1 - seg(p, .18, .62)); text.scale.setScalar(lerp(.8, 1, intro));
    w.root.rotation.y = lerp(-.42, 0, ctx.still ? 1 : seg(t - t0, 0, 3.4)) + Math.sin(t * .35) * .035 + ctx.mx * .16; w.root.rotation.x = Math.sin(t * .27) * .018 + ctx.my * .05; w.scene.environmentRotation.y = ctx.mx * .5 + t * .02;
  };
  // the closing smile reuses the same mouth, shut
  const end = w.end = Object.create(w); end.keys = [[13, 1, 214, 3, -11, -12]]; end.orbit = { x: 0, y: 0, tx: 0, ty: 0 }; end.labels = []; end.wide = 1.8; end.fit = 1; end.fitP = 2.1;
  end.update = (p, dt, t, ctx) => { const open = .012 + .012 * (1 + Math.sin(t * .8)); hinge.rotation.x = open; up.rotation.x = 0; up.position.y = 0; tm.opacity = 0; w.root.rotation.y = Math.sin(t * .3) * .07 + ctx.mx * .14; w.root.rotation.x = ctx.my * .05; w.scene.environmentRotation.y = ctx.mx * .5 + t * .02; };
  return w;
}
