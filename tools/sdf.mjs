// Small signed-distance toolkit: grids, redistancing, surface nets, baked AO + thickness.
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const smax=(a,b,k)=>-smin(-a,-b,k);
export function spline(p){ // monotone cubic
  const n=p.length,x=p.map(q=>q[0]),y=p.map(q=>q[1]),d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((y[i+1]-y[i])/(x[i+1]-x[i]));
  m[0]=d[0];m[n-1]=d[n-2];
  for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);
  return t=>{ if(t<=x[0])return y[0]; if(t>=x[n-1])return y[n-1];
    let i=0;while(t>x[i+1])i++; const h=x[i+1]-x[i],s=(t-x[i])/h,s2=s*s,s3=s2*s;
    return (2*s3-3*s2+1)*y[i]+(s3-2*s2+s)*h*m[i]+(-2*s3+3*s2)*y[i+1]+(s3-s2)*h*m[i+1]};
}
export function hash(x,y,z){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,2147483647-1234567);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
export function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let u=x-X,v=y-Y,w=z-Z;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const L=lerp;return L(L(L(hash(X,Y,Z),hash(X+1,Y,Z),u),L(hash(X,Y+1,Z),hash(X+1,Y+1,Z),u),v),L(L(hash(X,Y,Z+1),hash(X+1,Y,Z+1),u),L(hash(X,Y+1,Z+1),hash(X+1,Y+1,Z+1),u),v),w)*2-1}
export function foam(x,y,z,s,r0,r1){ // union of jittered spheres → spongy bone
  x/=s;y/=s;z/=s;const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let d=9;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const a=X+i,b=Y+j,c=Z+k;
    const dx=a+.15+.7*hash(a,b,c)-x,dy=b+.15+.7*hash(a+57,b,c)-y,dz=c+.15+.7*hash(a,b+91,c)-z;
    d=smin(d,Math.sqrt(dx*dx+dy*dy+dz*dz)-lerp(r0,r1,hash(a,b,c+33)),.12)}
  return d*s}
export function roundCone(px,py,pz,a,b,r1,r2,ez=1){const bx=b[0]-a[0],by=b[1]-a[1],bz=(b[2]-a[2])/ez,x=px-a[0],y=py-a[1],z=(pz-a[2])/ez;
  const t=clamp((x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz),0,1);const dx=x-bx*t,dy=y-by*t,dz=z-bz*t;return Math.sqrt(dx*dx+dy*dy+dz*dz)-lerp(r1,r2,t)}
export const ellipsoid=(x,y,z,a,b,c)=>{const k0=Math.hypot(x/a,y/b,z/c),k1=Math.hypot(x/(a*a),y/(b*b),z/(c*c));return k1<1e-9?-Math.min(a,b,c):k0*(k0-1)/k1};

