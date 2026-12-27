import * as THREE from 'three';
export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}`;
// every tissue shares: baked occlusion, thickness-driven translucency, procedural bump, dissolve, ghosting
const KINDS = {
  enamel: {
    p: { roughness: .3, clearcoat: .8, clearcoatRoughness: .07, ior: 1.55, specularIntensity: .7 },
    decl: `uniform vec3 uShade;uniform float uStain;uniform float uPorcelain;`,
    color: `float crown=vAux.z,hh=vAux.w;
      vec3 en=mix(uShade*vec3(.97,.86,.68),uShade,smoothstep(.0,.55,hh));
      en=mix(en,uShade*vec3(.80,.88,.98),smoothstep(.72,1.,hh)*(1.-thick)*.55);
      en*=.97+.05*fbm(vP*vec3(2.4,.5,2.4));
      float st=smoothstep(.38,.72,fbm(vP*vec3(.55,.28,.55)+3.))*.6+smoothstep(.5,0.,hh)*.8+smoothstep(.62,.8,vn(vP*1.5+9.))*.35;
      en=mix(en,en*vec3(.78,.55,.27),clamp(st*uStain,0.,.92));
      vec3 root=mix(vec3(.80,.63,.41),vec3(.70,.49,.29),fbm(vP*vec3(1.6,.5,1.6)));
      diffuseColor.rgb=mix(root,en,crown);`,
    bump: `mix(vn(p*vec3(3.,1.2,3.))*.07,vn(p*vec3(.5,4.2,.5))*.010+vn(p*1.7)*.022+uStain*(vn(p*1.6)*.16+vn(p*4.)*.03),vAux.z)`, rough: `roughnessFactor=mix(.62,roughnessFactor+uStain*.18,vAux.z);`,
    sss: `vec3(1.,.80,.56)*.30*vAux.z`, tint: `vec3(.92,.74,.58)`, cc: `material.clearcoat*=vAux.z;`,
  },
  gum: {
    p: { roughness: .5, clearcoat: .55, clearcoatRoughness: .24, ior: 1.4 },
    decl: `uniform float uInflame;uniform float uCut;uniform float uRecede;`,
    color: `if(uRecede>.5&&vP.y<-2.4&&abs(vP.x)<7.&&vP.z>-6.4)discard;float cut=uCut*vAux.z,edge=(1.-uCut)*vAux.z,bl=vAux.w;
      vec3 g=mix(vec3(.66,.155,.165),vec3(.78,.265,.25),fbm(vP*.55));
      g=mix(g,vec3(.62,.13,.15),smoothstep(.45,.85,bl)*.45);
      g=mix(g,vec3(.86,.36,.34),edge*.35);
      float ves=smoothstep(.055,.0,abs(vn(vP*vec3(1.1,.7,1.1)+vn(vP*1.7)*1.1)-.5))*.35;g=mix(g,vec3(.52,.05,.09),ves*(1.-edge));
      g=mix(g,vec3(.52,.10,.11)*(.8+.5*vn(vP*vec3(9.,2.5,3.))),cut*.85);
      g=mix(g,vec3(.62,.035,.06),uInflame*smoothstep(-6.,2.,vP.y)*(1.-smoothstep(4.,9.,abs(vP.x))));
      diffuseColor.rgb=g;`,
    bump: `vn(p*3.4)*.085*(1.-uCut*vAux.z)+vn(p*1.1)*.10+uCut*vAux.z*vn(p*vec3(9.,2.5,3.))*.06`, rough: `roughnessFactor+=.12*(vn(vP*4.)-.5);`,
    sss: `vec3(1.,.16,.12)*.42`, tint: `vec3(.72,.16,.16)`,
  },
  bone: {
    p: { roughness: .62, clearcoat: .18, clearcoatRoughness: .45, ior: 1.5 },
    decl: `uniform float uFresh;`,
    color: `vec3 b=mix(vec3(.80,.66,.44),vec3(.93,.84,.66),fbm(vP*.9));
      b=mix(b,vec3(.95,.87,.70),vAux.z*.6);
      b=mix(b*vec3(.70,.24,.16),b,smoothstep(.12,.62,vAux.x));
      b=mix(b,vec3(.98,.80,.62),uFresh*.7);
      diffuseColor.rgb=b;`,
    bump: `vn(p*2.6)*.16+vn(p*7.)*.05`, rough: ``, sss: `vec3(1.,.55,.28)*.16`, tint: `vec3(.75,.30,.18)`,
  },
  membrane: {
    p: { roughness: .3, clearcoat: 1, clearcoatRoughness: .15 }, decl: ``,
    color: `diffuseColor.rgb=mix(vec3(.86,.38,.42),vec3(.95,.60,.58),fbm(vP*.8));float vv=smoothstep(.05,0.,abs(vn(vP*vec3(.9)+vn(vP*1.6))-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.05,.14),vv*.55);`,
    bump: `vn(p*2.)*.12`, rough: ``, sss: `vec3(1.,.28,.28)*.55`, tint: `vec3(.8,.2,.25)`,
  },
  relief: { // airway cross-section parts, flat colour per part
    p: { roughness: .46, clearcoat: .5, clearcoatRoughness: .3 }, decl: `uniform vec3 uA;uniform vec3 uB;uniform float uGlowAmt;uniform vec3 uGlow;uniform float uTime;uniform float uGrain;`,
    color: `diffuseColor.rgb=mix(uA,uB,clamp(vAux.z*.75+fbm(vP*.07)*.4-.1,0.,1.))*(1.-uGrain+uGrain*2.*vn(vP*vec3(.35,.35,.9)));`,
    bump: `vn(p*.55)*.35*uGrain*3.+vn(p*.12)*.5`, rough: ``, sss: `uB*.10+uGlow*uGlowAmt*(.35+.65*pow(fbm(vP*.06+vec3(uTime*.35,uTime*.2,0.)),2.)*2.2)`, tint: `uA`,
  },
};
export function tissue(kind, u = {}, p = {}) {
  const K = KINDS[kind], mat = new THREE.MeshPhysicalMaterial({ ...K.p, ...p });
  const U = mat.userData.u = {
    uMorph: { value: 0 }, uFade: { value: 1 }, uGhost: { value: 0 }, uMinY: { value: -1e4 }, uMaxY: { value: 1e4 }, uSSS: { value: 1 }, uVeil: { value: new THREE.Vector2(0, 0) }, uFadeDir: { value: 0 },
    uKey: { value: new THREE.Vector3(.4, .8, .5) }, uShade: { value: new THREE.Color(.90, .86, .76) }, uStain: { value: 0 }, uPorcelain: { value: 0 }, uInflame: { value: 0 }, uCut: { value: 0 }, uRecede: { value: 0 }, uFresh: { value: 0 },
    uA: { value: new THREE.Color(1, 1, 1) }, uB: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: new THREE.Color(0, 0, 0) }, uGlowAmt: { value: 0 }, uTime: { value: 0 }, uGrain: { value: .12 }, uColl: { value: 0 }, uAdv: { value: 0 }, uPart: { value: 0 },
  };
  for (const k in u) U[k] = (u[k] && u[k].value !== undefined && !u[k].isColor) ? u[k] : { value: u[k] };
  mat.customProgramCacheKey = () => kind + (p.warp ? 'w' : '');
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aux;varying vec4 vAux;varying vec3 vP;uniform float uMinY,uMaxY;\n#ifdef USE_MORPHPOS\nattribute vec3 morphPos,morphNor;uniform float uMorph;\n#endif\n${WARP}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n#ifdef USE_MORPHPOS\nobjectNormal=normalize(mix(objectNormal,morphNor,clamp(uMorph,0.,1.)));\n#endif`)
      .replace('#include <begin_vertex>', `vAux=aux;vP=position;vec3 transformed=position;\n#ifdef USE_MORPHPOS\ntransformed+=morphPos*uMorph;\n#endif\n#ifdef USE_WARP\ntransformed=warp(transformed);\n#endif\ntransformed.y=clamp(transformed.y,uMinY,uMaxY);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vAux;varying vec3 vP;uniform mat3 normalMatrix;uniform float uFade,uGhost,uSSS,uFadeDir;uniform vec2 uVeil;uniform vec3 uKey;${K.decl}\n${NOISE}\nfloat bumpH(vec3 p){return ${K.bump};}`)
      .replace('#include <color_fragment>', `float ao=vAux.x,thick=vAux.y;
        if(uFade<.999){float nz=fbm(vP*1.3)*.75+.25*clamp(vP.y*uFadeDir*.09+.5,0.,1.);if(nz>uFade*1.05)discard;}
        ${K.color}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${K.rough}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float e=.06;float b0=bumpH(vP);vec3 g=(vec3(bumpH(vP+vec3(e,0,0)),bumpH(vP+vec3(0,e,0)),bumpH(vP+vec3(0,0,e)))-b0)/e;
         g=normalMatrix*g;float fw=clamp(1.6-length(fwidth(vP))*5.,0.,1.);normal=normalize(normal-(g-normal*dot(g,normal))*fw);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 L=normalize((viewMatrix*vec4(uKey,0.)).xyz);float wrap=clamp(dot(normal,L)*.5+.5,0.,1.);float back=pow(clamp(dot(normalize(vViewPosition),-normalize(L+normal*.45)),0.,1.),2.);
         float tr=exp(-thick*3.4);totalEmissiveRadiance+=(${K.sss})*uSSS*(tr*(.30+wrap*.7)+back*tr*1.6+.10*wrap)*mix(.45,1.,ao);
         if(uFade<.999){float nz=fbm(vP*1.3)*.75+.25*clamp(vP.y*uFadeDir*.09+.5,0.,1.);totalEmissiveRadiance+=vec3(1.,.72,.42)*smoothstep(.07,0.,uFade*1.05-nz)*1.4*step(.01,uFade);}}`)
      .replace('#include <aomap_fragment>', `
        {vec3 T=${K.tint};vec3 A=mix(vec3(ao),vec3(1.),ao)*0.+pow(vec3(max(ao,.02)),mix(vec3(1.7),vec3(.8),T));
         reflectedLight.indirectDiffuse*=A;reflectedLight.directDiffuse*=mix(vec3(1.),A,.55);float sa=clamp(pow(ao+.05,1.5),0.,1.);reflectedLight.indirectSpecular*=sa;reflectedLight.directSpecular*=mix(1.,sa,.6);
         #ifdef USE_CLEARCOAT
         clearcoatSpecularIndirect*=sa;clearcoatSpecularDirect*=mix(1.,sa,.6);
         #endif
        }`)
      .replace('#include <opaque_fragment>', `
        if(uVeil.x!=uVeil.y)diffuseColor.a*=smoothstep(uVeil.y,uVeil.x,vP.y+(fbm(vP*.18)-.5)*3.);
        if(uGhost>.001){float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.7);diffuseColor.a*=mix(1.,.05+fr*.85,uGhost);outgoingLight=mix(outgoingLight,outgoingLight*.7+vec3(.55,.62,.7)*fr*.5,uGhost);}
        #include <opaque_fragment>`);
    if (K.cc) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${K.cc}`);
  };
  return mat;
}
// airway: the jaw slides forward (uAdv, mm), throat relaxes backward (uColl 0..1)
export const WARP = `
#ifdef USE_WARP
uniform float uColl,uAdv,uPart;
vec3 warp(vec3 p){
  float jaw=smoothstep(2.,-10.,p.y+(p.x+60.)*-.02)*smoothstep(28.,-6.,p.x)*smoothstep(-74.,-44.,p.y);
  if(uPart==1.)jaw=smoothstep(40.,-20.,p.x)*mix(.8,1.,smoothstep(10.,-10.,p.y));
  if(uPart==2.)jaw=0.;
  if(uPart==4.)jaw=1.;
  float base=0.;
  if(uPart==1.)base=smoothstep(-30.,14.,p.x)*smoothstep(16.,-2.,p.y);
  if(uPart==2.)base=smoothstep(6.,-9.,-(2.-p.x)*.5+p.y*-.0+p.x*0.)*0.+smoothstep(20.,-6.,p.y);
  if(uPart==5.)base=.55;
  p.x+=-uAdv*jaw;
  p.x+=uColl*base*(uPart==1.?15.5:uPart==2.?8.5:5.);
  if(uPart==1.)p.y-=uColl*base*2.5;
  if(uPart==5.)p.x-=uAdv*.6;
  return p;}
