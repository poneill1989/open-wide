import {clamp,lerp,sstep,smin,smax,spline,noise,foam,roundCone,ellipsoid,Grid,mesh,bake} from './sdf.mjs';
import {T,UP,LO,layout,inv,crownMask} from './teeth.mjs';
const cache={};
export function toothGrid(k){if(cache[k])return cache[k];const t=T[k],w=t.hw+2.6;return cache[k]=new Grid([-w,-t.R-3,-8.6],[w,t.H+2.6,8.6],.26).fill(t.fn).redistance()}
const D=(k,x,y,z)=>toothGrid(k).sample(x,y,z);
const near=(q)=>Math.abs(q[0])<11&&Math.abs(q[2])<11;
// ---------- teeth ----------
function tooth(k){const t=T[k],m=mesh(t.fn,[-t.hw-1,-t.R-1,-7.6],[t.hw+1,t.H+1.2,7.6],.21,{newton:2});
  return bake(m,t.fn,{e:.09,reach:2.6,maxT:8,aux:(x,y)=>[crownMask(t,x,y),clamp(y/t.H,0,1)]})}
const toothFin=(k,m)=>{const t=T[k];for(let i=0;i<m.aux.length;i+=4){const j=i/4*3,x=m.pos[j],y=m.pos[j+1];m.aux[i]*=(.62+.38*sstep(-.3,2.6,y))*(1-.45*sstep(.72,1,Math.abs(x)/t.hw)*sstep(0,1,y))}return m};
// ---------- arches ----------
function archField(arch,C){const sEnd=46.5,G=.5,x0=-46,z0=-66,nx=185,nz=165,dh=new Float32Array(nx*nz),ss=new Float32Array(nx*nz),ins=new Uint8Array(nx*nz);
  const pts=C.pts.filter(p=>p[2]<=sEnd).filter((_,i)=>i%6===0);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=Math.abs(x0+i*G),z=z0+j*G;let b=1e9,s=0;for(const p of pts){const q=(p[0]-x)**2+(p[1]-z)**2;if(q<b){b=q;s=p[2]}}dh[i+j*nx]=Math.sqrt(b);ss[i+j*nx]=s;
    let cx=0;for(const p of C.pts)if(p[1]>=z)cx=p[0];ins[i+j*nx]=x<cx?1:0}
  const samp=(a,x,z)=>{const X=clamp((x-x0)/G,0,nx-1.01),Z=clamp((z-z0)/G,0,nz-1.01),i=X|0,j=Z|0,u=X-i,v=Z-j,p=i+j*nx;return(a[p]*(1-u)+a[p+1]*u)*(1-v)+(a[p+nx]*(1-u)+a[p+nx+1]*u)*v};
  return{dh:(x,z)=>samp(dh,x,z),s:(x,z)=>samp(ss,x,z),inside:(x,z)=>samp(ins,x,z)}}
function collar(teeth,p,k=1.3,shrink=1){let acc=9;for(const t of teeth){const q=inv(t,...p);if(!near(q))continue;const dt=D(t.type,...q),front='U1U2U3L1L2L3'.includes(t.type);
    const xi=Math.abs(q[0])/t.hw,mid=front?.55:.5,pap=front?4.3:2.9,m=(mid+(pap-mid)*sstep(.42,1.02,xi))*shrink,h=m-q[1];
    const th=h>0?1.25*(1-Math.exp(-h/1.5))*(1-.9*sstep(6,11,h))-7*sstep(10,15,h):h*.55;acc=smin(acc,dt-th,k)}return acc}
function ridge(A,arch,top){const wr=spline([[-20,6.7],[-12,6.3],[-8,5.6],[-4,4.7],[0,3.6]]);return(x,yy,z)=>{const d=A.dh(x,z),s=A.s(x,z),w=wr(yy)*lerp(.84,1.2,sstep(6,40,s));const bot=arch==='upper'?19:20;
    let r=smax(d-w,smax(yy-top,-(yy+bot),1.5),3.4);
    if(arch==='upper'){const i=A.inside(x,z);if(i>.02){const di=d*i,v=-1.5-13*sstep(2,17,di)*sstep(-52,-30,z+20)-.28*Math.sin(z*1.5+Math.abs(x)*.5)*sstep(-24,-10,z)*sstep(3,7,di)*sstep(0,3,Math.abs(x)*1.2);let p=(yy-v)*.7;p=smax(p,-(p+2.4),1);p=smax(p,-(z+47),2);r=smin(r,p+(1-i)*3,3)}}
    return r}}
