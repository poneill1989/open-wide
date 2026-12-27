import { World, D, seg, lerp, clamp, tissue, metal, implantGeo, abutGeo, drillGeo, handpiece, tube, xrayMaterial, THREE } from '../world.js';
export const packs = ['teeth', 'implant'];
export function build(stage, P) {
  const w = new World(stage, { keys: [[-26, 20, 124, 0, -5, 0], [-14, 12, 120, 0, -8, 0], [-24, 14, 172, 0, 10, 0], [-10, 7, 126, 0, 0, 0], [12, 9, 104, 0, -6, 0], [-24, 17, 108, 0, -5, 0], [-30, 18, 124, 0, -5, 0]], shadow: true, area: 34, key: [26, 62, 48], keyI: 2.7 });
  const T = P.teeth, B = P.implant, bone = tissue('bone'), gum = tissue('gum', { uCut: 1 }), plugB = tissue('bone'), plugG = tissue('gum', { uCut: 1 }), en = tissue('enamel');
  w.add(B.bone, bone, D.bone); w.add(B.gum, gum, D.gum); w.add(B.plugBone, plugB, D.bone); w.add(B.plugGum, plugG, D.gum);
  const a = w.add(T.tooth_L5, en, D.enamel), b = w.add(T.tooth_L7, en, D.enamel); a.position.x = -9.35; b.position.x = 11.05;
  const nerve = new THREE.Mesh(tube([[-18.2, -17.9, .1], [-8, -18.3, .3], [2, -17.7, .2], [10, -18, .3], [18.2, -17.4, .1]], .95), new THREE.MeshPhysicalMaterial({ color: 0xf0b63a, roughness: .35, clearcoat: 1, emissive: 0xb06a08, emissiveIntensity: .5 })); w.root.add(nerve);
  const ti = metal(0xb9bcc4, .33), impl = w.add(implantGeo(), ti, D.metal), ab = w.add(abutGeo(5.6), metal(0xd9a441, .22), D.metal), cm = tissue('enamel', { uMinY: .35, uShade: new THREE.Color(.92, .88, .79) }), crown = w.add(T.tooth_L6, cm, D.ceramic);
  const drill = new THREE.Group(), bit = new THREE.Mesh(drillGeo(), metal(0xd6c08a, .2)); bit.userData.xr = xrayMaterial(D.metal); const hp = handpiece(); hp.position.y = 19; drill.add(bit, hp); w.root.add(drill); if (w.shadow) drill.traverse(o => o.castShadow = true);
  const plan = w.glow(implantGeo(11.4, 2.12), 0x5fd0ff, w.root, 1.5); plan.position.y = -2.7; const axis = w.glow(new THREE.CylinderGeometry(.07, .07, 60, 8), 0x8fe0ff, w.root, 1.8); axis.position.y = 8;
  const scan = w.glow(new THREE.PlaneGeometry(26, 36), 0x4cc4ff, w.root, .5); scan.rotation.y = Math.PI / 2; scan.position.y = -7; const edge = w.glow(new THREE.BoxGeometry(.12, 36, .12), 0xaee9ff, w.root, 3); edge.position.set(0, -7, 1.2);
  // new bone locking on
  const cells = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.2, 1), new THREE.MeshPhysicalMaterial({ color: 0xffdca8, emissive: 0xff9d45, emissiveIntensity: .55, roughness: .5 }), 220), o = new THREE.Object3D(); w.root.add(cells); const seeds = Array.from({ length: 220 }, (_, i) => { const y = -4 - (i / 220) * 9.2, s = i % 2 ? 1 : -1; return [s * (2.02 - .035 * (-y - 3) + Math.random() * .35), y, .28 + Math.random() * .3, Math.random()]; });
  w.label([0, -8, .8], 'Planned position', 1.55, 2.45, { dx: -100, dy: 56 }); w.label([7, -18, .8], 'Nerve', .6, 3.5, { dx: -80, dy: 30, sub: 'kept clear' }); w.label([-13.5, -6, .5], 'Living bone', .6, 1.45, { dx: -70, dy: 30 }); w.label([0, 38, 5], 'Tracking marker', 1.7, 2.5, { dx: -120, dy: 46, sub: 'followed by cameras' }); w.label([1.9, -9.5, .8], 'Titanium threads', 3.75, 4.5, { dx: 90, dy: -30, sub: 'bone grows onto these' }); w.label([0, 4.5, 4.6], 'Ceramic crown', 4.85, 6.4, { dx: 100, dy: -46 }); w.label([-1.6, -1.2, 1.2], 'Abutment', 4.45, 4.9, { dx: -100, dy: -34 });
  w.update = (p, dt, t, ctx) => {
    const ghost = seg(p, .5, .95) * (1 - seg(p, 1.55, 2)) * .82 + seg(p, 1.7, 2.1) * (1 - seg(p, 2.35, 2.7)) * .3; for (const m of [bone, gum, plugB, plugG]) { m.userData.u.uGhost.value = ghost; m.transparent = ghost > .001; m.depthWrite = ghost < .5; }
    const s = seg(p, .45, 1.45), so = seg(p, .4, .55) * (1 - seg(p, 1.35, 1.5)); scan.position.x = edge.position.x = lerp(-19, 19, (s * 1.0)); scan.material.opacity = so * .35; edge.material.opacity = so; scan.visible = edge.visible = so > .01;
    const pl = seg(p, 1.3, 1.7) * (1 - seg(p, 3.6, 3.9)); plan.material.opacity = pl * (.45 + .15 * Math.sin(t * 3)) * (1 - seg(p, 2.5, 2.9) * .7); axis.material.opacity = pl * .8; plan.visible = axis.visible = pl > .01;
    // aim: wobble converges on the plan, then the channel is cut to depth
    const come = seg(p, 1.35, 1.85), aim = seg(p, 1.75, 2.35), down = seg(p, 2.5, 3.08), out = seg(p, 3.12, 3.5), err = (1 - aim) * come; const wob = err + .02 * (1 - down);
    w.dev = { x: Math.sin(t * 1.7) * 1.9 * wob + .9 * err, y: Math.cos(t * 1.3) * 1.6 * wob - .7 * err, a: 9 * err + .6, d: down * 11.5 };
    drill.visible = p > 1.3 && p < 3.52; drill.position.set(w.dev.x, lerp(lerp(48, 1.6, come), -14.1, down) + out * 62, w.dev.y); drill.rotation.set(-.13 * err + Math.cos(t * 1.3) * .03 * wob, 0, .16 * err + Math.sin(t * 1.1) * .03 * wob); bit.rotation.y = -t * (down > .01 && out < .2 ? 26 : 5);
    const cut = lerp(3, -14.6, down); plugB.userData.u.uMaxY.value = plugG.userData.u.uMaxY.value = p < 2.5 ? 99 : cut + 1; w.root.children[2].visible = w.root.children[3].visible = down < .985;
    const turn = seg(p, 3.42, 4.05); impl.visible = p > 3.4; const iy = lerp(24, -2.7, turn); impl.position.y = iy; impl.rotation.y = -(iy + 2.7) / .82 * Math.PI * 2 * .35;
    const grow = seg(p, 3.95, 4.6); cells.visible = grow > 0; if (grow > 0 && p < 5.2) { seeds.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.scale.setScalar(seg(grow, q[3] * .7, q[3] * .7 + .3) * (1 + .15 * Math.sin(t * 2 + i))); o.updateMatrix(); cells.setMatrixAt(i, o.matrix); }); cells.instanceMatrix.needsUpdate = true; } cells.material.emissiveIntensity = .55 * (1 - seg(p, 4.6, 5));
    const f = seg(p, 4.3, 4.62), c = seg(p, 4.62, 5.02); ab.visible = f > 0; ab.position.y = lerp(20, -2.7, f); crown.visible = c > 0; crown.position.y = lerp(24, 0, c); crown.scale.setScalar(.985);
    w.scene.environmentRotation.y = ctx.mx * .4;
  };
  return w;
}