#endif`;
export function metal(color = 0xc9ccd2, rough = .28, extra = {}) { return new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, ...extra }); }
// ---- radiograph: signed distance through every closed surface adds up to real path length
export function xrayMaterial(density, src) {
  const U = src?.userData?.u || {}, z = v => ({ value: v });
  return new THREE.ShaderMaterial({
    uniforms: { uD: { value: new THREE.Vector3(...density) }, uRef: xrayMaterial.ref, uMorph: U.uMorph || z(0), uMinY: U.uMinY || z(-1e4), uMaxY: U.uMaxY || z(1e4), uFade: U.uFade || z(1), uColl: U.uColl || z(0), uAdv: U.uAdv || z(0), uPart: U.uPart || z(0) },
    vertexShader: `uniform float uMinY,uMaxY;varying vec3 vV;\n#ifdef USE_MORPHPOS\nattribute vec3 morphPos;uniform float uMorph;\n#endif\n${WARP}
      void main(){vec3 p=position;\n#ifdef USE_MORPHPOS\np+=morphPos*uMorph;\n#endif\n#ifdef USE_WARP\np=warp(p);\n#endif\np.y=clamp(p.y,uMinY,uMaxY);
      #ifdef USE_INSTANCING\np=(instanceMatrix*vec4(p,1.)).xyz;\n#endif
      vec4 m=modelViewMatrix*vec4(p,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 uD;uniform float uRef,uFade;varying vec3 vV;void main(){float d=(length(vV)-uRef)*(gl_FrontFacing?-1.:1.);gl_FragColor=vec4(uD*d*smoothstep(0.,1.,uFade),1.);}`,
    side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
}
xrayMaterial.ref = { value: 100 };
