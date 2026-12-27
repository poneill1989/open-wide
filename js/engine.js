import * as THREE from 'three';
import { xrayMaterial, NOISE } from './materials.js';
const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    r.autoClear = false; r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 800;
    this.maxDpr = this.mobile ? 1.6 : 1.75; this.dpr = Math.min(devicePixelRatio, this.maxDpr);
    this.env = this.makeEnv();
    const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...hf, samples: this.mobile ? 2 : 4 });
    this.xr = new THREE.WebGLRenderTarget(4, 4, { ...hf, depthBuffer: false });
    this.mips = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, { ...hf, depthBuffer: false }));
    this.ups = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, { ...hf, depthBuffer: false }));
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene().add(this.quad); this.qc = new THREE.Camera();
    this.down = pass(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
      vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;if(first>.5){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.5,4.5,l);}return c;}
      void main(){vec3 c=s(vec2(0))*.125+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = pass(`varying vec2 vUv;uniform sampler2D a,b;uniform vec2 px;uniform float k;
      void main(){vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;c+=texture2D(b,vUv+vec2(x,y)*px).rgb*w;}gl_FragColor=vec4(texture2D(a,vUv).rgb+c*k,1.);}`,
      { a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .85 } });
    const C = () => new THREE.Color();
    this.final = pass(`varying vec2 vUv;uniform sampler2D tS,tB,tX;uniform vec2 res;uniform vec3 e0,g0,e1,g1;uniform vec2 c0,c1;uniform float split,time,bloom,expo,veil,pxr,fall,bow;uniform vec4 lens;uniform float lensA;
      ${NOISE}
      vec3 toLin(vec3 c){return pow(c,vec3(2.2));}
      vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
      vec3 ground(vec2 uv,vec3 e,vec3 g,vec2 c){vec2 d=(uv-c)*vec2(res.x/res.y,1.);float r=length(d*vec2(.85,1.));float k=exp(-r*r*2.6);return mix(e,g,k);}
      void main(){vec2 uv=vUv;vec2 px=uv*res;float inL=0.,rim=0.;vec2 ld=px-lens.xy;float lr=length(ld);
        if(lensA>.001){float R=lens.z*lensA;inL=smoothstep(R+.8,R-.8,lr);float q=clamp(lr/R,0.,1.);rim=smoothstep(R-9.*lens.w,R-1.,lr)*inL;uv-=ld/res*pow(q,7.)*.16*inL;}
        float y=uv.y+bow*(uv.x-.5)*(uv.x-.5)*4.;float m=smoothstep(split-.0016,split+.0016,y); // 1 = above the edge
        vec3 bg=mix(ground(uv,e1,g1,c1),ground(uv,e0,g0,c0),m);
        vec4 s=texture2D(tS,uv)*veil;float un=s.a>.002?min(s.a,1.):1.;vec3 col=aces(s.rgb/un*expo);col=pow(col,vec3(1./2.2))*un;vec3 b=texture2D(tB,uv).rgb*bloom*veil;b=pow(b/(1.+b),vec3(1./2.2))*smoothstep(0.,.02,dot(b,vec3(1.)));
        vec3 o=bg*(1.-clamp(s.a,0.,1.))+col;
        float edgeShade=smoothstep(.05,0.,split-y)*(1.-m)*.10;o-=edgeShade*(1.-s.a);
        if(fall>0.)o=mix(o,mix(e1,e0,m),smoothstep(fall,fall-.21,uv.y)*.95);
        float hd=smoothstep(1.-118.*pxr/res.y,1.-30.*pxr/res.y,vUv.y);o=mix(o,mix(e1,e0,m),hd*.86*clamp(s.a,0.,1.));b*=1.-hd*.8;
        o=1.-(1.-clamp(o,0.,1.))*(1.-clamp(b,0.,1.));
        if(inL>0.){vec3 t=max(texture2D(tX,uv).rgb,0.);float I=1.-exp(-t.r);float soft=1.-exp(-t.b);float met=1.-exp(-t.g);
          float f=clamp(I*.80+soft*.30*(1.-I),0.,1.);f=mix(f,1.,met*.97);f=pow(f,.92);
          vec3 film=mix(vec3(.018,.034,.055),vec3(.55,.70,.80),smoothstep(0.,.62,f));film=mix(film,vec3(.97,.985,1.),smoothstep(.5,1.,f));
          film+=(h31(vec3(px*.9,floor(time*12.)))-.5)*.045;film*=1.-.35*pow(lr/lens.z,3.);
          film+=rim*vec3(.55,.78,.92)*.55;o=mix(o,film,inL);}
        if(lensA>.001){float R=lens.z*lensA;o+=exp(-abs(lr-R)*.12/lens.w)*(1.-inL)*vec3(.18,.28,.34)*.7;}
        vec2 v=vUv-.5;o*=1.-dot(v,v)*.28;o+=(h31(vec3(gl_FragCoord.xy,floor(time*24.)))-.5)*.022;
        gl_FragColor=vec4(o,1.);}`,
      { tS: { value: this.main.texture }, tB: { value: null }, tX: { value: this.xr.texture }, res: { value: new THREE.Vector2() }, e0: { value: C() }, g0: { value: C() }, e1: { value: C() }, g1: { value: C() }, c0: { value: new THREE.Vector2(.5, .5) }, c1: { value: new THREE.Vector2(.5, .5) }, split: { value: -1 }, bow: { value: 0 }, time: { value: 0 }, bloom: { value: .55 }, expo: { value: 1 }, pxr: { value: 1 }, veil: { value: 1 }, fall: { value: 0 }, lens: { value: new THREE.Vector4(0, 0, 100, 1) }, lensA: { value: 0 } });
    this.resize();
  }
  makeEnv() { // a photographer's studio: softboxes in the dark, for wet highlights
    const s = new THREE.Scene(), add = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float t=p.y*.5+.5;gl_FragColor=vec4(mix(vec3(.16,.10,.10),vec3(.46,.47,.52),t*t),1.);}' })));
    add(15, 8, -7, 14, 11, 0xfff4e6, 5.2); add(3.4, 22, 19, 3, 6, 0xe8f1ff, 5); add(2.4, 16, -20, 1, 3, 0xffe2cf, 3.6); add(22, 3, 0, -13, 12, 0xffb9a5, 1.4); add(12, 10, 3, 8, -20, 0xcfe0ff, 2.6); add(4.4, 2, 6, 7, 18, 0xffffff, 7);
    const g = new THREE.PMREMGenerator(this.r), t = g.fromScene(s, .012).texture; g.dispose(); return t;
  }
  resize() {
    const w = this.w = innerWidth, h = this.h = this.r.domElement.clientHeight || innerHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false);
    const W = Math.floor(w * this.dpr), H = Math.floor(h * this.dpr); this.W = W; this.H = H; this.main.setSize(W, H); this.xr.setSize(W, H);
    this.mips.forEach((m, i) => m.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1))); this.ups.forEach((m, i) => m.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1)));
    this.final.uniforms.res.value.set(W, H);
  }
  blit(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  // views: [{scene,camera,ref}], lens {x,y,r,a} in css px
  render(views, lens, t) {
    const r = this.r, F = this.final.uniforms; r.info.reset(); F.pxr.value = this.dpr;
    r.setRenderTarget(this.main); r.clear();
    views.forEach((v, i) => { if (i) r.clearDepth(); r.render(v.scene, v.camera); });
    if (!views.length) r.render(this.none ||= new THREE.Scene(), this.qc);
    F.lensA.value = lens.a;
    if (lens.a > .001) {
      const R = lens.r * this.dpr * lens.a + 4, x = lens.x * this.dpr, y = this.H - lens.y * this.dpr;
      F.lens.value.set(x, y, lens.r * this.dpr, this.dpr);
      this.xr.scissorTest = true; this.xr.scissor.set(Math.max(0, x - R), Math.max(0, y - R), Math.min(R * 2, this.W), Math.min(R * 2, this.H)); this.xr.viewport.set(0, 0, this.W, this.H);
      r.setRenderTarget(this.xr); r.clear();
      for (const v of views) { xrayMaterial.ref.value = v.ref; const back = []; const hid = [];
        v.scene.traverse(o => { if (o.isLight) return; if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { if (o.userData.xr) { back.push([o, o.material]); o.material = o.userData.xr; if (o.userData.xrOnly) { o.visible = true; hid.push(o); } } else if (o.visible) { back.push([o, o.material]); o.visible = false; hid.push([o]); } } });
        const e = v.scene.environment, sm = r.shadowMap.autoUpdate; v.scene.environment = null; r.shadowMap.autoUpdate = false; r.render(v.scene, v.camera); v.scene.environment = e; r.shadowMap.autoUpdate = sm;
        for (const [o, m] of back) o.material = m; for (const o of hid) Array.isArray(o) ? o[0].visible = true : o.visible = false; }
    }
    let src = this.main.texture, W = this.W, H = this.H;
    this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = src; u.px.value.set(1 / W, 1 / H); u.first.value = i ? 0 : 1; this.blit(this.down, m); src = m.texture; W = m.width; H = m.height; });
    let b = this.mips[5].texture, bw = this.mips[5];
    for (let i = 4; i >= 0; i--) { const u = this.up.uniforms; u.a.value = this.mips[i].texture; u.b.value = b; u.px.value.set(1 / bw.width, 1 / bw.height); this.blit(this.up, this.ups[i]); b = this.ups[i].texture; bw = this.ups[i]; }
    F.tB.value = b; F.time.value = t; this.blit(this.final, null);
  }
}