function gumArch(arch){const C=arch==='upper'?UP:LO,S=arch==='upper'?-1:1,teeth=layout(arch),A=archField(arch,C),R=ridge(A,arch,-1.2);
  const f=(x,y,z)=>{const yy=y*S;if(yy<-23)return -yy-19;const r=R(x,yy,z);if(r>5)return r-1;return smin(collar(teeth,[x,y,z]),r,2.4)};
  const y=arch==='upper'?[-5.5,22]:[-23,5.5];const m=mesh(f,[-35,y[0],-55],[35,y[1],9],.4);
  const occ=(x,y,z)=>{let d=f(x,y,z);for(const t of teeth){const q=inv(t,x,y,z);if(near(q))d=Math.min(d,D(t.type,...q))}return d};
  return bake(m,f,{occ,e:.22,reach:5,maxT:5,aux:(x,y,z)=>{let e=9;for(const t of teeth){const q=inv(t,x,y,z);if(near(q))e=Math.min(e,D(t.type,...q))}return[1-sstep(0,2.2,e),noise(x*.35,y*.35,z*.35)*.5+.5]}})}
function gumEdent(){const A=archField('lower',LO),R=ridge(A,'lower',-3.8);const f=(x,y,z)=>R(x,y,z)-.25*noise(x*.22,y*.22,z*.22);
  return bake(mesh(f,[-35,-23,-55],[35,-1,9],.5),f,{e:.3,aux:(x,y,z)=>[0,noise(x*.35,y*.35,z*.35)*.5+.5]})}
function bridge(){const teeth=layout('lower').filter(t=>t.type!=='L7'),A=archField('lower',LO),R=ridge(A,'lower',-1.2);
  const f=(x,y,z)=>{let d=smin(collar(teeth,[x,y,z]),R(x,y,z)+.5,2);d=smax(d,-(y+3.55),.6);return smax(d,-(z+36.5),1.2)};
  const occ=(x,y,z)=>{let d=f(x,y,z);for(const t of teeth){const q=inv(t,x,y,z);if(near(q))d=Math.min(d,D(t.type,...q))}return d};
  return bake(mesh(f,[-33,-5,-40],[33,5,8],.36),f,{occ,e:.2,aux:()=>[0,.5]})}
function mandible(teethIn=true){const teeth=layout('lower'),A=archField('lower',LO);
  const J=[];for(let i=0;i<=40;i++){const t=i/40,x=43*Math.sin(t*1.42)*(1-.06*t),z=2.5-57*Math.pow(t,1.75);J.push([x,z,t])}
  const f=(x,y,z)=>{const ax=Math.abs(x);let b=1e9,t=0;for(const p of J){const q=(p[0]-ax)**2+(p[1]-z)**2;if(q<b){b=q;t=p[2]}}
    const dh=Math.sqrt(b),yc=lerp(-20,-15,t),hh=lerp(10.5,12,t);let d=ellipsoid(dh,y-yc,0,lerp(5.6,5.2,t),hh,5.6);
    d=smin(d,ellipsoid(ax*.75,y+25,z-4.5,9,5.5,5),4);
    const al=smax(A.dh(x,z)-lerp(3.5,5,sstep(4,40,A.s(x,z)))*lerp(1,1.2,clamp(-y/16,0,1)),smax(y+(teethIn?2.1:6.2),-(y+20),1.4),2.2);d=smin(d,al,4.5);
    // ramus
    const u=(y+26)/60,rx=lerp(39,46.5,clamp(u,0,1)),rz=lerp(-52,-65,clamp(u,0,1)),ha=lerp(15,12,clamp(u,0,1));
    let ra=smax(Math.abs(ax-rx)-lerp(3.4,2.2,clamp(u,0,1)),smax(Math.abs(z-rz)-ha,smax(y-24,-(y+27),4),6),3);
    const notch=Math.hypot((y-28)*.95,(z+66))-10;ra=smax(ra,-notch,3);
    ra=smin(ra,roundCone(ax,y,z,[45,10,-73],[48,30,-79],4,3.6,1),4);ra=smin(ra,ellipsoid(ax-49,y-33,z+80,9,4.4,4.2),2.5);ra=smin(ra,roundCone(ax,y,z,[45,10,-56],[46,30,-55],4,1.6,1.4),4);
    d=smin(d,ra,6);
    if(teethIn&&y>-22&&d<3)for(const tt of teeth){const q=inv(tt,x,y,z);if(near(q))d=Math.max(d,-(D(tt.type,...q)-.3))}
    return d-.2*noise(x*.3,y*.3,z*.3)};
  return bake(mesh(f,[-61,-36,-90],[61,42,14],.75),f,{e:.4,reach:9,maxT:8,aux:(x,y,z)=>[noise(x*.5,y*.5,z*.5)*.5+.5,0]})}
