import * as THREE from 'three';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.mjs';
const cache = {};
export function loadPack(name) {
  return cache[name] ||= (async () => {
    await MeshoptDecoder.ready;
    const res = await fetch(`models/${name}.bin`);
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const hl = new DataView(buf).getUint32(0, true), base = 4 + hl;
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), out = {};
    for (const e of head) {
      const V = new Uint8Array(e.v * 20), I = new Uint8Array(e.i * 4);
      MeshoptDecoder.decodeVertexBuffer(V, e.v, 20, new Uint8Array(buf, base + e.V[0], e.V[1]));
      MeshoptDecoder.decodeIndexBuffer(I, e.i, 4, new Uint8Array(buf, base + e.I[0], e.I[1]));
      const s = new Int16Array(V.buffer), pos = new Float32Array(e.v * 3), nor = new Float32Array(e.v * 3), aux = new Uint8Array(e.v * 4);
      for (let i = 0; i < e.v; i++) for (let c = 0; c < 4; c++) {
        if (c < 3) { pos[i * 3 + c] = s[i * 10 + c] / 32767 * e.s + e.c[c]; nor[i * 3 + c] = s[i * 10 + 4 + c] / 32000; }
        aux[i * 4 + c] = V[i * 20 + 16 + c];
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('aux', new THREE.BufferAttribute(aux, 4, true));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(I.buffer), 1));
      if (e.M) {
        const M = new Uint8Array(e.v * 8); MeshoptDecoder.decodeVertexBuffer(M, e.v, 8, new Uint8Array(buf, base + e.M[0], e.M[1]));
        const ms = new Int16Array(M.buffer), mp = new Float32Array(e.v * 3);
        for (let i = 0; i < e.v; i++) for (let c = 0; c < 3; c++) mp[i * 3 + c] = ms[i * 4 + c] / 32767 * e.ms;
        g.setAttribute('morphPos', new THREE.BufferAttribute(mp, 3));
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos.map((v, i) => v + mp[i]), 3)); q.setIndex(g.index); q.computeVertexNormals(); g.setAttribute('morphNor', q.attributes.normal);
      }
      g.computeBoundingSphere(); out[e.n] = g;
    }
    return out;
  })();
}