export class Grid{
  constructor(min,max,h){this.min=min;this.h=h;this.n=[0,1,2].map(i=>Math.ceil((max[i]-min[i])/h)+1);this.d=new Float32Array(this.n[0]*this.n[1]*this.n[2])}
  fill(f){const[a,b,c]=this.n,{min:m,h,d}=this;let i=0;for(let z=0;z<c;z++)for(let y=0;y<b;y++)for(let x=0;x<a;x++)d[i++]=f(m[0]+x*h,m[1]+y*h,m[2]+z*h);return this}
  sample(x,y,z){const{min:m,h,n,d}=this;let X=(x-m[0])/h,Y=(y-m[1])/h,Z=(z-m[2])/h,o=0;
    const cx=clamp(X,0,n[0]-1.001),cy=clamp(Y,0,n[1]-1.001),cz=clamp(Z,0,n[2]-1.001);
    if(cx!==X||cy!==Y||cz!==Z)o=Math.hypot(X-cx,Y-cy,Z-cz)*h;
    const i=cx|0,j=cy|0,k=cz|0,u=cx-i,v=cy-j,w=cz-k,a=n[0],ab=a*n[1],p=i+j*a+k*ab;
    const q=(d[p]*(1-u)+d[p+1]*u)*(1-v)+(d[p+a]*(1-u)+d[p+a+1]*u)*v,r=(d[p+ab]*(1-u)+d[p+ab+1]*u)*(1-v)+(d[p+ab+a]*(1-u)+d[p+ab+a+1]*u)*v;
    return q*(1-w)+r*w+o}
  redistance(){const{n,h,d}=this,[a,b,c]=n,ab=a*b,N=d.length,o=new Float32Array(N).fill(1e3);
    const idx=(x,y,z)=>x+y*a+z*ab;
    for(let z=0;z<c;z++)for(let y=0;y<b;y++)for(let x=0;x<a;x++){const i=idx(x,y,z),v=d[i];let s=0;
      const t=(j)=>{const w=d[j];return v*w<=0&&v!==w?Math.abs(v/(v-w)):9};
      const tx=Math.min(x?t(i-1):9,x<a-1?t(i+1):9),ty=Math.min(y?t(i-a):9,y<b-1?t(i+a):9),tz=Math.min(z?t(i-ab):9,z<c-1?t(i+ab):9);
      if(tx<2)s+=1/(tx*tx+1e-9);if(ty<2)s+=1/(ty*ty+1e-9);if(tz<2)s+=1/(tz*tz+1e-9);if(s)o[i]=h/Math.sqrt(s)}
    const fix=o.map(v=>v<1e3?1:0);
    for(let s=0;s<8;s++){const sx=s&1,sy=s&2,sz=s&4;
      for(let zz=0;zz<c;zz++){const z=sz?c-1-zz:zz;for(let yy=0;yy<b;yy++){const y=sy?b-1-yy:yy;for(let xx=0;xx<a;xx++){const x=sx?a-1-xx:xx,i=idx(x,y,z);if(fix[i])continue;
        let A=Math.min(x?o[i-1]:1e3,x<a-1?o[i+1]:1e3),B=Math.min(y?o[i-a]:1e3,y<b-1?o[i+a]:1e3),C=Math.min(z?o[i-ab]:1e3,z<c-1?o[i+ab]:1e3),q;
        if(A>B){q=A;A=B;B=q}if(B>C){q=B;B=C;C=q}if(A>B){q=A;A=B;B=q}
        let u=A+h;if(u>B){u=(A+B+Math.sqrt(Math.max(0,2*h*h-(A-B)**2)))/2;if(u>C){const S=A+B+C;u=(S+Math.sqrt(Math.max(0,S*S-3*(A*A+B*B+C*C-h*h))))/3}}
        if(u<o[i])o[i]=u}}}}
    for(let i=0;i<N;i++)d[i]=d[i]<0?-o[i]:o[i];return this}
}
// naive surface nets on f sampled at spacing h
export function mesh(f,min,max,h,{newton=1}={}){
  const g=new Grid(min,max,h).fill(f),[a,b,c]=g.n,ab=a*b,d=g.d,id=new Int32Array(d.length).fill(-1),P=[],I=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let z=0;z<c-1;z++)for(let y=0;y<b-1;y++)for(let x=0;x<a-1;x++){const i=x+y*a+z*ab;
    const v=[d[i],d[i+1],d[i+a],d[i+a+1],d[i+ab],d[i+ab+1],d[i+ab+a],d[i+ab+a+1]];let m=0;for(let k=0;k<8;k++)if(v[k]<0)m|=1<<k;if(m===0||m===255)continue;
    let sx=0,sy=0,sz=0,n=0;for(const[p,q]of E){if((v[p]<0)===(v[q]<0))continue;const t=v[p]/(v[p]-v[q]);sx+=lerp(p&1,q&1,t);sy+=lerp(p>>1&1,q>>1&1,t);sz+=lerp(p>>2,q>>2,t);n++}
    id[i]=P.length/3;P.push(min[0]+(x+sx/n)*h,min[1]+(y+sy/n)*h,min[2]+(z+sz/n)*h)}
  const quad=(p,q,r,s,flip)=>{if(p<0||q<0||r<0||s<0)return;flip?I.push(p,r,q,p,s,r):I.push(p,q,r,p,r,s)};
  for(let z=1;z<c-1;z++)for(let y=1;y<b-1;y++)for(let x=1;x<a-1;x++){const i=x+y*a+z*ab,s=d[i]<0;
    if(s!==(d[i+1]<0))quad(id[i],id[i-a],id[i-a-ab],id[i-ab],!s);
    if(s!==(d[i+a]<0))quad(id[i],id[i-ab],id[i-ab-1],id[i-1],!s);
    if(s!==(d[i+ab]<0))quad(id[i],id[i-1],id[i-1-a],id[i-a],!s)}
  const pos=new Float32Array(P);
  for(let k=0;k<newton;k++)for(let i=0;i<pos.length;i+=3){const[x,y,z]=[pos[i],pos[i+1],pos[i+2]],v=f(x,y,z),G=grad(f,x,y,z,h*.4),l2=G[0]**2+G[1]**2+G[2]**2;if(l2<1e-6)continue;const s=clamp(v/l2,-h*.6,h*.6)*.8;pos[i]-=G[0]*s;pos[i+1]-=G[1]*s;pos[i+2]-=G[2]*s}
  return{pos,idx:new Uint32Array(I)}
}
export function grad(f,x,y,z,e){return[(f(x+e,y,z)-f(x-e,y,z))/(2*e),(f(x,y+e,z)-f(x,y-e,z))/(2*e),(f(x,y,z+e)-f(x,y,z-e))/(2*e)]}
const DIRS=(()=>{const o=[],n=20,g=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const y=1-(i+.5)/n*.95,r=Math.sqrt(1-y*y);o.push([Math.cos(g*i)*r,y,Math.sin(g*i)*r])}return o})();
// normals from the field, AO against `occ`, thickness through `body`
export function bake(m,f,{nf=null,occ=f,body=f,e=.12,reach=5,maxT=6,aux=()=>[1,0]}={}){
  const n=m.pos.length/3,nor=new Float32Array(n*3),aux4=new Uint8Array(n*4);
  for(let i=0;i<n;i++){const x=m.pos[i*3],y=m.pos[i*3+1],z=m.pos[i*3+2],G=grad(nf&&Math.abs(nf(x,y,z))<.05?nf:f,x,y,z,e),l=Math.hypot(...G)||1,nx=G[0]/l,ny=G[1]/l,nz=G[2]/l;nor.set([nx,ny,nz],i*3);
    let ux=Math.abs(nx)>.8?0:1,uy=1-ux,uz=0;let tx=uy*nz-uz*ny,ty=uz*nx-ux*nz,tz=ux*ny-uy*nx;const tl=Math.hypot(tx,ty,tz);tx/=tl;ty/=tl;tz/=tl;const bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx;
    let o=0,wt=0;for(const[a,b,c]of DIRS){const dx=tx*a+nx*b+bx*c,dy=ty*a+ny*b+by*c,dz=tz*a+nz*b+bz*c;let t=.15,v=1;for(let s=0;s<9&&t<reach;s++){const q=occ(x+nx*.08+dx*t,y+ny*.08+dy*t,z+nz*.08+dz*t);v=Math.min(v,clamp(.5+3.2*q/t,0,1));if(v<=0)break;t+=Math.max(q*.9,.22+t*.12)}const fall=clamp(t/reach,0,1);o+=b*Math.max(v,fall*fall*.6);wt+=b}
    let t=.1;for(let s=0;s<24&&t<maxT;s++){const q=body(x-nx*t,y-ny*t,z-nz*t);if(q>0)break;t+=Math.max(.1,-q)}
    const A=aux(x,y,z,nx,ny,nz);aux4.set([255*clamp(o/wt,0,1),255*clamp(t/maxT,0,1),255*clamp(A[0],0,1),255*clamp(A[1]??0,0,1)],i*4)}
  return Object.assign(m,{nor,aux:aux4})
}