function maxilla(){const teeth=layout('upper'),A=archField('upper',UP),R=ridge(A,'upper',-2.4);
  const f=(x,y,z)=>{const ax=Math.abs(x);let d=R(x,-y,z)+1.4;
    let w=smax(A.dh(x,z)-5.5-.12*y,smax(y-34,-(y-8),3),4);w=smax(w,-(ellipsoid(ax-25,y-24,z+30,11,13,17)),2);w=smax(w,-(ellipsoid(ax,y-26,z+6,12,15,20)),2);d=smin(d,w,3);
    d=smin(d,ellipsoid(ax-37,y-24,z+24,11,7,9),5);
    if(y<16&&d<3)for(const tt of teeth){const q=inv(tt,x,y,z);if(near(q))d=Math.max(d,-(D(tt.type,...q)-.3))}return d};
  return bake(mesh(f,[-52,0,-62],[52,38,14],.8),f,{e:.4,reach:8,maxT:8,aux:(x,y,z)=>[noise(x*.5,y*.5,z*.5)*.5+.5,0]})}
// ---------- cutaway blocks ----------
const at=(type,x,y=0,up=1,rot=0)=>({type,P:[x,y,0],R:[1,0,0,0,up,0,0,0,1],hw:T[type].hw});
const box=(x,y,z,c,h,r)=>{const a=Math.abs(x-c[0])-h[0]+r,b=Math.abs(y-c[1])-h[1]+r,d=Math.abs(z-c[2])-h[2]+r;return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(d,0))+Math.min(Math.max(a,b,d),0)-r};
const CZ=.3;
function lowerBlock({teeth,X,gap=null,defect=null}){
  const dT=(x,y,z)=>{let d=9;for(const t of teeth){const q=inv(t,x,y,z);if(near(q))d=Math.min(d,D(t.type,...q))}return d};
  const crest=(x)=>{let c=-2.2;for(const t of teeth){c+=.9*Math.exp(-(((Math.abs(x-t.P[0])-t.hw)/1.5)**2))}if(gap!==null)c-=.5*Math.exp(-(((x-gap)/4)**2));return c};
  const solid=(x,y,z)=>smax(box(x,y,z,[0,-22,-1],[X,20,6.2],1.6),y-crest(x)+.02*z*z,1.6);
  const boneAll=(x,y,z,seed=0)=>{let d=solid(x,y,z);d=smax(d,-(y+20.5),.5);
    if(d>1)return d; const depth=Math.min(crest(x)-y,z+7.2,y+20.5,X+.6-Math.abs(x));const t=dT(x,y,z);
    d=smax(d,z-CZ,.25);
    if(depth>1&&z>CZ-2.6&&t>.5){const s=foam(x+seed,y,z,1.55,.36,.62)+.55*(1-sstep(1,2,depth))+.5*(1-sstep(.5,1.1,t))+.6*sstep(1.6,2.6,CZ-z);d=smax(d,-s,.2)}
    return Math.max(d,-(t-.2))};
  const def=defect?(x,y,z)=>smin(ellipsoid(x-3.5,y+1.4,z,2.7,7.2,6),ellipsoid(x+3.3,y+1,z,2.1,4.6,6),.8)-.35*noise(x*.9,y*.9,z*.9):null;
  const gumSolid=(x,y,z)=>{let d=smin(collar(teeth,[x,y,z],1.1),smax(box(x,y,z,[0,-20,-1.2],[X-.3,21.5,7.6],2.2),y-crest(x)-(gap!==null?1.9:.8),2),1.8);return smax(d,-(y+13),1)};
  return{dT,crest,boneAll,def,gumSolid,solid}}
