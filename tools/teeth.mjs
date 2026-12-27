// Parametric tooth forms, in mm. Local frame: +y to the chewing edge, +z to the cheek/lip, -x mesial, y=0 at the enamel-root line.
import {clamp,lerp,sstep,smin,smax,spline,roundCone,noise} from './sdf.mjs';
const single=o=>{const w=spline(o.w),f=spline(o.f),l=spline(o.l),n=spline(o.n||[[-6,2],[0,2.2],[o.H*.5,2.6],[o.H,3.4]]);const bend=o.bend||.8;
  return{...o,mid:y=>[(f(y)+l(y))/2,(f(y)-l(y))/2],hw:Math.max(...o.w.map(q=>q[1])),fn:(x,y,z)=>{
    const ry=clamp(-y/o.R,0,1.2);x-=bend*ry*ry;
    const yy=clamp(y,-o.R,o.H),W=Math.max(w(yy),.08),F=f(yy),L=l(yy),b=Math.max((F-L)/2,.08),c=(F+L)/2,N=n(yy);
    let zz=z-c;const cr=sstep(.5,o.H*.4,y);
    if(o.lobes&&zz>0)zz+=cr*o.lobes*(Math.exp(-((x+o.lx)**2)/.55)+Math.exp(-((x-o.lx)**2)/.55));
    if(o.ridge&&zz>0)zz-=cr*o.ridge*Math.exp(-(x*x)/1.6);
    const u=Math.abs(x)/W,v=Math.abs(zz)/b,r=Math.pow(Math.pow(u,N)+Math.pow(v,N)+1e-9,1/N);
    let d=(r-1)*Math.min(W,b);
    d=smax(d,(y-o.top(x,z))*.8,o.k||.7);
    return Math.max(d,-(y+o.R))}}};
const cusps=(list,s,rr,floor)=>(x,z)=>{let h=floor;for(const c of list){const dx=x-c[0],dz=z-c[1];h=smax(h,c[2]-s*(Math.sqrt(dx*dx+dz*dz+rr*rr)-rr),.22)}return h};
const molar=o=>{const w=spline(o.w),f=spline(o.f),l=spline(o.l);const top=cusps(o.cusps,o.slope||.62,.7,o.H-2.7);
  return{...o,top,mid:y=>[(f(y)+l(y))/2,(f(y)-l(y))/2],hw:Math.max(...o.w.map(q=>q[1])),fn:(x,y,z)=>{
    const yy=clamp(y,-5,o.H),W=w(yy),F=f(yy),L=l(yy),b=(F-L)/2,c=(F+L)/2,N=lerp(2.5,3.1,sstep(0,4,y));
    const g=sstep(1,o.H*.7,y);let zz=z-c+(o.skew||0)*x;
    if(z>c)for(const q of o.bg||[])zz+=g*.38*Math.exp(-((x-q)**2)/.5);else for(const q of o.lg||[])zz-=g*.32*Math.exp(-((x-q)**2)/.5);
    const r=Math.pow(Math.pow(Math.abs(x)/W,N)+Math.pow(Math.abs(zz)/b,N)+1e-9,1/N);
    let d=(r-1)*Math.min(W,b);
    d=smax(d,(y-top(x,z)-.05*noise(x*1.4,3,z*1.4))*.78,.75);
    d=smax(d,-(y+3.4),1);
    let ro=9;for(const q of o.roots){const t=clamp(-y/o.R,0,1.1);ro=Math.min(ro,roundCone(x-(q.bend||0)*t*t,y,z,q.a,q.b,q.r1,q.r2,q.ez||1))}
    return smin(d,ro,1.3)}}};
