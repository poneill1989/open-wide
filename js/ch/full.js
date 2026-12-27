import { World, D, seg, lerp, clamp, placeTooth, archTeeth, setLocal, tissue, metal, implantGeo, abutGeo, tube, THREE } from '../world.js';
export const packs = ['teeth', 'arches', 'full'];
export function build(stage, P) {
  const w = new World(stage, { keys: [[-28, 30, 222, 0, -8, -20], [-24, 28, 205, 0, -8, -20], [16, 34, 212, 0, -6, -20], [24, 11, 290, 0, -6, -30], [-20, 24, 222, 0, -6, -20], [-6, 12, 186, 0, -6, -14], [8, 18, 205, 0, -6, -16]], key: [40, 80, 60], keyI: 2.3, shadow: true, area: 60 }); w.wide = 1.8;
  const T = P.teeth, A = P.arches, F = P.full, gum = tissue('gum', { uInflame: 0 }), gumE = tissue('gum', { uFade: 0 }), jaw = tissue('bone', { uGhost: .85, uFade: 1 }), bad = tissue('enamel', { uStain: 1, uShade: new THREE.Color(.80, .72, .55) });
  const g0 = w.add(A.gumL, gum, D.gum), g1 = w.add(F.gumE, gumE, D.gum), mj = w.add(F.mandibleE, jaw, D.jaw); jaw.transparent = true; jaw.depthWrite = false; mj.castShadow = mj.receiveShadow = false; mj.renderOrder = 3;
  const gone = { 'L6,1': 1, 'L7,-1': 1, 'L4,-1': 1, 'L2,1': 1 }, tilt = { 'L7,1': [.28, .1], 'L5,-1': [-.2, .06], 'L3,1': [.1, -.12], 'L1,1': [.13, .05], 'L1,-1': [-.1, -.16], 'L6,-1': [.05, .12] };
  const old = archTeeth('lower').filter(l => !gone[l.t + ',' + l.side]).map(l => placeTooth(w.add(T['tooth_' + l.t], bad, D.enamel), l));
  // implants: two upright in front, two leaning at the back
  const Lx = archTeeth('lower'), ti = metal(0xb4b8c0, .34), gold = metal(0xd29a3c, .22), sets = []; const at = (t, s) => Lx.find(l => l.t === t && l.side === s);
  for (const [t, s, tiltA, len] of [['L2', 1, 0, 12.5], ['L2', -1, 0, 12.5], ['L5', 1, 38, 14.5], ['L5', -1, 38, 14.5]]) { const l = at(t, s), g = new THREE.Group(), tan = new THREE.Vector3(l.R[0], 0, l.R[6]).normalize(); g.position.set(l.P[0], -6.2, l.P[2]); // apex leans forward, away from the nerve
    const ax = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), tan).normalize(); g.quaternion.setFromAxisAngle(ax, THREE.MathUtils.degToRad(tiltA)); const m = w.add(implantGeo(len, 2.15), ti, D.metal, g); w.root.add(g);
    const ab = w.add(abutGeo(4.6), gold, D.metal, w.root); ab.position.set(l.P[0], -6.1, l.P[2]); ab.scale.set(1.05, 1, 1.05); const ray = w.glow(new THREE.CylinderGeometry(.09, .09, 46, 6), 0xffc46b, g, 2.2); sets.push({ g, m, ab, ray, len, l, tiltA }); }
  const nm = new THREE.MeshPhysicalMaterial({ color: 0xffc23d, emissive: 0xffa21a, emissiveIntensity: 1.1, roughness: .4, transparent: true, opacity: 0 }), nerves = [1, -1].map(s => { const m = new THREE.Mesh(tube([[45 * s, 8, -66], [41 * s, -8, -58], [32 * s, -17, -40], [26 * s, -19, -27], [24.6 * s, -15.5, -21], [27.5 * s, -14, -18]], .85), nm); w.root.add(m); return m; });
  const br = new THREE.Group(); w.root.add(br); const pink = tissue('gum'), cm = tissue('enamel', { uMinY: -1.6, uShade: new THREE.Color(.95, .93, .87) }); w.add(F.bridge, pink, [.04, 0, .02], br); for (const l of Lx) if (l.t !== 'L7') placeTooth(w.add(T['tooth_' + l.t], cm, D.ceramic, br), l);
  w.label([-12.4, 7, -6], 'Failing teeth', .6, 1.5, { dx: 70, dy: -90, sub: 'loose, broken or missing' }); const P2 = sets[2].g.position, P0 = sets[1].g.position;
  w.label([P0.x, -15, P0.z], 'Front pair', 2.7, 3.5, { dx: -110, dy: 44, sub: 'straight' }); w.label([P2.x + 1, -13, P2.z + 6], 'Back pair', 2.7, 3.5, { dx: 90, dy: 60, sub: 'leaning up to 45°' }); w.label([37, -12, -50], 'Nerve', 2.6, 3.5, { dx: -80, dy: -60, sub: 'avoided by the tilt' }); w.label([0, 6, 0], 'One fixed bridge', 3.85, 5.4, { dx: 60, dy: -110, sub: '12 teeth, 4 posts' });
  w.update = (p, dt, t, ctx) => {
    const lift = seg(p, 1.45, 2.05); gum.userData.u.uInflame.value = .55 * (1 - lift); gum.userData.u.uFade.value = 1 - seg(p, 1.7, 2.15); g0.visible = p < 2.14; gumE.userData.u.uFade.value = seg(p, 1.6, 2.05); g1.visible = p > 1.6;
    old.forEach((m, i) => { const l = m.userData.l, k = tilt[l.t + ',' + l.side] || [0, 0], d = seg(p, 1.42 + (i % 5) * .045, 1.95 + (i % 5) * .045); m.visible = d < .99; setLocal(m, g => { g.position.set(0, d * 34 + (i % 3) * -.35, d * 6); g.rotation.set(k[0] * (1 + d), d * 1.4, k[1]); }); }); bad.userData.u.uFade.value = 1 - seg(p, 1.75, 2.05);
    const gh = seg(p, 2.35, 2.7) * (1 - seg(p, 3.45, 3.85)); gumE.userData.u.uFade.value *= 1 - gh; g1.visible &&= gh < .99; g1.castShadow = gh < .3; mj.visible = gh > .01; jaw.opacity = gh; nm.opacity = gh; nerves.forEach(n => n.visible = gh > .01);
    sets.forEach((s, i) => { const d = seg(p, 2.45 + i * .06, 2.92 + i * .06); s.g.visible = d > 0; s.m.position.y = lerp(40, 0, d); s.m.rotation.y = -s.m.position.y * 1.6; const a = seg(p, 3.4, 3.65); s.ab.visible = a > 0; s.ab.position.y = lerp(16, -6.1, a); s.ray.material.opacity = gh * .75; });
    const d = seg(p, 3.62, 4.02); br.visible = d > 0; br.position.y = lerp(46, 0, d); br.rotation.x = (1 - d) * -.35;
    w.tilt = seg(p, 2.5, 3); w.scene.environmentRotation.y = ctx.mx * .5 + p * .3; w.root.rotation.y = ctx.still ? 0 : Math.sin(t * .25) * .04;
  };
  return w;
}