const teethImpl=()=>[at('L5',-9.35),at('L7',11.05)];
const cyl=(x,y,z,r,y1)=>smax(Math.hypot(x,z)-r,-(y-y1),.8);
function implantBlock(){const B=lowerBlock({teeth:teethImpl(),X:18,gap:0}),out={},hole=(x,y,z)=>cyl(x,y,z,2.16,-14.2);
  const bone=(x,y,z)=>B.boneAll(x,y,z),gum=(x,y,z)=>{let d=B.gumSolid(x,y,z);if(d>1)return d;d=smax(d,z-CZ-.05,.2);const s=smax(B.solid(x,y,z),0*z-9,.1);return Math.max(d,-(s-.02),-(B.dT(x,y,z)-.02))};
  const bo=[[-18.6,-21,-8],[18.6,1,1]],gu=[[-18.6,-14,-9.6],[18.6,4,1]];const b1=(x,y,z)=>Math.max(bone(x,y,z),-hole(x,y,z)),g1=(x,y,z)=>Math.max(gum(x,y,z),-hole(x,y,z));
  const occ=(x,y,z)=>Math.min(bone(x,y,z),B.dT(x,y,z));const ax=(x,y,z)=>[z>CZ-.4?1:0,noise(x*.6,y*.6,z*.6)*.5+.5];const go=(x,y,z)=>Math.min(gum(x,y,z),B.dT(x,y,z));
  out.bone=bake(mesh(b1,...bo,.2),b1,{nf:bone,body:bone,occ,e:.1,reach:2.4,aux:ax});
  out.gum=bake(mesh(g1,...gu,.22),g1,{nf:gum,body:gum,occ:go,e:.12,reach:3,maxT:4,aux:ax});
  const p1=(x,y,z)=>Math.max(bone(x,y,z),hole(x,y,z)-.09),p2=(x,y,z)=>Math.max(gum(x,y,z),hole(x,y,z)-.09);
  out.plugBone=bake(mesh(p1,[-2.8,-15,-2.8],[2.8,0,1],.17),p1,{nf:bone,body:bone,occ,e:.1,reach:2.4,aux:ax});
  out.plugGum=bake(mesh(p2,[-2.8,-4,-2.8],[2.8,1.6,1],.17),p2,{nf:gum,body:gum,occ:go,e:.1,reach:3,maxT:4,aux:ax});
  return out}