export const T={
 U1:single({H:10.6,R:13,w:[[-13,.5],[-8,1.9],[-3,2.8],[0,3.15],[3,3.75],[7.5,4.3],[10.6,4.15]],f:[[-13,.4],[-6,2.4],[0,3.3],[2.5,3.75],[6,3.3],[10.6,1.5]],l:[[-13,-.4],[-6,-2.5],[0,-3.3],[2,-3.5],[5,-1.4],[8,-.2],[10.6,.35]],lobes:.16,lx:1.35,top:(x)=>10.5-.035*x*x-.5*sstep(2.4,4.4,x)-.12*sstep(3.2,4.3,-x)+.05*Math.cos(x*2.3)}),
 U2:single({H:9.1,R:13,w:[[-13,.4],[-8,1.5],[-3,2.1],[0,2.35],[3,2.8],[6.2,3.3],[9.1,3]],f:[[-13,.4],[-6,2.1],[0,2.9],[2.2,3.3],[5.5,2.9],[9.1,1.3]],l:[[-13,-.4],[-6,-2.2],[0,-2.9],[2,-3.1],[4.6,-1.2],[7,-.15],[9.1,.25]],lobes:.13,lx:1,top:(x)=>9-.05*x*x-.7*sstep(1.4,3.3,x)-.25*sstep(2.2,3.3,-x)}),
 U3:single({H:10.2,R:17,w:[[-17,.5],[-9,2],[-3,2.6],[0,2.85],[3,3.3],[6,3.85],[10.2,2.6]],f:[[-17,.4],[-8,3],[0,3.9],[3,4.4],[6.5,3.6],[10.2,1.3]],l:[[-17,-.4],[-8,-3],[0,-3.9],[2.4,-4.1],[5.6,-2],[8,-.5],[10.2,0]],ridge:.35,k:.8,top:(x,z)=>10.3-.62*(Math.sqrt((x+.25)**2+.25)-.5)-.12*Math.max(0,x)}),
 U4:molar({H:8.4,R:14,w:[[-5,2],[0,2.5],[2.5,3.1],[5.2,3.55],[8.4,3]],f:[[-5,3.4],[0,4.1],[2.4,4.6],[5,4.2],[8.4,3]],l:[[-5,-3.4],[0,-4],[2.4,-4.5],[5,-4.4],[8.4,-3.2]],cusps:[[.1,2.7,8.5],[-.35,-2.5,7.4]],roots:[{a:[0,-2,1.8],b:[.3,-14,2.2],r1:1.6,r2:.5},{a:[0,-2,-1.8],b:[.3,-13.5,-2],r1:1.6,r2:.5}]}),
 U5:molar({H:7.7,R:14,w:[[-5,2],[0,2.5],[2.5,3],[4.8,3.4],[7.7,2.9]],f:[[-5,3.2],[0,3.9],[2.4,4.4],[5,4],[7.7,2.9]],l:[[-5,-3.2],[0,-3.9],[2.4,-4.4],[5,-4.2],[7.7,-3.1]],cusps:[[0,2.5,7.7],[-.3,-2.5,7.3]],roots:[{a:[0,-2,0],b:[.6,-14,0],r1:2,r2:.55,ez:1.8}]}),
 U6:molar({H:7.6,R:12.5,skew:.12,w:[[-5,3.7],[0,4.1],[2.5,4.8],[4.8,5.2],[7.6,4.5]],f:[[-5,4.2],[0,5],[2.2,5.6],[4.6,5],[7.6,3.7]],l:[[-5,-4.4],[0,-5],[2.4,-5.7],[4.8,-5.3],[7.6,-4]],bg:[-.2],lg:[1.2],cusps:[[-2.7,3.1,7.6],[2.3,3,7.3],[-1.7,-2.8,7.8],[2.9,-3.1,6.7],[.3,.4,6.2]],roots:[{a:[-2.4,-2,2.4],b:[-3.1,-12.3,3.6],r1:1.7,r2:.5,ez:1.3,bend:.8},{a:[2.2,-2,2.3],b:[3,-11.6,3.2],r1:1.5,r2:.45,bend:-.6},{a:[.1,-2,-2.3],b:[.3,-13.4,-5],r1:2,r2:.65}]}),
 U7:molar({H:7,R:11.5,skew:.1,w:[[-5,3.5],[0,3.9],[2.5,4.5],[4.6,4.8],[7,4]],f:[[-5,4],[0,4.9],[2.2,5.4],[4.4,4.8],[7,3.5]],l:[[-5,-4],[0,-4.8],[2.4,-5.4],[4.6,-5],[7,-3.7]],bg:[0],lg:[1.2],cusps:[[-2.4,3,7],[2.1,2.8,6.6],[-1.4,-2.7,7.1],[2.6,-2.8,5.9]],roots:[{a:[-2,-2,2.2],b:[-2.2,-11.3,2.8],r1:1.6,r2:.5,ez:1.2,bend:.7},{a:[1.9,-2,2.1],b:[2.4,-10.8,2.4],r1:1.45,r2:.45},{a:[.1,-2,-2.1],b:[.3,-12,-4],r1:1.9,r2:.6}]}),
 L1:single({H:8.9,R:12.5,w:[[-12.5,.4],[-6,1.2],[0,1.75],[4,2.35],[7.6,2.65],[8.9,2.55]],f:[[-12.5,.4],[-6,2.1],[0,2.8],[2,3.05],[5.4,2.3],[8.9,.8]],l:[[-12.5,-.4],[-6,-2.2],[0,-2.85],[2,-2.9],[5,-1.3],[8.9,-.35]],lobes:.05,lx:.8,top:(x)=>8.8-.03*x*x-.1*sstep(1.6,2.6,Math.abs(x))}),
 L2:single({H:9.3,R:13.5,w:[[-13.5,.4],[-6,1.35],[0,1.95],[4,2.6],[7.8,2.95],[9.3,2.8]],f:[[-13.5,.4],[-6,2.2],[0,3],[2,3.25],[5.4,2.4],[9.3,.8]],l:[[-13.5,-.4],[-6,-2.3],[0,-3],[2,-3.05],[5,-1.4],[9.3,-.35]],lobes:.05,lx:.9,top:(x)=>9.2-.03*x*x-.3*sstep(1.4,2.9,x)}),
 L3:single({H:10.8,R:16,w:[[-16,.45],[-8,1.8],[0,2.65],[4,3.1],[7,3.5],[10.8,2.3]],f:[[-16,.4],[-8,2.8],[0,3.8],[2.4,4.1],[6.5,3],[10.8,.9]],l:[[-16,-.4],[-8,-2.8],[0,-3.7],[2.4,-3.8],[6,-1.8],[10.8,-.2]],ridge:.25,k:.8,top:(x)=>10.8-.6*(Math.sqrt((x+.35)**2+.25)-.5)-.15*Math.max(0,x)}),
 L4:molar({H:8.7,R:14,w:[[-5,2],[0,2.5],[2.5,3.1],[5.4,3.5],[8.7,2.7]],f:[[-5,2.9],[0,3.5],[2.4,4.1],[5.4,3.4],[8.7,1.9]],l:[[-5,-2.9],[0,-3.4],[2.6,-3.8],[5,-3.6],[8.7,-2.4]],cusps:[[-.1,1.3,8.8],[-.3,-2.4,6.2]],roots:[{a:[0,-2,0],b:[.5,-14,0],r1:1.95,r2:.5,ez:1.45}]}),
 L5:molar({H:8.1,R:14.5,w:[[-5,2.1],[0,2.6],[2.5,3.2],[5.2,3.6],[8.1,3.1]],f:[[-5,3],[0,3.6],[2.4,4.2],[5.2,3.6],[8.1,2.3]],l:[[-5,-3],[0,-3.6],[2.6,-4],[5,-3.9],[8.1,-2.9]],cusps:[[-.1,1.7,8.2],[-1.2,-2.4,7.3],[1.7,-2.3,6.9]],roots:[{a:[0,-2,0],b:[.6,-14.5,0],r1:2.05,r2:.55,ez:1.5}]}),
 L6:molar({H:7.6,R:14,w:[[-5,4],[0,4.5],[2.5,5.2],[4.8,5.65],[7.6,4.9]],f:[[-5,3.8],[0,4.6],[2,5.3],[4.6,4.6],[7.6,3.2]],l:[[-5,-3.8],[0,-4.5],[2.6,-5],[4.8,-4.9],[7.6,-3.8]],bg:[-1.2,2.3],lg:[-.2],cusps:[[-3.1,2.6,7.4],[.6,2.8,7.2],[3.7,1.6,6.9],[-2.8,-2.8,7.7],[2.2,-2.8,7.4]],roots:[{a:[-2.8,-2,0],b:[-3.6,-14,0],r1:1.75,r2:.55,ez:2,bend:.9},{a:[2.6,-2,0],b:[3.5,-13,0],r1:1.75,r2:.6,ez:1.7,bend:-.3}]}),
 L7:molar({H:7.1,R:13,w:[[-5,3.8],[0,4.3],[2.5,4.9],[4.6,5.3],[7.1,4.5]],f:[[-5,3.7],[0,4.5],[2,5.1],[4.4,4.5],[7.1,3.1]],l:[[-5,-3.7],[0,-4.4],[2.6,-4.9],[4.6,-4.7],[7.1,-3.6]],bg:[0],lg:[0],cusps:[[-2.5,2.5,7],[2.4,2.4,6.8],[-2.5,-2.6,7.3],[2.4,-2.6,6.9]],roots:[{a:[-2.5,-2,0],b:[-2.6,-13,0],r1:1.75,r2:.55,ez:1.9,bend:.9},{a:[2.4,-2,0],b:[2.6,-12,0],r1:1.7,r2:.55,ez:1.6}]}),
};
// enamel mask: 1 on crown, 0 on root, with the scalloped enamel line
export const crownMask=(t,x,y)=>sstep(-.35,.35,y-(t.H>8.5?1.5:.8)*Math.pow(clamp(Math.abs(x)/t.hw,0,1),2)*(y>-3?1:0));
// arch layout ----------------------------------------------------------
export function archCurve({c,k,z0}){const pts=[];let s=0,px=0,pz=z0;for(let x=0;x<=34;x+=.05){const z=z0-k*(Math.cosh(x/c)-1);s+=Math.hypot(x-px,z-pz);pts.push([x,z,s]);px=x;pz=z}return{pts,at(S){let i=1;while(i<pts.length-1&&pts[i][2]<S)i++;const a=pts[i-1],b=pts[i],t=(S-a[2])/(b[2]-a[2]||1),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return{x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),tx:dx/l,tz:dz/l}}}}
export const UP=archCurve({c:8.6,k:4.6,z0:0}),LO=archCurve({c:8.2,k:4.7,z0:-2.6});
const spec={upper:[['U1',11,0,-1.6],['U2',10,1.5,-1],['U3',2,3,-1],['U4',-3,2,-.2],['U5',-4,1,.3],['U6',-6,0,.3],['U7',-8,-2,.6]],lower:[['L1',7,0,-1.2],['L2',5,1,-1.5],['L3',0,3,-2],['L4',-7,3,-.9],['L5',-10,3,-.4],['L6',-14,4,0],['L7',-17,6,.3]]};
const mul=(a,b)=>{const o=Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[r*3+c]=a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c];return o};
const t0=o=>T[o.type];
export function layout(arch){const C=arch==='upper'?UP:LO,S=arch==='upper'?-1:1,out=[];
  const CY={U1:7.5,U2:6.2,U3:6,U4:5.2,U5:4.8,U6:4.8,U7:4.6,L1:7.6,L2:7.8,L3:7,L4:5.4,L5:5.2,L6:4.8,L7:4.6};
  for(const side of[1,-1]){let s=0,prev=null;for(const[type,torque,tip,dy]of spec[arch]){const t=T[type],make=S0=>{const q=C.at(S0);
    const a=torque*Math.PI/180,b=tip*Math.PI/180;
    // world = P + x*tangent + y*up + z*outward
    const Rx=[1,0,0,0,Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a)],Rz=[Math.cos(b),-Math.sin(b),0,Math.sin(b),Math.cos(b),0,0,0,1];
    const outX=-q.tz*side,outZ=q.tx; const W=[q.tx*side,0,outX, 0,S,0, q.tz,0,outZ];
    return{type,side,arch,R:mul(W,mul(Rx,Rz)),P:[q.x*side,dy*S,q.z],hw:t.hw,s:S0}};
    const pt=(o,k)=>{const c=[k*t0(o).hw*.99,CY[o.type],t0(o).mid(CY[o.type])[0]],r=o.R;return[(r[0]*c[0]+r[1]*c[1]+r[2]*c[2]+o.P[0])*side,r[6]*c[0]+r[7]*c[1]+r[8]*c[2]+o.P[2]]};
    // gap between the neighbour's far contact and our near contact, measured along the arch
    const gap=o=>{const m=pt(o,-1);if(!prev)return m[0];const p=pt(prev,1),d=[o.R[0]*side,o.R[6]];return(m[0]-p[0])*d[0]+(m[1]-p[1])*d[1]};
    let lo=s-3,hi=s+t.hw*2+4;for(let i=0;i<30;i++){const md=(lo+hi)/2;gap(make(Math.max(0,md)))<0?lo=md:hi=md}
    const o=make((lo+hi)/2);out.push(o);prev=o;s=o.s+t.hw*.6}}
  return out}
export const inv=(o,x,y,z)=>{x-=o.P[0];y-=o.P[1];z-=o.P[2];const r=o.R;return[r[0]*x+r[3]*y+r[6]*z,r[1]*x+r[4]*y+r[7]*z,r[2]*x+r[5]*y+r[8]*z]};
