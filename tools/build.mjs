// node tools/build.mjs [job…] — generates every model in /models from the maths in this folder.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {gzipSync} from 'node:zlib';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const NM=process.env.NM||'node_modules';const imp=f=>import(pathToFileURL(path.resolve(NM,f)).href);
const root=path.resolve(import.meta.dirname,'..'),tmp=process.env.CACHE||path.join(root,'.cache');fs.mkdirSync(tmp,{recursive:true});
// file → [job, mesh names with triangle budgets]
const FILES={
 teeth:Object.fromEntries('U1 U2 U3 U4 U5 U6 U7 L1 L2 L3 L4 L5 L6 L7'.split(' ').map(k=>['tooth_'+k,/[4567]/.test(k)?7000:5000])),
 arches:{gumU:52000,gumL:46000,mandible:26000,maxilla:20000},full:{gumE:14000,bridge:34000,mandibleE:26000},
 implant:{bone:80000,gum:26000,plugBone:12000,plugGum:4000},lanap:{bone:70000,fill:26000,gum:40000},sinus:{bone:80000,gum:26000,plugBone:9000,plugGum:4000,membrane:46000,newBone:40000},
 veneers:Object.fromEntries(['U1','U2','U3','U4'].flatMap(k=>[['prep_'+k,6000],['shell_'+k,7000]])),
 airway:{head:60000,tongue:12000,palate:5000,soft:5000,chin:4000,epi:3000,spine:14000,brain:34000}};
const SRC={bone:1};
if(!isMainThread){const{JOBS}=await import('./jobs.mjs');parentPort.on('message',j=>{const t=Date.now(),r=JOBS[j]();for(const k in r){const m=r[k];fs.writeFileSync(path.join(tmp,`${j}.${k}.bin`),Buffer.concat([Buffer.from(new Uint32Array([m.pos.length/3,m.idx.length,m.morph?1:0]).buffer),Buffer.from(m.pos.buffer),Buffer.from(m.nor.buffer),Buffer.from(m.aux.buffer),Buffer.from(m.idx.buffer),...(m.morph?[Buffer.from(m.morph.buffer)]:[])]))}parentPort.postMessage([j,Date.now()-t,Object.entries(r).map(([k,m])=>k+':'+(m.idx.length/3|0)).join(' ')])})}
else{
 const{JOBS}=await import('./jobs.mjs');const want=process.argv.slice(2).filter(a=>a!=='pack');const all=Object.keys(JOBS);
 let q=process.argv.includes('pack')&&!want.length?[]:want.length?all.filter(j=>want.some(w=>j===w||j.startsWith(w+'_'))):all;
 q.sort((a,b)=>/_/.test(a)-/_/.test(b));
 await Promise.all(Array.from({length:Math.min(7,q.length)},()=>new Promise((res,rej)=>{const w=new Worker(new URL(import.meta.url));const nx=()=>{const j=q.shift();if(!j){w.terminate();res();return}w.postMessage(j)};w.on('message',m=>{console.log(m[0],m[1]+'ms',m[2]);nx()});w.on('error',rej);nx()})));
 const{MeshoptSimplifier:S}=await imp('meshoptimizer/meshopt_simplifier.js'),{MeshoptEncoder:E}=await imp('meshoptimizer/meshopt_encoder.js');await S.ready;await E.ready;
 const jobOf=(file,k)=>file==='teeth'?k:file==='arches'?k:file==='full'?(k==='mandibleE'?k:'full'):file==='veneers'?'ven_'+k.slice(-2):file;
 const sum=[];
 for(const file in FILES){const head=[],chunks=[];let off=0,tri=0;const push=u=>{const p=(4-u.length%4)%4;chunks.push(Buffer.from(u),Buffer.alloc(p));const o=off;off+=u.length+p;return[o,u.length]};let miss=false;
  for(const[k,budget]of Object.entries(FILES[file])){const fp=path.join(tmp,`${jobOf(file,k)}.${k}.bin`);if(!fs.existsSync(fp)){miss=true;break}
   const b=fs.readFileSync(fp),ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),[nv,ni,mo]=new Uint32Array(ab,0,3);let o=12;const pos=new Float32Array(ab,o,nv*3);o+=nv*12;const nor=new Float32Array(ab,o,nv*3);o+=nv*12;const aux=new Uint8Array(ab,o,nv*4);o+=nv*4;const idx=new Uint32Array(ab,o,ni);o+=ni*4;const mor=mo?new Float32Array(ab,o,nv*3):null;
   let[ix]=S.simplify(idx,pos,3,Math.min(ni,budget*3),.02,['LockBorder']);ix=new Uint32Array(ix);
   const[remap,uniq]=E.reorderMesh(ix,true,true);
   const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<nv;i++)if(remap[i]<uniq)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],pos[i*3+c]);mx[c]=Math.max(mx[c],pos[i*3+c])}
   const V=new DataView(new ArrayBuffer(uniq*20));let ms=0;if(mor)for(const v of mor)ms=Math.max(ms,Math.abs(v));const M=mor?new DataView(new ArrayBuffer(uniq*8)):null;const sc=Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2,ce=mn.map((v,c)=>(v+mx[c])/2);
   for(let i=0;i<nv;i++){const r=remap[i];if(!(r<uniq))continue;for(let c=0;c<3;c++){V.setInt16(r*20+c*2,Math.round((pos[i*3+c]-ce[c])/sc*32767),true);V.setInt16(r*20+8+c*2,Math.round(nor[i*3+c]*32000),true);V.setUint8(r*20+16+c,aux[i*4+c]);if(M)M.setInt16(r*8+c*2,Math.round(mor[i*3+c]/ms*32767),true)}V.setUint8(r*20+19,aux[i*4+3])}
   const e={n:k,v:uniq,i:ix.length,c:ce.map(v=>+v.toFixed(5)),s:+sc.toFixed(6),V:push(E.encodeVertexBuffer(new Uint8Array(V.buffer),uniq,20)),I:push(E.encodeIndexBuffer(new Uint8Array(ix.buffer),ix.length,4))};if(M){e.M=push(E.encodeVertexBuffer(new Uint8Array(M.buffer),uniq,8));e.ms=+ms.toFixed(5)}head.push(e);tri+=ix.length/3}
  if(miss){sum.push(file+': (not built yet)');continue}
  let H=Buffer.from(JSON.stringify(head));H=Buffer.concat([H,Buffer.alloc((4-H.length%4)%4,32)]);const L=Buffer.alloc(4);L.writeUInt32LE(H.length);const gz=gzipSync(Buffer.concat([L,H,...chunks]),{level:9});fs.writeFileSync(path.join(root,'models',file+'.bin'),gz);sum.push(`${file}: ${(gz.length/1024|0)}KB ${tri|0} tris`)}
 const{layout}=await import('./teeth.mjs');const r=n=>+n.toFixed(4);fs.writeFileSync(path.join(root,'js/layout.js'),'// generated by tools/build.mjs — tooth positions along each arch\nexport default '+JSON.stringify(['upper','lower'].flatMap(a=>layout(a).map(t=>({t:t.type,a,side:t.side,R:t.R.map(r),P:t.P.map(r)}))))+';\n');
 console.log(sum.join('\n'))}