function lanapBlock(){const teeth=[at('L4',-7.35),at('L5',0),at('L6',9.4)],B=lowerBlock({teeth,X:14.5,defect:true}),out={};const tC=(x,y,z)=>{const q=inv(teeth[1],x,y,z);return near(q)?D('L5',...q):9};
  const bd=(x,y,z)=>smax(B.boneAll(x,y,z),-B.def(x,y,z),.3);
  out.bone=bake(mesh(bd,[-15,-21,-8],[15,1,1],.18),bd,{occ:(x,y,z)=>Math.min(bd(x,y,z),B.dT(x,y,z)),e:.09,reach:2.4,aux:(x,y,z)=>[z>CZ-.4?1:0,noise(x*.6,y*.6,z*.6)*.5+.5]});
  const fill=(x,y,z)=>smax(smax(B.boneAll(x,y,z-.08),B.def(x,y,z)-.1,.15),Math.abs(x)-7,.2);
  out.fill=bake(mesh(fill,[-7,-10,-6],[8,0,1.2],.17),fill,{e:.09,reach:2,aux:(x,y,z)=>[z>CZ-.4?1:0,noise(x*1.3,y*1.3,z*1.3)*.5+.5]});
  const base=x=>x>0?-6.6:-4.4,wid=(x,y)=>.95*sstep(base(x)-.3,base(x)+2.6,y);
  const swell=(x,y,z)=>.55*Math.exp(-(((Math.abs(x)-3.8)/2.4)**2)-((y-1.8)/2.6)**2);
  const gd=(x,y,z)=>{let d=B.gumSolid(x,y,z)-swell(x,y,z);if(d>1)return d;d=smax(d,z-CZ+.06,.2);const s=smax(B.solid(x,y,z),-B.def(x,y,z),.3);d=Math.max(d,-(s-.02),-(B.dT(x,y,z)-.02));return smax(d,-(tC(x,y,z)-wid(x,y)),.15)};
  const m=bake(mesh(gd,[-15,-14,-9.6],[15,5.4,1],.19),gd,{occ:(x,y,z)=>Math.min(gd(x,y,z),B.dT(x,y,z)),e:.1,reach:3,maxT:4,aux:(x,y,z)=>[z>CZ-.4?1:0,noise(x*.6,y*.6,z*.6)*.5+.5]});
  const n=m.pos.length/3;m.morph=new Float32Array(n*3);for(let i=0;i<n;i++){const[x,y,z]=[m.pos[i*3],m.pos[i*3+1],m.pos[i*3+2]],t=tC(x,y,z),w=wid(x,y),near1=1-sstep(w+.05,w+2.6,t),deep=1-sstep(-.6,2.2,y)*.75,e=.12,G=[(tC(x+e,y,z)-tC(x-e,y,z))/(2*e),(tC(x,y+e,z)-tC(x,y-e,z))/(2*e),(tC(x,y,z+e)-tC(x,y,z-e))/(2*e)];
    const k=-(Math.min(t,w+.02))*near1*deep*(w>.02?1:0);const s=swell(x,y,z);m.morph.set([G[0]*k-m.nor[i*3]*s*.8,G[1]*k*.3-m.nor[i*3+1]*s*.9,G[2]*k*.2],i*3)}
  out.gum=m;return out}
function sinusBlock(){const teeth=[at('U5',-9.15,0,-1),at('U7',10.45,0,-1)],out={},Y=25;
  const dT=(x,y,z)=>{let d=9;for(const t of teeth){const q=inv(t,x,y,z);if(near(q))d=Math.min(d,D(t.type,...q))}return d};
  const crest=x=>{let c=1.9+.6*Math.exp(-((x/4)**2));for(const t of teeth)c-=.8*Math.exp(-(((Math.abs(x-t.P[0])-t.hw)/1.5)**2));return c};
  const floor=(x,z)=>6.6+8.6*sstep(3.2,9.4,Math.abs(x-.4))+.06*z*z+.35*noise(x*.3,1,z*.3);
  const cav=(x,y,z)=>smax(smax((floor(x,z)-y)*.72,box(x,y,z,[0,16,0],[15.8,7,6.4],3),2),-9,.1);
  const solid=(x,y,z)=>smax(box(x,y,z,[0,24,-1],[18,23.2,7.4],1.6),crest(x)-y+.02*z*z,1.5);
  const bone=(x,y,z)=>{let d=smax(solid(x,y,z),y-Y,.5);if(d>1)return d;const c=cav(x,y,z),t=dT(x,y,z);d=smax(d,-c,.4);d=smax(d,z-CZ,.25);const depth=Math.min(y-crest(x),z+8.4,c,Y-y,18.6-Math.abs(x));
    if(depth>.8&&z>CZ-2.6&&t>.5){const s=foam(x,y,z,1.6,.34,.6)+.55*(1-sstep(.8,1.7,depth))+.5*(1-sstep(.5,1.1,t))+.6*sstep(1.6,2.6,CZ-z);d=smax(d,-s,.2)}return Math.max(d,-(t-.2))};
  const hole=(x,y,z)=>smax(Math.hypot(x,z)-2.16,-(12-y)-8,.4),bh=(x,y,z)=>Math.max(bone(x,y,z),-Math.max(Math.hypot(x,z)-2.16,y-9));
  const ax=(x,y,z)=>[z>CZ-.4?1:0,noise(x*.6,y*.6,z*.6)*.5+.5];
  out.bone=bake(mesh(bh,[-18.6,-1,-9],[18.6,25.6,1],.21),bh,{nf:bone,body:bone,occ:(x,y,z)=>Math.min(bone(x,y,z),dT(x,y,z)),e:.1,reach:3.5,aux:ax});
  const pl=(x,y,z)=>smax(Math.max(bone(x,y,z),Math.hypot(x,z)-2.25),y-9,.1);out.plugBone=bake(mesh(pl,[-2.7,.5,-2.7],[2.7,9.4,1],.17),pl,{nf:bone,body:bone,occ:bone,e:.1,reach:2.4,aux:ax});
  const gs=(x,y,z)=>{let d=smin(collar(teeth,[x,y,z],1.1),smax(box(x,y,z,[0,22,-1.2],[17.7,23.5,8.6],2.2),crest(x)-1.9-y,2),1.8);d=smax(d,y-9,1);if(d>1)return d;d=smax(d,z-CZ-.05,.2);return Math.max(d,-(solid(x,y,z)-.02),-(dT(x,y,z)-.02))};
  const gh=(x,y,z)=>Math.max(gs(x,y,z),-(Math.hypot(x,z)-2.16)),pg=(x,y,z)=>Math.max(gs(x,y,z),Math.hypot(x,z)-2.25);
  const go=(x,y,z)=>Math.min(gs(x,y,z),dT(x,y,z));
  out.gum=bake(mesh(gh,[-18.6,-4.6,-10.6],[18.6,10,1],.23),gh,{nf:gs,body:gs,occ:go,e:.12,reach:3,maxT:4,aux:ax});out.plugGum=bake(mesh(pg,[-2.7,-2,-2.7],[2.7,3.4,1],.17),pg,{nf:gs,body:gs,occ:go,e:.1,reach:3,maxT:4,aux:ax});
  const mem=(x,y,z)=>{const c=cav(x,y,z);return smax(smax(c+.05,-(c+.72),.1),z-CZ-.15,.15)};
  const rise=(x,z)=>smax(0,15-.03*x*x-floor(x,z),2.4)*(1-sstep(8.4,11.5,Math.abs(x-.4)));const lift=(x,y,z)=>rise(x,z)*clamp((23-y)/(23-floor(x,z)),0,1);
  const m=bake(mesh(mem,[-17,5,-8],[17,24,1.2],.23),mem,{occ:(x,y,z)=>Math.min(mem(x,y,z),bone(x,y,z)),e:.12,reach:4,maxT:2,aux:(x,y,z)=>[z>CZ-.3?1:0,noise(x*.5,y*.5,z*.5)*.5+.5]});
  m.morph=new Float32Array(m.pos.length);for(let i=0;i<m.pos.length;i+=3)m.morph[i+1]=lift(m.pos[i],m.pos[i+1],m.pos[i+2]);out.membrane=m;
  const nb=(x,y,z)=>{let d=smax(floor(x,z)-.4-y,y-(floor(x,z)+rise(x,z)-.12),.5)*.75;d=smax(d,box(x,y,z,[0,12,0],[9.4,9,6.2],2),.6);if(d>1)return d;d=smax(d,z-CZ-.02,.2);const dep=-d;if(z>CZ-2.6)d=smax(d,-(foam(x+40,y,z,1.35,.3,.55)+.4*(1-sstep(0,.6,CZ-z+.4))*0+.6*sstep(1.6,2.6,CZ-z)),.2);return Math.max(d,-(Math.hypot(x,z)-2.16))};
  out.newBone=bake(mesh(nb,[-9.5,5,-7.5],[9.5,17,1.2],.2),nb,{e:.1,reach:2.4,aux:ax});
  return out}
// ---------- veneers ----------
function veneer(k){const t=T[k],out={};const fac=(x,y,z)=>{const[c,b]=t.mid(clamp(y,-2,t.H));const m=.5+(t.H>8.8?2.2:1.2)*Math.pow(clamp(Math.abs(x)/t.hw,0,1),2.4);let r=smin(-(z-(c+.12*b))*1,(t.H-1.1-y),.5);return smax(r,m-y,.4)};// <0 inside veneer region
  const f=t.fn,g=toothGrid(k),d=(x,y,z)=>Math.abs(g.sample(x,y,z))>1.2?g.sample(x,y,z):f(x,y,z);
  const prep=(x,y,z)=>{const a=d(x,y,z);return smax(a,-smax(-(a+.55),fac(x,y,z),.25),.12)};
  const shell=(x,y,z)=>{const a=d(x,y,z);return smax(smax(a-.12,-(a+.52),.1),fac(x,y,z)+.04,.14)};
  const bb=[[-t.hw-1,-1.5,-5],[t.hw+1,t.H+1.3,6]],aux=(x,y)=>[crownMask(t,x,y),clamp(y/t.H,0,1)];
  out.prep=toothFin(k,bake(mesh(prep,[bb[0][0],-5,-6.5],bb[1],.17,{newton:2}),prep,{e:.09,reach:2.4,maxT:8,aux}));
  out.shell=toothFin(k,bake(mesh(shell,...bb,.14,{newton:2}),shell,{e:.08,reach:1.5,maxT:1.4,aux}));return out}
// ---------- airway relief ----------
const cr=(P,seg=10)=>{const o=[],n=P.length;for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];for(let s=0;s<seg;s++){const t=s/seg,t2=t*t,t3=t2*t;o.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3)))}}return o};
function poly2(P,h=.8,seg=10){const Q=cr(P,seg);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of Q){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}const M=14;
  const g=new Grid([x0-M,y0-M,0],[x1+M,y1+M,h],h);g.fill((x,y)=>{let d=1e9,s=1;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const e=[Q[j][0]-Q[i][0],Q[j][1]-Q[i][1]],w=[x-Q[i][0],y-Q[i][1]],t=clamp((w[0]*e[0]+w[1]*e[1])/(e[0]*e[0]+e[1]*e[1]+1e-9),0,1),bx=w[0]-e[0]*t,by=w[1]-e[1]*t;d=Math.min(d,bx*bx+by*by);const c1=y>=Q[i][1],c2=y<Q[j][1],c3=e[0]*w[1]>e[1]*w[0];if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s}return s*Math.sqrt(d)});return(x,y)=>g.sample(x,y,0)}
export const AIR={
 head:[[38,142],[-10,136],[-46,112],[-60,84],[-62,67],[-70,52],[-86,33],[-84,25],[-73,20],[-80,11],[-78,4],[-73,1],[-78,-5],[-76,-11],[-69,-17],[-74,-30],[-69,-43],[-50,-50],[-22,-55],[-8,-68],[-6,-96],[-12,-128],[80,-128],[74,-92],[78,-60],[100,-20],[116,30],[114,80],[86,122]],
 nasal:[[-77,24],[-66,34],[-60,50],[-40,60],[-8,60],[16,53],[25,42],[20,29],[4,24],[-30,23],[-58,21]],
 pharynx:[[14,46],[27,44],[33,24],[33,-6],[31,-34],[27,-56],[25,-80],[26,-134],[8,-134],[8,-82],[10,-62],[13,-46],[19,-26],[21,-6],[19,14],[12,30]],
 oral:[[-68,-1],[-62,13],[-40,19],[-10,18],[8,12],[22,-6],[20,-34],[12,-48],[-8,-50],[-34,-42],[-56,-26],[-64,-12]],
 palate:[[-66,14],[-60,20],[-30,22],[2,23],[4,18],[-28,16.5],[-52,14]],
 soft:[[2,23.5],[13,21],[21,11],[23.5,-2],[21,-9],[18,-5],[15,6],[7,14],[1,17.5]],
 tongue:[[-61,-3],[-52,8],[-32,13.5],[-8,12],[8,3],[15,-12],[16,-30],[9,-45],[-10,-46],[-34,-40],[-50,-27],[-57,-14]],
 chinbone:[[-66,-13],[-61,-11],[-57,-20],[-57,-36],[-62,-41],[-68,-38],[-69,-28],[-66,-20]],
 epi:[[8,-50],[11,-40],[17,-29],[20,-27],[19,-34],[15,-44],[13,-52]],
 brain:[[36,128],[0,124],[-32,106],[-46,82],[-42,68],[-20,64],[4,68],[20,60],[34,54],[52,46],[78,42],[98,56],[102,82],[84,112]]};
function airway(){const P={};for(const k in AIR)P[k]=poly2(AIR[k],k==='head'||k==='brain'?1.2:.6);const out={},ex=(d,z,h,k)=>smax(d,Math.abs(z)-h,k);
  const V=[];for(let i=0;i<6;i++){const t=i;V.push([46+i*1.2+Math.sin(i*.6)*2,20-i*20.5,-.05-.03*i])}
  const vert=(x,y,z)=>{let d=99;for(const[a,b,r]of V){const c=Math.cos(r),s=Math.sin(r),X=(x-a)*c+(y-b)*s,Y=-(x-a)*s+(y-b)*c;const q=box(X,Y,0,[0,0,0],[8.6,8.2,20],2.6)+.9*Math.exp(-((Y/4)**2));d=Math.min(d,q);d=Math.min(d,box(X,Y,0,[24,-4,0],[9,3.4,20],3))}return d};
  const cav=(x,y)=>Math.min(P.nasal(x,y),P.pharynx(x,y),P.oral(x,y));
  const head=(x,y,z)=>{let d=ex(P.head(x,y),z,11,5);if(d>3)return d;d=smax(d,-Math.max(cav(x,y),-(z+7)),1.4);d=smax(d,-Math.max(vert(x,y,z)-1,-(z+2)),1);d=smax(d,-Math.max(P.brain(x,y)-1.6,-(z+3)),2);d=smax(d,-Math.max(P.chinbone(x,y)-.8,-(z+2)),.8);return smax(d,-Math.max(P.palate(x,y)-.6,-(z+2)),.8)};
  const go=(n,f,bb,h,o={})=>out[n]=bake(mesh(f,...bb,h),f,{e:h*.5,reach:o.reach||9,maxT:o.maxT||14,occ:o.occ||f,aux:o.aux||((x,y,z)=>[z>8?1:0,noise(x*.12,y*.12,z*.12)*.5+.5])});
  go('head',head,[[-92,-130,-13],[120,146,13]],1.05,{reach:12,aux:(x,y,z)=>[sstep(-14,-1,P.head(x,y)),cav(x,y)<1.5?1:0]});
  const tongue=(x,y,z)=>ex(P.tongue(x,y)+.4,z-1,11.5,7)-.25*noise(x*.35,y*.35,z*.35);
  const scene=(x,y,z)=>Math.min(head(x,y,z),tongue(x,y,z));
  go('tongue',tongue,[[-66,-52,-12],[22,18,15]],.7,{occ:scene});
  go('palate',(x,y,z)=>ex(P.palate(x,y),z-1,9.5,2),[[-70,10,-11],[8,27,13]],.55);
  go('soft',(x,y,z)=>ex(P.soft(x,y),z-1,11,4),[[-3,-13,-12],[28,28,15]],.55);
  go('chin',(x,y,z)=>ex(P.chinbone(x,y),z-1,9.5,2),[[-73,-45,-11],[-53,-8,13]],.5);
  go('epi',(x,y,z)=>ex(P.epi(x,y)+.2,z-1,8,2.5),[[4,-56,-10],[24,-23,12]],.5);
  go('spine',(x,y,z)=>ex(vert(x,y,z),z,9,2.5),[[32,-96,-10],[88,34,10]],.8);
  const brain=(x,y,z)=>{const d=P.brain(x,y),w=2.4*noise(x*.05,y*.05,z*.05)+1.2*noise(x*.11+9,y*.11,z*.08);const g=Math.abs(Math.sin(x*.21+w*2.1+Math.sin(y*.17+w)*1.6));return ex(d,z-1,11.5,9)+1.5*Math.pow(1-g,3)};
  go('brain',brain,[[-52,38,-12],[108,132,16]],.85,{aux:(x,y,z)=>[1,0]});
  return out}
export const JOBS={
 ...Object.fromEntries(Object.keys(T).map(k=>['tooth_'+k,()=>({['tooth_'+k]:toothFin(k,tooth(k))})])),
 gumU:()=>({gumU:gumArch('upper')}),gumL:()=>({gumL:gumArch('lower')}),mandible:()=>({mandible:mandible()}),maxilla:()=>({maxilla:maxilla()}),
 full:()=>({gumE:gumEdent(),bridge:bridge()}),mandibleE:()=>({mandibleE:mandible(false)}),
 implant:implantBlock,lanap:lanapBlock,sinus:sinusBlock,airway,
 ...Object.fromEntries(['U1','U2','U3','U4'].map(k=>['ven_'+k,()=>{const v=veneer(k);return{['prep_'+k]:v.prep,['shell_'+k]:v.shell}}]))};
