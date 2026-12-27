// core.js — motore comune: scena three.js da banco prova, vettori bidimensionali in primo piano,
// formule i cui termini sono collegati ai pezzi della scena, grafici, linea del tempo a passi.
// Ogni animazione è una funzione make(k) che costruisce gli oggetti e restituisce la funzione
// di aggiornamento chiamata a ogni fotogramma.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };

// ---- tavolozza: un colore per ogni grandezza, uguale nella scena e nelle formule
export const C = { alu:0xc3cbd3, steel:0x8a949e, dark:0x222c36, force:0xf4f1e8, ten:0xff5236, com:0x27b8ff,
  tau:0xffb92e, aid:0x9fb4c8, area:0xff6fb5, g:0xff6fb5, len:0xb9a5ff, def:0x6df0d2, ok:0x58e0a0, cyan:0x5ed6ff, primer:0x93a04a, cad:0xc8ab5e };
export const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp = (x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ez = u=>{u=clamp(u);return u*u*(3-2*u)};          // partenza e arrivo dolci
export const sub = (u,a,b)=>clamp((u-a)/(b-a));                // porzione [a,b] di un passo
export const lerp = (a,b,t)=>a+(b-a)*t;
export const nz = x=>.5*Math.sin(x*12.9)+.3*Math.sin(x*31.7+1.3)+.2*Math.sin(x*67.3+.4);   // rugosità ripetibile dei bordi di frattura
// numeri con la virgola decimale: fmt per le formule (KaTeX), txt per i grafici
export function txt(x,d=1){ let [i,f]=Math.abs(x).toFixed(d).split('.'); if(i.length>4) i=i.replace(/\B(?=(\d{3})+(?!\d))/g,'\u2009'); return (x<0?'−':'')+i+(f?','+f:''); }
export function fmt(x,d=1){ let [i,f]=Math.abs(x).toFixed(d).split('.'); if(i.length>4) i=i.replace(/\B(?=(\d{3})+(?!\d))/g,'\\,'); return (x<0?'-':'')+i+(f?'{,}'+f:''); }

const _a=new THREE.Color(C.alu), _t=new THREE.Color(C.ten), _c=new THREE.Color(C.com), _q=new THREE.Color(C.tau);
export const sig = (c,v)=>c.copy(_a).lerp(v>0?_t:_c, clamp(Math.abs(v)));   // σ: rosso se tesa, azzurro se compressa
export const tauC = (c,v)=>c.copy(_a).lerp(_q, clamp(Math.abs(v)));          // τ: ambra

// ---- superfici: metallo spazzolato, lamiera pannellata, tratteggio di sezione (texture disegnate dal codice)
const canvasTex=(w,h,draw,srgb)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; if(srgb) t.colorSpace=THREE.SRGBColorSpace; return t; };
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const brushed=canvasTex(256,256,(g,w,h)=>{ g.fillStyle='rgb(175,175,175)'; g.fillRect(0,0,w,h); for(let i=0;i<1500;i++){ const v=rnd()>.5?255:70; g.fillStyle=`rgba(${v},${v},${v},${.04+.1*rnd()})`; g.fillRect(rnd()*w-60,rnd()*h,60+rnd()*200,.6+rnd()); } }); brushed.repeat.set(1,2);
const grain=canvasTex(256,256,(g,w,h)=>{ g.fillStyle='rgb(185,185,185)'; g.fillRect(0,0,w,h); for(let i=0;i<5200;i++){ const v=rnd()>.5?255:60; g.fillStyle=`rgba(${v},${v},${v},${.05+.12*rnd()})`; g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2); } }); grain.repeat.set(2,2);
export const hatchTex=(rx=6,ry=2)=>{ const t=canvasTex(64,64,(g)=>{ g.fillStyle='#e9d9c2'; g.fillRect(0,0,64,64); g.strokeStyle='rgba(60,40,20,.75)'; g.lineWidth=4; for(let i=-64;i<128;i+=32){ g.beginPath(); g.moveTo(i,64); g.lineTo(i+64,0); g.stroke(); } },true); t.repeat.set(rx,ry); return t; };
export const panelTex=(rx=6,ry=2)=>{ const t=canvasTex(256,256,(g)=>{ g.fillStyle='#fff'; g.fillRect(0,0,256,256); g.strokeStyle='rgba(20,30,40,.5)'; g.lineWidth=2; g.strokeRect(1,1,254,254); g.fillStyle='rgba(20,30,40,.42)'; for(let i=8;i<256;i+=16){ for(const [x,y] of [[i,9],[i,247],[9,i],[247,i]]){ g.beginPath(); g.arc(x,y,2.1,0,7); g.fill(); } } },true); t.repeat.set(rx,ry); return t; };
// reticolo inciso sul pezzo: rende leggibili allungamenti, scorrimenti e rotazioni
export const gridTex=(nx=16,ny=4)=>{ const t=canvasTex(128,128,(g)=>{ g.fillStyle='#fff'; g.fillRect(0,0,128,128); g.strokeStyle='rgba(10,22,34,.62)'; g.lineWidth=3; g.strokeRect(0,0,128,128); },true); t.repeat.set(nx,ny); return t; };

const P=(o)=>new THREE.MeshStandardMaterial({side:THREE.DoubleSide,...o});
export const M = {
  alu:(o={})=>P({color:C.alu,metalness:.95,roughness:.46,roughnessMap:brushed,...o}),
  str:(o={})=>P({vertexColors:true,metalness:.35,roughness:.58,roughnessMap:brushed,...o}),            // pezzo su cui si legge la tensione
  steel:(o={})=>P({color:C.steel,metalness:.95,roughness:.48,roughnessMap:grain,...o}),
  cad:(o={})=>P({color:C.cad,metalness:.95,roughness:.42,roughnessMap:grain,...o}),                      // bulloneria cadmiata
  dark:(o={})=>P({color:C.dark,metalness:.5,roughness:.75,roughnessMap:grain,...o}),
  primer:(o={})=>P({color:C.primer,metalness:.05,roughness:.75,roughnessMap:grain,...o}),               // cromato di zinco delle strutture interne
  paint:(o={})=>new THREE.MeshPhysicalMaterial({color:0xe8edf0,metalness:.1,roughness:.35,clearcoat:.6,clearcoatRoughness:.2,side:THREE.DoubleSide,...o}),
  rubber:(o={})=>P({color:0x15181b,metalness:0,roughness:.9,...o}),
  rough:(o={})=>P({color:0x9aa0a5,metalness:.35,roughness:1,roughnessMap:grain,...o}),                    // superficie di frattura
  cut:(rx=6,ry=2,o={})=>P({map:hatchTex(rx,ry),metalness:.1,roughness:.8,...o}),                           // faccia di sezione, tratteggiata come nel disegno
  glass:(col,op=.3)=>P({color:col,transparent:true,opacity:op,metalness:.3,roughness:.2,depthWrite:false}),
  flat:(col,op=1)=>new THREE.MeshBasicMaterial({color:col,transparent:op<1,opacity:op,side:THREE.DoubleSide,depthWrite:op>=1,toneMapped:false})
};
export const sh=m=>{ m.traverse?m.traverse(c=>{c.castShadow=c.receiveShadow=true;}):0; return m; };

// ---- geometrie
// parallelepipedo con gli spigoli smussati: lo smusso raccoglie la luce, come su un pezzo vero
export function bx(L,h,w,nx=1,ny=1,nz=1,x=0,y=0,z=0,r){ r=r??Math.min(.022,.16*Math.min(L,h,w)); const g=new THREE.BoxGeometry(L,h,w,nx+2,ny+2,nz+2), Q=g.attributes.position, U=g.attributes.uv, N=g.attributes.normal, H=[L/2,h/2,w/2], K=[nx+2,ny+2,nz+2];
  for(let i=0;i<Q.count;i++){ const v=[0,1,2].map(a=>{ const j=Math.round((Q.getComponent(i,a)/H[a]+1)/2*K[a]); return j<=0?-H[a]:j>=K[a]?H[a]:lerp(r-H[a],H[a]-r,(j-1)/(K[a]-2)); });
    const q=v.map((c,a)=>clamp(c,r-H[a],H[a]-r)), e=v.map((c,a)=>c-q[a]), l=Math.hypot(...e)||1, o=q.map((c,a)=>c+e[a]/l*r), ax=[0,1,2].findIndex(a=>Math.abs(N.getComponent(i,a))>.5);
    Q.setXYZ(i,...o); const uv=(a)=>(v[a]/H[a]+1)/2; ax===0?U.setXY(i,uv(2),uv(1)):ax===1?U.setXY(i,uv(0),uv(2)):U.setXY(i,uv(0),uv(1)); }
  g.computeVertexNormals(); g.translate(x,y,z); g.userData.box=[L,h,w,x,y,z]; return g; }
export const merge = a=>mergeGeometries(a);
// profilo con raccordi: pts=[[y,z],…]; rad=raggio (o elenco di raggi); sub=passo di suddivisione dei tratti rettilinei
export function prof(pts,rad=.03,sub=.14){ const n=pts.length, out=[], ent=[], ex=[];
  for(let i=0;i<n;i++){ const p=pts[(i+n-1)%n],c=pts[i],q=pts[(i+1)%n], la=Math.hypot(p[0]-c[0],p[1]-c[1]), lb=Math.hypot(q[0]-c[0],q[1]-c[1]), r=Math.min(Array.isArray(rad)?rad[i]:rad,.45*la,.45*lb);
    ent.push([c[0]+(p[0]-c[0])/la*r,c[1]+(p[1]-c[1])/la*r]); ex.push([c[0]+(q[0]-c[0])/lb*r,c[1]+(q[1]-c[1])/lb*r]); }
  for(let i=0;i<n;i++){ const c=pts[i]; for(let j=0;j<=4;j++){ const t=j/4, u=1-t; out.push([u*u*ent[i][0]+2*u*t*c[0]+t*t*ex[i][0],u*u*ent[i][1]+2*u*t*c[1]+t*t*ex[i][1]]); }
    const a=ex[i], b=ent[(i+1)%n], m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/sub)); for(let j=1;j<m;j++) out.push([lerp(a[0],b[0],j/m),lerp(a[1],b[1],j/m)]); }
  return out; }
// prisma lungo x con la sezione data dal profilo
export function prism(pr,L,nx=40){ const p=[],uv=[],ix=[],n=pr.length; let per=[0]; for(let j=1;j<=n;j++) per.push(per[j-1]+Math.hypot(pr[j%n][0]-pr[j-1][0],pr[j%n][1]-pr[j-1][1]));
  for(let i=0;i<=nx;i++) for(let j=0;j<=n;j++){ const q=pr[j%n]; p.push(-L/2+L*i/nx,q[0],q[1]); uv.push(i/nx,per[j]/per[n]); }
  for(let i=0;i<nx;i++) for(let j=0;j<n;j++){ const q=i*(n+1)+j; ix.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2); }
  const f=THREE.ShapeUtils.triangulateShape(pr.map(q=>new THREE.Vector2(q[0],q[1])),[]);
  for(const x of[-L/2,L/2]){ const b=p.length/3; for(const q of pr){ p.push(x,q[0],q[1]); uv.push(q[1],q[0]); } for(const t of f) x<0?ix.push(b+t[0],b+t[2],b+t[1]):ix.push(b+t[0],b+t[1],b+t[2]); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// doppio T lungo x, estruso con i raccordi fra anima e solette
export function iGeo(L,b,h,tf,ta,nx=40){ const y=h/2,z=b/2,w=ta/2,f=y-tf,R=Math.min(.05,.35*(z-w)), o=Math.min(.02,.25*tf);
  return prism(prof([[y,-z],[y,z],[f,z],[f,w],[-f,w],[-f,z],[-y,z],[-y,-z],[-f,-z],[-f,-w],[f,-w],[f,-z]],[o,o,o,R,R,o,o,o,o,R,R,o]),L,nx); }
// tubo a parete spessa lungo x; gap>0 apre una fessura lungo la generatrice superiore
export function tubeGeo(R,t,L,nx=40,na=56,gap=0){
  const p=[], uv=[], ix=[], ro=R+t/2, ri=R-t/2, a0=gap/2, a1=2*Math.PI-gap/2;
  const pt=(x,r,a)=>p.push(x,r*Math.cos(a),r*Math.sin(a));
  const grid=(nu,nv,f)=>{ const b=p.length/3; for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){f(i/nu,j/nv);uv.push(i/nu,j/nv);}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=b+i*(nv+1)+j; ix.push(q,q+1,q+nv+1,q+1,q+nv+2,q+nv+1);} };
  grid(nx,na,(u,v)=>pt(-L/2+L*u,ro,lerp(a0,a1,v))); grid(nx,na,(u,v)=>pt(-L/2+L*u,ri,lerp(a0,a1,v)));      // pareti esterna e interna
  for(const x of[-L/2,L/2]) grid(1,na,(u,v)=>pt(x,lerp(ri,ro,u),lerp(a0,a1,v)));                            // testate
  if(gap>0) for(const a of[a0,a1]) grid(nx,1,(u,v)=>pt(-L/2+L*u,lerp(ri,ro,v),a));                          // lembi della fessura
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// ---- mesh deformabile: warp(fn) ricalcola posizione e colore di ogni vertice partendo dalla forma scarica
const _p=new THREE.Vector3(), _o=new THREE.Vector3(), _col=new THREE.Color();
export class Def{
  constructor(geo,mat){ this.geo=geo; this.base=geo.attributes.position.array.slice();
    geo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(this.base.length).fill(.6),3));
    this.mesh=new THREE.Mesh(geo,mat||M.str()); this.mesh.castShadow=true; this.mesh.receiveShadow=true; }
  warp(fn){ const Q=this.geo.attributes.position.array, K=this.geo.attributes.color.array, B=this.base;
    for(let i=0;i<B.length;i+=3){ _p.set(B[i],B[i+1],B[i+2]); _o.copy(_p); _col.copy(_a); fn(_p,_o,_col);
      Q[i]=_o.x;Q[i+1]=_o.y;Q[i+2]=_o.z; K[i]=_col.r;K[i+1]=_col.g;K[i+2]=_col.b; }
    this.geo.attributes.position.needsUpdate=true; this.geo.attributes.color.needsUpdate=true; this.geo.computeVertexNormals(); this.geo.boundingSphere=null; return this; }
}

// ================= vettori e linee BIDIMENSIONALI: tratti piatti di spessore costante in pixel, =================
// sempre rivolti verso chi guarda e bordati di scuro; la parte nascosta da un pezzo resta visibile in trasparenza.
const RES={value:new THREE.Vector2(1,1)}, PXS={value:1};
const raw=h=>new THREE.Color().setHex(h,THREE.LinearSRGBColorSpace);
const RV=`attribute vec3 prev; attribute vec3 next; attribute vec2 aSK; attribute float aD; attribute vec3 aB;
uniform vec2 uRes; uniform float uS,uW,uHead,uArc; varying float vS,vD,vK,vHW; varying vec3 vB;
vec2 px(vec4 c){ return c.xy/c.w*uRes*.5; }
void main(){ mat4 m=projectionMatrix*modelViewMatrix; vec4 c=m*vec4(position,1.),p=m*vec4(prev,1.),n=m*vec4(next,1.);
 vec2 C=px(c),P=px(p),N=px(n),o=vec2(0.); float w=uW*uS,z=c.z/c.w,L=length(C-P); vS=aSK.x; vD=aD; vK=aSK.y; vB=aB; vHW=w*.5+1.;
 float h=uArc>.5?L:min(uHead*uS,L*.62);
 if(vK>1.5){ vec2 d=L>1e-3?(C-P)/L:vec2(0.,1.); if(abs(vS)>.5){ z=mix(z,p.z/p.w,clamp(L>1e-3?h/L:0.,0.,1.)); o=-d*h+vec2(-d.y,d.x)*vS*h*.5; } }
 else { vec2 a=C-P,b=N-C; float la=length(a),lb=length(b); a=la>1e-3?a/la:vec2(0.); b=lb>1e-3?b/lb:vec2(0.); vec2 d=a+b; float ld=length(d); d=ld>1e-3?d/ld:(la>1e-3?a:vec2(1.,0.));
  o=vec2(-d.y,d.x)*vS*vHW; if(vK>.5){ o-=d*h*.86; z=mix(z,p.z/p.w,clamp(h*.86/max(L,1.),0.,1.)); } }
 gl_Position=vec4((C+o)/(uRes*.5),z-.0004,1.); }`;
const RF=`uniform vec3 uC; uniform float uA,uO,uDash; varying float vS,vD,vK,vHW; varying vec3 vB; const vec3 K=vec3(.015,.035,.055);
void main(){ float al; vec3 col;
 if(vK>1.5){ vec3 b=vB/max(fwidth(vB),vec3(1e-5)); float e=min(b.x,min(b.y,b.z)); al=smoothstep(0.,1.2,e); col=mix(K,uC,uO>0.?smoothstep(uO,uO+1.,e):1.); }
 else { if(uDash>0.&&fract(vD/uDash)>.58) discard; float d=abs(vS)*vHW; al=1.-smoothstep(vHW-1.,vHW,d); col=uO>0.?mix(uC,K,smoothstep(vHW-1.-uO-.5,vHW-1.-uO+.5,d)):uC; }
 al*=uA; if(al<.01) discard; gl_FragColor=vec4(col,al); }`;
const _z=V();
export class Ribbon extends THREE.Mesh{
  constructor({col=C.aid,w=1.6,head=0,arc=false,out=0,dash=0,op=1,ghost=.25}={}){
    const u={uRes:RES,uS:PXS,uW:{value:w},uHead:{value:head},uArc:{value:arc?1:0},uC:{value:raw(col)},uA:{value:op},uO:{value:out},uDash:{value:dash}};
    const mk=(un,o)=>new THREE.ShaderMaterial({vertexShader:RV,fragmentShader:RF,uniforms:un,transparent:true,depthWrite:false,side:THREE.DoubleSide,...o});
    super(new THREE.BufferGeometry(),mk(u,{})); this.material.opacity=op; this.head=head>0; this.arc=arc; this.frustumCulled=false; this.renderOrder=20; this.onBeforeRender=()=>{u.uA.value=this.material.opacity;};
    const gu={...u,uA:{value:0}}, g=new THREE.Mesh(this.geometry,mk(gu,{depthFunc:THREE.GreaterDepth})); g.frustumCulled=false; g.renderOrder=19; g.onBeforeRender=()=>{gu.uA.value=this.material.opacity*ghost;}; this.gh=g; this.add(g); this.n=0; }
  tint(h){ this.material.uniforms.uC.value.setHex(h,THREE.LinearSRGBColorSpace); return this; }
  pts(Q,tip){ const n=Q.length, N=2*n+(this.head?3:0);
    if(this.n!==n){ this.n=n; const g=new THREE.BufferGeometry(); for(const [k,s] of [['position',3],['prev',3],['next',3],['aSK',2],['aD',1],['aB',3]]) g.setAttribute(k,new THREE.Float32BufferAttribute(new Float32Array(N*s),s));
      const ix=[]; for(let i=0;i<n-1;i++){ const q=2*i; ix.push(q,q+1,q+2,q+1,q+3,q+2); } if(this.head) ix.push(2*n,2*n+1,2*n+2); g.setIndex(ix);
      const sk=g.attributes.aSK.array, B=g.attributes.aB.array; for(let i=0;i<n;i++) for(const s of[0,1]){ sk[4*i+2*s]=s*2-1; sk[4*i+2*s+1]=(this.head&&!this.arc&&i===n-1)?1:0; }
      if(this.head) [[0,2],[-1,2],[1,2]].forEach((v,j)=>{ sk[4*n+2*j]=v[0]; sk[4*n+2*j+1]=2; B[6*n+4*j]=1; });
      this.geometry.dispose(); this.geometry=this.gh.geometry=g; }
    const A=this.geometry.attributes, p=A.position.array, a=A.prev.array, b=A.next.array, D=A.aD.array; let len=0;
    const put=(t,i,v)=>{ t[3*i]=v.x; t[3*i+1]=v.y; t[3*i+2]=v.z; };
    for(let i=0;i<n;i++){ if(i) len+=Q[i].distanceTo(Q[i-1]); for(const s of[0,1]){ const j=2*i+s; put(p,j,Q[i]); put(a,j,Q[Math.max(0,i-1)]); put(b,j,Q[Math.min(n-1,i+1)]); D[j]=len; } }
    if(this.head){ const T=tip||Q[n-1], S=tip?Q[n-1]:Q[n-2]; for(const j of[0,1,2]){ put(p,2*n+j,T); put(a,2*n+j,S); put(b,2*n+j,T); } }
    for(const k of['position','prev','next','aD']) A[k].needsUpdate=true; return this; }
}
// freccia: forze (bianco), σ (rosso/azzurro), τ (ambra)
export class Arrow{
  constructor(col=C.force,r=.03){ const w=1.9+r*76; this.o=new Ribbon({col,w,head:7+w*2.5,out:1.1,ghost:.3}); this.A=V(); this.B=V(); this.o.pts([this.A,this.B]);
    const set=h=>this.o.tint(h); this.m={color:{set},emissive:{set}}; }
  tint(h){ this.o.tint(h); return this; }
  set(a,b,al=1){ if(a.distanceToSquared(b)<1e-6||al<.02){ this.o.visible=false; return this; } this.o.visible=true; this.o.material.opacity=al; this.A.copy(a); this.B.copy(b); this.o.pts([this.A,this.B]); return this; }
  // freccia dal punto a lungo il versore d, lunga len (negativa: punta verso a)
  dir(a,d,len,al=1){ const b=_z.copy(d).multiplyScalar(len).add(a).clone(); return len>=0?this.set(a,b,al):this.set(b,a,al); }
}
// arco con punta: coppie e momenti. Giace nel piano xy locale; flip inverte il verso.
export class Arc{
  constructor(col=C.force,R=.5,span=4.6,r=.028,flip=false){ this.o=new Ribbon({col,w:2.4+r*76,head:1,arc:true,out:1.1,ghost:.3}); const da=Math.min(.7,.24/R), pt=a=>V(R*Math.cos(a),R*Math.sin(a),0), q=[];
    for(let i=0;i<=44;i++) q.push(pt(flip?span-(span-da)*i/44:(span-da)*i/44)); this.o.pts(q,pt(flip?-.02:span+.02)); }
  a(al){ this.o.visible=al>.02; this.o.material.opacity=al; return this; }
}
// linea spezzata (assi, quote, sagome scariche)
export const line=(pts,col=C.aid,op=.9,dash=0)=>new Ribbon({col,w:1.7,op,dash:dash*1.7,ghost:.35}).pts(pts);
export const setLine=(l,pts)=>l.pts(pts);
export function ghost(geo,op=.35){ const b=geo.userData.box; const g=b?new THREE.BoxGeometry(b[0],b[1],b[2]).translate(b[3],b[4],b[5]):geo; return new THREE.LineSegments(new THREE.EdgesGeometry(g,35),new THREE.LineBasicMaterial({color:0xc9dcec,transparent:true,opacity:op})); }
// quota: linea con due frecce
export class Dim{ constructor(k,tex,o={}){ this.a=k.arrow(C.len,.004); this.b=k.arrow(C.len,.004); this.l=k.lab(tex,V(),{c:'s',line:false,...o}); }
  set(p,q,al=1){ const m=p.clone().add(q).multiplyScalar(.5); this.a.set(m,p,al); this.b.set(m,q,al); this.l.pos.copy(m); this.l.a=al; return this; } }
// incastro: blocco d'acciaio con bulloni
export function wall(x,h=2.4,w=1.8,th=.4){ const g=new THREE.Group(), m=new THREE.Mesh(bx(th,h,w,1,1,1,x,0,0,.03),M.dark({color:0x2c3844})), bm=M.steel(); g.add(m); const s=x<0?1:-1;
  for(const y of[-1,1]) for(const z of[-1,1]) g.add(new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.05,6).rotateZ(Math.PI/2).translate(x+s*(th/2+.02),y*(h/2-.14),z*(w/2-.14)),bm)); return sh(g); }
export function fade(o,al){ o.visible=al>.02; o.traverse(c=>{ if(c.material){ c.material.transparent=al<.995||c.userData.tr; c.material.opacity=al*(c.userData.op??1); } }); }

// punte che percorrono una spezzata: rendono visibile il flusso di taglio e il percorso del carico
const FV=`attribute vec3 iP; attribute vec3 iD; uniform vec2 uRes; uniform float uS,uZ; varying vec2 vQ;
void main(){ mat4 m=projectionMatrix*modelViewMatrix; vec4 a=m*vec4(iP,1.),b=m*vec4(iP+iD*.04,1.); vec2 A=a.xy/a.w*uRes*.5,d=b.xy/b.w*uRes*.5-A; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); vQ=position.xy;
 vec2 o=(d*position.x+vec2(-d.y,d.x)*position.y)*uZ*uS*clamp(l*.35+.35,.35,1.); gl_Position=vec4((A+o)/(uRes*.5),a.z/a.w-.0005,1.); }`;
const FF=`uniform vec3 uC; uniform float uA; void main(){ gl_FragColor=vec4(uC,uA); }`;
export class Flow{
  constructor(pts,n=24,col=C.tau,size=.05,closed=true){ this.pts=pts.map(p=>p.clone()); if(closed) this.pts.push(pts[0].clone());
    this.len=[0]; for(let i=1;i<this.pts.length;i++) this.len.push(this.len[i-1]+this.pts[i].distanceTo(this.pts[i-1]));
    this.n=n; const g=new THREE.InstancedBufferGeometry(); g.instanceCount=n; g.setAttribute('position',new THREE.Float32BufferAttribute([1,0,0,-.8,.72,0,-.35,0,0,-.8,-.72,0],3)); g.setIndex([0,1,2,0,2,3]);
    this.iP=new THREE.InstancedBufferAttribute(new Float32Array(3*n),3); this.iD=new THREE.InstancedBufferAttribute(new Float32Array(3*n),3); g.setAttribute('iP',this.iP); g.setAttribute('iD',this.iD);
    this.z0=3+size*110; const u=this.u={uRes:RES,uS:PXS,uZ:{value:this.z0},uC:{value:raw(col)},uA:{value:1}}, u2=this.u2={...u,uA:{value:.4}}; const mk=(o,un=u)=>new THREE.ShaderMaterial({vertexShader:FV,fragmentShader:FF,uniforms:un,transparent:true,depthWrite:false,side:THREE.DoubleSide,...o});
    this.o=new THREE.Mesh(g,mk({})); this.o.frustumCulled=false; this.o.renderOrder=18; const h=new THREE.Mesh(g,mk({depthFunc:THREE.GreaterDepth},u2)); h.frustumCulled=false; h.renderOrder=17; this.o.add(h); }
  // s: avanzamento (unità di lunghezza); k: scala delle punte; al: opacità
  step(s,k=1,al=1){ const T=this.len[this.len.length-1]; this.o.visible=al>.02; this.u.uA.value=al; this.u2.uA.value=al*.38; this.u.uZ.value=this.z0*k;
    for(let i=0;i<this.n;i++){ let d=(((s+i*T/this.n)%T)+T)%T, j=1; while(this.len[j]<d&&j<this.len.length-1) j++;
      const a=this.pts[j-1], b=this.pts[j], f=(d-this.len[j-1])/(this.len[j]-this.len[j-1]||1); _p.lerpVectors(a,b,f); _o.subVectors(b,a).normalize(); this.iP.setXYZ(i,_p.x,_p.y,_p.z); this.iD.setXYZ(i,_o.x,_o.y,_o.z); }
    this.iP.needsUpdate=this.iD.needsUpdate=true; }
}

// ================= formule: ogni simbolo prende il colore della grandezza e un nome a cui collegarsi =================
const SYM={N:'f',T:'f',P:'f',F:'f',M:'f',p:'f',W:'a',A:'a',I:'a',S:'a','\\Gamma':'a', '\\sigma':'s',K:'s','\\tau':'t',q:'t', a:'l',b:'l',h:'l',d:'l',t:'l',r:'l',R:'l',x:'l',y:'l',s:'l',D:'l',e:'l',z:'l','\\ell':'l',
  '\\varepsilon':'d','\\gamma':'d','\\theta':'d','\\delta':'d','\\Delta':'d','\\varphi':'d',v:'d','\\lambda':'d', E:'k',G:'k','\\nu':'k','\\mu':'k',C:'k',k:'k'};
function group(s,i){ if(s[i]!=='{') return i+1; let n=0; for(;i<s.length;i++){ if(s[i]==='{') n++; else if(s[i]==='}'&&--n===0) return i+1; } return i; }
export function tint(s){ let o='',i=0; while(i<s.length){ let m=/^\\[a-zA-Z]+/.exec(s.slice(i)), tok=null, j=i;
    if(m){ if(/^\\(text|mathrm|begin|end|mathbf)$/.test(m[0])){ const e=group(s,i+m[0].length); o+=s.slice(i,e); i=e; continue; } if(!SYM[m[0]]){ o+=m[0]; i+=m[0].length; continue; } tok=m[0]; j=i+tok.length; }
    else if(/[a-zA-Z]/.test(s[i])){ if(!SYM[s[i]]||(s[i]==='d'&&/[a-zA-Z\\]/.test(s[i+1]||'')&&!/^\\[,;]/.test(s.slice(i+1)))){ o+=s[i++]; continue; } tok=s[i]; j=i+1; }
    else if(s[i]==='\\'){ const b=/^\\\\\[[^\]]*\]/.exec(s.slice(i)), n=b?b[0].length:2; o+=s.slice(i,i+n); i+=n; continue; } else { o+=s[i++]; continue; }
    let sb=''; if(s[j]==='_'){ const m2=/^\\[a-zA-Z]+/.exec(s.slice(j+1)), e=m2?j+1+m2[0].length:group(s,j+1); sb=s.slice(j,e); j=e; } while(s[j]==="'") sb+=s[j++];
    let c=SYM[tok]; if(tok==='R'&&/^_\{?(e|m|p)/.test(sb)) c='k'; if(tok==='R'&&/^_\{?A/.test(sb)) c='f'; if(/amm/.test(sb)) c='k';
    const id=(tok+sb).replace(/[^a-zA-Z0-9]/g,''); o+=`{\\htmlClass{c-${c} q-${id}}{${tok}${sb}}}`; i=j; } return o; }

// =====================================================================================
export function start(topics){
  const $=id=>document.getElementById(id), stage=$('stage'), cv=$('cv');
  let R; try{ R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}); }catch(e){ $('err').style.display='block'; $('ttl').textContent=''; return; }
  const coarse=matchMedia('(pointer:coarse)').matches; R.setPixelRatio(Math.min(devicePixelRatio,coarse?1.75:2)); R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFShadowMap;
  R.toneMapping=THREE.NeutralToneMapping; R.toneMappingExposure=1.02;
  const scene=new THREE.Scene(), HZ=0x434e57; scene.fog=new THREE.Fog(HZ,15,46);
  // sala prove: fondale sfumato, softbox riflessi dai metalli, pavimento in calcestruzzo
  const sky=new THREE.Mesh(new THREE.SphereGeometry(70,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{h:{value:raw(HZ)},t:{value:raw(0x10171d)}},vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 h,t;varying vec3 v;void main(){float k=smoothstep(-.02,.42,v.y);gl_FragColor=vec4(mix(h,t,k),1.);}'})); sky.renderOrder=-10; scene.add(sky);
  { const s=new THREE.Scene(), box=(w,h,x,y,z,c,i)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.BoxGeometry(30,16,30),new THREE.MeshBasicMaterial({color:0x4a5056,side:THREE.BackSide})));
    box(14,5,0,7.6,2,0xffffff,5); box(3,9,-11,2,5,0xdcecff,6); box(2,9,11,2,3,0xffeeda,5); box(10,2.4,0,1,13,0xffffff,2.2); box(9,3,0,2.5,-13,0xf2f7fb,3); box(30,30,0,-7.5,0,0x50555a,1);
    scene.environment=new THREE.PMREMGenerator(R).fromScene(s,.025).texture; scene.environmentIntensity=.95; }
  const sun=new THREE.DirectionalLight(0xfff1df,2.9); sun.position.set(-4.5,9,6.5); sun.castShadow=true; sun.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048); sun.shadow.radius=5;
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:30}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.025;
  const rim=new THREE.DirectionalLight(0xe6eef5,1); rim.position.set(6,4,-6);
  const conc=canvasTex(512,512,(g,w,h)=>{ g.fillStyle='#7b8186'; g.fillRect(0,0,w,h); for(let i=0;i<9000;i++){ const v=rnd()>.5?255:0; g.fillStyle=`rgba(${v},${v},${v},${.015+.03*rnd()})`; const r=1+rnd()*3; g.fillRect(rnd()*w,rnd()*h,r,r); } for(let i=0;i<26;i++){ const x=rnd()*w,y=rnd()*h,r=60+rnd()*150, q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba(20,24,28,.10)'); q.addColorStop(1,'rgba(20,26,32,0)'); g.fillStyle=q; g.fillRect(0,0,w,h); } g.strokeStyle='rgba(12,18,24,.5)'; g.lineWidth=2; g.strokeRect(0,0,w,h); },true); conc.repeat.set(14,14);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(48,64).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x9fa3a5,map:conc,roughness:.58,metalness:0,envMapIntensity:.5})); floor.receiveShadow=true;
  const pool=new THREE.SpotLight(0xffffff,90,30,.62,.9,1.6); pool.position.set(1.5,11,3); scene.add(sun,rim,pool,pool.target,new THREE.HemisphereLight(0xdfe6ec,0x2a2c2e,.5),floor);
  const cam=new THREE.PerspectiveCamera(30,1,.5,160), oc=new OrbitControls(cam,cv);
  oc.enableDamping=true; oc.dampingFactor=.08; oc.enablePan=false; oc.minDistance=1.5; oc.maxDistance=45; oc.maxPolarAngle=Math.PI*.62; oc.addEventListener('start',()=>{st.user=true;});

  const st={lvl:0,ti:0,vi:0,s:0,u:0,hold:0,mode:'play',T:0,p:0,view:null,upd:null,g:null,labels:[],plot:null,W:1,H:1,free:{x:0,y:0,w:1,h:1},links:null,LK:[],lt:{},lkey:'',ft:0,off:[0,0],goal:null,user:false,snap:true,obs:[]};
  const tex=(t,disp)=>{ if(t[0]==='~') return t.slice(1); try{ return katex.renderToString(tint(t),{throwOnError:false,displayMode:!!disp,trust:true,strict:false}); }catch(e){ return t.replace(/[\\{}]/g,' '); } };

  // ---- kit passato a ogni animazione
  const k={
    get g(){return st.g}, get s(){return st.s}, get u(){return st.u}, get T(){return st.T}, get p(){return st.p}, get dt(){return st.dt||0},
    ph:i=>st.s>i?1:st.s<i?0:st.u,                              // avanzamento del passo i: 0 prima, 1 dopo
    on:(...i)=>i.includes(st.s)?1:0,                            // 1 se il passo corrente è fra quelli indicati
    add(...o){ st.g.add(...o); return o[0]; },
    mesh(g,m){ const x=new THREE.Mesh(g,m); x.castShadow=x.receiveShadow=true; st.g.add(x); return x; },
    arrow(col,r){ const a=new Arrow(col,r); st.g.add(a.o); return a; },
    arrows(n,col,r){ return Array.from({length:n},()=>k.arrow(col,r)); },
    arc(col,R,span,r,flip){ const a=new Arc(col,R,span,r,flip); st.g.add(a.o); return a; },
    // etichetta ancorata a un punto 3D (pos) e spostata di (dx,dy) pixel; c: s=simbolo, n=nota, v=valore, r=allarme, ok
    lab(t,pos,o={}){ const el=document.createElement('div'); el.className='lb '+(o.c||''); $('lab').appendChild(el);
      const L={el,pos:pos||V(),dx:o.dx||0,dy:o.dy||0,a:1,w:0,h:0,_t:null,ln:null,s:o.c==='s',ox:0,oy:0,fresh:true};
      if(o.line!==false && o.c!=='s'){ L.ln=document.createElementNS('http://www.w3.org/2000/svg','line'); $('lines').appendChild(L.ln); }
      L.set=s=>{ if(s!==L._t){ L._t=s; L.id=s[0]==='~'||!s?null:(/^\{\\htmlClass\{c-\w q-(\w+)\}/.exec(tint(s))||[])[1]||null; el.style.fontSize=''; el.innerHTML=tex(s); L.w=el.offsetWidth; L.h=el.offsetHeight; const mx=st.W*.94; if(L.w>mx){ el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*mx/L.w).toFixed(1)+'px'; L.w=el.offsetWidth; L.h=el.offsetHeight; } } return L; };
      L.set(t); st.labels.push(L); return L; },
    // formula in primo piano. o.links={simbolo:punto3D}: ogni termine si accende quando il filo che parte dal pezzo lo raggiunge;
    // o.sub: riga con i numeri; o.gauge: barra tensione/ammissibile (o elenco di barre)
    F(t,o={}){ const s=Array.isArray(t)?'\\begin{gathered}'+t.join('\\\\[5pt]')+'\\end{gathered}':t;
      if(s!==st.card||st.fs!==st.s){ st.card=s; $('fm').innerHTML=s?tex(s,true):''; const sk=s.replace(/\\text\{[^}]*\}|[\d{},\s\\]/g,''); if(sk!==st.skel||st.fs!==st.s){ st.skel=sk; st.fs=st.s; st.ft=0; st.lt={}; fit(); relay(); } st.dirty=true; }
      st.links=o.links===undefined?'auto':o.links; const sb=o.sub||''; if(sb!==st.subt){ const was=!!st.subt; st.subt=sb; $('fs').innerHTML=sb?tex(sb):''; fitS(); if(was!==!!sb) relay(); }
      const gs=o.gauge?[].concat(o.gauge):[]; if(gs.length!==st.ng){ st.ng=gs.length; $('gz').innerHTML=gs.map(()=>'<div class="gz"><span></span><div class="bar"><i></i></div><output></output></div>').join(''); relay(); }
      gs.forEach((g,i)=>{ const e=$('gz').children[i], r=g.v/g.max, bad=r>1.0005; if(e._l!==g.lab){ e._l=g.lab; e.children[0].innerHTML=tex(g.lab); } e.className='gz'+(bad?' bad':''); e.children[1].firstChild.style.width=clamp(r/1.4)*100+'%'; const t=`${txt(g.v,g.d??0)} / ${txt(g.max,g.d??0)} ${g.u||'MPa'}`; if(e._t!==t){ e._t=t; e.children[2].textContent=t; } }); },
    setP(v){ st.p=v; $('slIn').value=v; showP(); },                 // un passo può riposizionare il cursore
    plot(o){ st.plot=makePlot(o); $('plot').style.display='block'; stage.classList.add('hp'); return st.plot; }
  };
  function fitS(){ const e=$('fs'); e.style.fontSize=''; if(!e.innerHTML) return; const av=Math.min($('hud').clientWidth,parseFloat(getComputedStyle($('fx')).maxWidth)||1e4)-36, kx=e.querySelector('.katex-html'); let w=0; kx&&kx.querySelectorAll('.base').forEach(b=>w+=b.offsetWidth); if(w>av) e.style.fontSize=Math.max(9,parseFloat(getComputedStyle(e).fontSize)*av/w*.98).toFixed(1)+'px'; }
  const relay=()=>{ if(!st.lay) st.lay=requestAnimationFrame(()=>{ st.lay=0; layout(); }); };
  function fit(){ const f=$('fm'), base=st.W<720?21:30; f.style.fontSize=base+'px'; const e=f.querySelector('.katex-html'); if(!e) return; const ps=getComputedStyle(f.parentElement), av=f.parentElement.clientWidth-parseFloat(ps.paddingLeft)-parseFloat(ps.paddingRight)-2, w=e.scrollWidth||e.offsetWidth; let W=0; e.querySelectorAll('.base').forEach(b=>W+=b.offsetWidth); W=Math.max(W,w>av?w:0); if(W>av) f.style.fontSize=Math.max(11,base*av/W*.97).toFixed(1)+'px'; }

  // ---- grafico 2D dentro la scena (curve σ–ε, Wöhler, Eulero–Johnson, cerchio di Mohr…)
  function makePlot(o){ const c=$('pcv'), g=c.getContext('2d'), m={l:46,r:12,t:22,b:30}; let w=0,h=0;
    const lx=x=>o.lx?Math.log10(x):x, X=x=>m.l+(lx(x)-lx(o.x[0]))/(lx(o.x[1])-lx(o.x[0]))*(w-m.l-m.r), Y=y=>h-m.b-(y-o.y[0])/(o.y[1]-o.y[0])*(h-m.t-m.b);
    const col=v=>typeof v==='number'?'#'+v.toString(16).padStart(6,'0'):v;
    const text=(s,x,y,c2,al)=>{ g.textAlign=al; const tw=g.measureText(s).width; let l=al==='right'?x-tw:al==='center'?x-tw/2:x; const nx=clamp(l,2,Math.max(2,w-tw-3)); x+=nx-l; g.lineWidth=3; g.strokeStyle='rgba(8,14,20,.85)'; g.strokeText(s,x,y); g.fillStyle=col(c2); g.fillText(s,x,y); };
    const G={X,Y,o,
      clear(){ const d=Math.min(devicePixelRatio,2), W=c.clientWidth, H=c.clientHeight; if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=W*d;c.height=H*d;} w=W;h=H; g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,w,h); g.font='11.5px "JetBrains Mono",monospace'; return G; },
      axes(xt=[],yt=[],xf=v=>txt(v,0),yf=v=>txt(v,0)){ g.strokeStyle='rgba(220,232,244,.11)'; g.lineWidth=1;
        for(const v of xt){ g.beginPath(); g.moveTo(X(v),m.t); g.lineTo(X(v),h-m.b); g.stroke(); text(xf(v),X(v),h-m.b+13,'#8fa5ba','center'); g.strokeStyle='rgba(220,232,244,.11)'; g.lineWidth=1; }
        for(const v of yt){ g.beginPath(); g.moveTo(m.l,Y(v)); g.lineTo(w-m.r,Y(v)); g.stroke(); text(yf(v),m.l-5,Y(v)+4,'#8fa5ba','right'); g.strokeStyle='rgba(220,232,244,.11)'; g.lineWidth=1; }
        g.strokeStyle='rgba(220,232,244,.6)'; g.lineWidth=1.3; g.beginPath(); g.moveTo(m.l,m.t); g.lineTo(m.l,h-m.b); g.lineTo(w-m.r,h-m.b); g.stroke();
        text(o.xl||'',w-m.r,h-4,'#dce8f4','right'); text(o.yl||'',6,13,'#dce8f4','left'); return G; },
      path(pts,c2=C.cyan,lw=2,dash){ g.strokeStyle=col(c2); g.lineWidth=lw; g.setLineDash(dash||[]); g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1]))); g.stroke(); g.setLineDash([]); return G; },
      f(fn,a,b,c2,lw,dash,n=90){ const pts=[]; for(let i=0;i<=n;i++){ const x=o.lx?a*Math.pow(b/a,i/n):lerp(a,b,i/n), y=fn(x); if(isFinite(y)) pts.push([x,clamp(y,o.y[0]-1e9,o.y[1]*1.5)]); } return G.path(pts,c2,lw,dash); },
      fill(pts,c2,al=.2){ g.globalAlpha=al; g.fillStyle=col(c2); g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1]))); g.closePath(); g.fill(); g.globalAlpha=1; return G; },
      dot(x,y,c2=C.tau,r=5){ g.fillStyle=col(c2); g.beginPath(); g.arc(X(x),Y(y),r,0,7); g.fill(); g.strokeStyle='#070d14'; g.lineWidth=1.5; g.stroke(); return G; },
      t(x,y,s,c2='#dce8f4',al='left',dx=6,dy=-6){ text(s,X(x)+dx,Y(y)+dy,c2,al); return G; },
      hl(y,c2,s,dash=[4,4]){ G.path([[o.x[0],y],[o.x[1],y]],c2,1.2,dash); if(s) text(s,w-m.r-3,Y(y)-4,c2,'right'); return G; },
      vl(x,c2,s,dash=[4,4]){ G.path([[x,o.y[0]],[x,o.y[1]]],c2,1.2,dash); if(s) text(s,X(x)+4,m.t+10,c2,'left'); return G; } };
    return G; }

  // ---- impaginazione: zona libera del 3D (fuori da titolo, formula, grafico e comandi) e inquadratura
  const curCam=()=>st.view.cams?.[st.s]||st.view.cam;
  function layout(){ if(!st.view) return; const r=stage.getBoundingClientRect(); if(st.W!==r.width||st.H!==r.height){ st.W=r.width; st.H=r.height; R.setSize(st.W,st.H,false); RES.value.set(st.W,st.H); PXS.value=st.W<720?.82:st.W>1500?1.3:1; fit(); fitS(); st.labels.forEach(L=>{ const t=L._t; L._t=null; L.set(t); }); st.snap=true; }
    const dock=$('dock').getBoundingClientRect(), hud=$('hud').getBoundingClientRect(), rel=e=>{ const q=e.getBoundingClientRect(); return [q.left-r.left,q.top-r.top,q.right-r.left,q.bottom-r.top]; }; stage.style.setProperty('--dockh',(r.bottom-dock.top+8)+'px');
    const top=Math.min(hud.bottom-r.top,st.H*.5), bot=dock.top-r.top, c=curCam(); let x1=st.W, yb=bot, hx=0; for(const e of $('hud').children) if(e.offsetWidth) hx=Math.max(hx,e.getBoundingClientRect().right-r.left);
    if(st.plot){ const p=$('plot').getBoundingClientRect(); if(p.width>st.W*.7) yb=p.top-r.top; else x1=p.left-r.left; }
    // due zone possibili: sotto la formula oppure alla sua destra; si tiene quella in cui la scena riesce più grande
    const A={x:0,y:top,w:x1,h:yb-top}, B={x:hx+12,y:0,w:x1-hx-12,h:yb}, sc=f=>f.w<60||f.h<60?1e9:Math.max(c.w/f.w,c.h/f.h); const vb=$('views').offsetHeight?$('views').getBoundingClientRect().bottom-r.top:$('ref').getBoundingClientRect().bottom-r.top, fr=$('fx').offsetWidth?$('fx').getBoundingClientRect().right-r.left:0, D={x:fr+8,y:vb,w:x1-fr-8,h:yb-vb}; st.free=[A,D,B].reduce((m,f)=>sc(f)<sc(m)*.97?f:m);
    st.obs=[...$('hud').children].filter(e=>e.offsetWidth).map(rel); if(st.plot) st.obs.push(rel($('plot'))); st.obs.push(rel($('cap')),rel($('ctl')));
    st.dirty=true; aim(); }
  function aim(){ const c=curCam(), f=st.free, asp=st.W/st.H, tn=Math.tan(cam.fov*Math.PI/360), d=Math.max(c.w/(tn*asp*f.w/st.W), c.h/(tn*f.h/st.H))*.96, t=V(...c.t);
    st.goal={p:V(...c.dir).normalize().multiplyScalar(d).add(t),t,o:[-(f.x+f.w/2-st.W/2),-(f.y+f.h/2-st.H/2)]}; }
  const _s1=new THREE.Spherical(), _s2=new THREE.Spherical();
  function drive(dt){ const g=st.goal; if(!g) return; const q=st.snap?1:1-Math.exp(-dt*3.2); for(const i of[0,1]) st.off[i]+=(g.o[i]-st.off[i])*q;
    if(!st.user||st.snap){ _s1.setFromVector3(cam.position.clone().sub(oc.target)); _s2.setFromVector3(g.p.clone().sub(g.t)); let dth=_s2.theta-_s1.theta; if(dth>Math.PI) dth-=2*Math.PI; if(dth<-Math.PI) dth+=2*Math.PI; _s1.radius+=(_s2.radius-_s1.radius)*q; _s1.phi+=(_s2.phi-_s1.phi)*q; _s1.theta+=dth*q; oc.target.lerp(g.t,q); cam.position.setFromSpherical(_s1).add(oc.target); }
    cam.aspect=st.W/st.H; cam.setViewOffset(st.W,st.H,st.off[0],st.off[1],st.W,st.H); cam.updateProjectionMatrix(); oc.update(); }

  // ---- etichette: ognuna cerca un posto libero vicino al suo punto, senza coprire formula, grafico e comandi
  const _v=new THREE.Vector3(), TRY=[[0,0],[0,-34],[0,34],[60,0],[-60,0],[60,-34],[-60,-34],[60,34],[-60,34],[0,-68],[0,68],[120,0],[-120,0],[110,-60],[-110,-60],[110,60],[-110,60],[0,-105],[0,105],[180,0],[-180,0]];
  const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  function placeLabels(){ const pl=[], sc=st.W<720?.68:1, ord=[...st.labels].sort((a,b)=>(b.s-a.s));
    for(const L of ord){ const al=clamp(L.a); if(al<.02){ L.el.style.visibility='hidden'; if(L.ln) L.ln.style.opacity=0; L.fresh=true; continue; }
      _v.copy(L.pos).project(cam); const px=(_v.x*.5+.5)*st.W, py=(-_v.y*.5+.5)*st.H; let bx=0,by=0,best=1e9;
      for(let i=0;i<(L.s?1:TRY.length);i++){ const x=clamp(px+(L.dx+TRY[i][0])*sc,L.w/2+4,st.W-L.w/2-4), y=clamp(py+(L.dy+TRY[i][1])*sc,L.h/2+4,st.H-L.h/2-4), q=[x-L.w/2-3,y-L.h/2-2,x+L.w/2+3,y+L.h/2+2]; let pen=i*.1; for(const o of st.obs) if(hit(q,o)) pen+=20; for(const o of pl) if(hit(q,o)) pen+=8; if(pen<best){ best=pen; bx=x; by=y; if(pen<=i*.1) break; } }
      const tx=bx-px, ty=by-py; if(L.fresh||st.snap){ L.ox=tx; L.oy=ty; L.fresh=false; } else { L.ox+=(tx-L.ox)*.18; L.oy+=(ty-L.oy)*.18; } const x=px+L.ox, y=py+L.oy; pl.push([x-L.w/2-3,y-L.h/2-2,x+L.w/2+3,y+L.h/2+2]);
      L.el.style.visibility='visible'; L.el.style.opacity=al; L.el.style.transform=`translate(${(x-L.w/2).toFixed(1)}px,${(y-L.h/2).toFixed(1)}px)`;
      if(L.ln){ L.ln.style.opacity=al*.8; L.ln.setAttribute('x1',px); L.ln.setAttribute('y1',py); L.ln.setAttribute('x2',x); L.ln.setAttribute('y2',clamp(py,y-L.h/2,y+L.h/2)); } } }
  // ---- fili fra i pezzi e i termini della formula
  // senza indicazioni esplicite il filo parte dall’etichetta della scena che porta lo stesso simbolo
  function autoLinks(){ const E=[], seen=new Set(); for(const L of st.labels){ if(!L.id||L.a<.5||seen.has(L.id)||E.length>=4||L.nolink) continue; if(!$('fm').querySelector('.q-'+L.id)) continue; seen.add(L.id); E.push([L.id,L.pos]); } return E; }
  function drawLinks(){ const E=st.links==='auto'?autoLinks():st.links?Object.entries(st.links).filter(e=>e[1]):[], key=E.map(e=>e[0]).join(); if(key!==st.lkey){ st.lkey=key; st.dirty=true; } if(st.dirty) E.forEach(([id],i)=>{ if(!(id in st.lt)) st.lt[id]=Math.max(st.ft,.3+i*.6,...Object.values(st.lt).map(t=>t+.6)); }); const sv=$('links'), r=stage.getBoundingClientRect();
    while(st.LK.length<E.length){ const p=document.createElementNS('http://www.w3.org/2000/svg','path'), c=document.createElementNS('http://www.w3.org/2000/svg','circle'); p.setAttribute('pathLength',1); c.setAttribute('r',5); sv.append(p,c); st.LK.push({p,c}); }
    if(st.dirty){ st.dirty=false; st.pos={}; $('fm').querySelectorAll('.lit,.dim').forEach(e=>e.classList.remove('lit','dim')); E.forEach(([id])=>{ const e=$('fm').querySelectorAll('.q-'+id); if(!e.length) return; const b=e[e.length-1].getBoundingClientRect(); st.pos[id]={x:b.left-r.left+b.width/2,y:b.bottom-r.top+2,col:getComputedStyle(e[0]).color,e:[...e],on:null}; }); }
    st.LK.forEach((K,i)=>{ const e=E[i], q=e&&st.pos?.[e[0]]; if(!q){ K.p.style.display=K.c.style.display='none'; return; } const t0=st.lt[e[0]]??.3, al=ez((st.ft-t0)/.8), P3=typeof e[1]==='function'?e[1]():e[1]; if(!P3||al<=0){ K.p.style.display=K.c.style.display='none'; if(q.on!==0){ q.on=0; q.e.forEach(x=>{x.classList.add('dim');x.classList.remove('lit');}); } return; }
      _v.copy(P3).project(cam); const x=(_v.x*.5+.5)*st.W, y=(-_v.y*.5+.5)*st.H; K.p.style.display=K.c.style.display=''; const my=q.y+Math.min(60,Math.abs(y-q.y)*.5+14);
      K.p.setAttribute('d',`M${x.toFixed(1)},${y.toFixed(1)} Q${((x+q.x)/2).toFixed(1)},${my.toFixed(1)} ${q.x.toFixed(1)},${q.y.toFixed(1)}`); K.p.style.stroke=q.col; K.p.style.strokeDashoffset=1-al; K.p.style.opacity=al<1?.95:.95-.55*clamp((st.ft-t0-3.2)/2);
      K.c.setAttribute('cx',x); K.c.setAttribute('cy',y); K.c.setAttribute('r',4.5+1.6*Math.sin(st.T*4+i)); K.c.style.stroke=q.col; const on=al>.96?1:0; if(q.on!==on){ q.on=on; q.e.forEach(x=>{x.classList.toggle('dim',!on);x.classList.toggle('lit',!!on);}); } }); }

  // ---- caricamento di un'animazione
  function clear(){ if(st.g){ scene.remove(st.g); st.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) [].concat(o.material).forEach(m=>{m.map&&m.map.dispose();m.dispose();}); }); }
    st.labels.forEach(L=>{L.el.remove(); L.ln&&L.ln.remove();}); st.labels=[]; st.plot=null; st.links=null; st.card=null; st.skel=null; st.subt=null; st.lt={}; st.lkey=''; st.ng=-1; st.fs=-1; $('fm').innerHTML=$('fs').innerHTML=$('gz').innerHTML=''; $('plot').style.display='none'; stage.classList.remove('hp'); }
  const cap=(v,j)=>{ const t=v.steps[j], i=t.indexOf('|'); return i<0?['',t]:[t.slice(0,i).trim(),t.slice(i+1).trim()]; };
  const dur=(v,j)=>v.dur?.[j]??clamp(v.steps[j].split(' ').length*.34,5.5,14);
  function load(ti,vi=0,s=0){ clear(); st.ti=ti; st.vi=vi; const tp=topics[ti], v=tp.views[vi]; st.view=v; st.lvl=tp.lvl; st.snap=true; st.user=false;
    st.g=new THREE.Group(); scene.add(st.g); floor.position.y=v.floor??-1.5;
    const sl=v.slider; $('sl').style.display=sl?'flex':'none';
    if(sl){ const i=$('slIn'); i.min=sl.min; i.max=sl.max; i.step=sl.step; i.value=sl.val; st.p=sl.val; $('slLab').innerHTML=tex(sl.lab); showP(); }
    $('ttl').textContent=tp.name; $('ref').innerHTML=`${tp.tag&&tp.lvl?tp.tag:'§ '+tp.sec} · ${v.ref||''}${v.mag?`<i>${v.mag[0]==='!'?v.mag.slice(1):'deformazioni ingrandite '+v.mag}</i>`:''}`;
    $('views').innerHTML=''; if(tp.views.length>1) tp.views.forEach((w,j)=>{ const b=document.createElement('button'); b.textContent=w.name; b.setAttribute('aria-pressed',j===vi); b.onclick=()=>load(ti,j); $('views').appendChild(b); if(j===vi) requestAnimationFrame(()=>{ $('views').scrollLeft=b.offsetLeft-$('views').offsetLeft-60; }); });
    $('dots').innerHTML=''; v.steps.forEach((_,j)=>{ const b=document.createElement('button'); b.setAttribute('aria-label','Passo '+(j+1)+(cap(v,j)[0]?': '+cap(v,j)[0]:'')); b.innerHTML='<i></i>'; b.onclick=()=>go(j); $('dots').appendChild(b); });
    for(const l of[0,1]) $('lvl'+l).setAttribute('aria-pressed',l===st.lvl);
    $('topics').innerHTML=''; topics.forEach((t,j)=>{ if(t.lvl!==st.lvl) return; const b=document.createElement('button'); b.innerHTML=`<b>${t.tag||t.sec}</b>${t.short||t.name}`; b.setAttribute('aria-current',j===ti); b.onclick=()=>load(j); $('topics').appendChild(b); if(j===ti) requestAnimationFrame(()=>b.scrollIntoView({inline:'center',block:'nearest'})); });
    st.upd=v.make(k); go(s); st.upd(k); layout(); try{ history.replaceState(null,'','#'+tp.id+(vi?'-'+(vi+1):'')); }catch(e){} }
  function showP(){ const sl=st.view.slider; if(!sl) return; $('slVal').textContent=(sl.f?sl.f(st.p):txt(st.p,sl.d??0))+(sl.unit?' '+sl.unit:''); }
  function go(s,auto){ const n=st.view.steps.length; st.s=clamp(s,0,n-1); st.u=0; st.hold=0; st.user=false; if(!auto||st.mode==='end') setMode('play');
    const [h,t]=cap(st.view,st.s); $('cap').innerHTML=`<b>${st.s+1}/${n}${h?' · '+h:''}</b><span>${t}</span>`; relay(); }
  function setMode(m){ st.mode=m; $('bPlay').textContent=m==='play'?'⏸':m==='end'?'↻':'▶'; $('bPlay').setAttribute('aria-label',m==='play'?'Pausa':m==='end'?'Ricomincia':'Riprendi'); }

  $('bPrev').onclick=()=>go(st.u<.15?st.s-1:st.s); $('bNext').onclick=()=>go(st.s+1);
  $('bPlay').onclick=()=>{ if(st.mode==='play') setMode('pause'); else if(st.mode==='end') go(0); else setMode('play'); };
  $('slIn').oninput=e=>{ st.p=+e.target.value; showP(); };
  for(const l of[0,1]) $('lvl'+l).onclick=()=>load(topics.findIndex(t=>t.lvl===l));
  addEventListener('keydown',e=>{ if(e.target.tagName==='INPUT') return; if(e.key==='ArrowRight') go(st.s+1); else if(e.key==='ArrowLeft') go(st.s-1); else if(e.key===' '){ e.preventDefault(); $('bPlay').click(); } });
  new ResizeObserver(relay).observe(stage); document.fonts?.ready.then(()=>{ if(st.view){ fit(); relay(); } });
  const fromHash=()=>{ const m=/^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash), i=m?topics.findIndex(t=>t.id===m[1]):-1; if(i>=0&&(i!==st.ti||!st.view)) load(i,clamp((+m[2]||1)-1,0,topics[i].views.length-1)); return i>=0; };
  addEventListener('hashchange',fromHash);

  let last=performance.now();
  function tick(dt,draw=true){ const v=st.view; st.dt=st.mode==='pause'?0:dt;
    if(st.mode==='play'){ if(st.u<1) st.u=Math.min(1,st.u+dt/dur(v,st.s)); else if((st.hold+=dt)>1.8){ if(st.s<v.steps.length-1) go(st.s+1,true); else setMode('end'); } }
    if(st.mode!=='pause') st.T+=dt; st.ft+=dt;
    const ds=$('dots').children; for(let j=0;j<ds.length;j++) ds[j].firstChild.style.setProperty('--f',(j<st.s?100:j>st.s?0:st.u*100)+'%');
    st.upd&&st.upd(k); drive(dt); if(draw){ R.render(scene,cam); placeLabels(); drawLinks(); st.snap=false; } }
  function frame(t){ requestAnimationFrame(frame); tick(Math.min(.05,(t-last)/1000)); last=t; }

  const boot=d=>{ if(!fromHash()){ const ok=topics[d?.ti]?.views[d?.vi]; load(ok?d.ti:0,ok?d.vi:0,ok?d.s:0); } if(matchMedia('(prefers-reduced-motion:reduce)').matches){ st.u=1; setMode('pause'); }
    window.__t={st,load,go,tick,layout,topics}; if(!window.__NOLOOP) requestAnimationFrame(frame); };
  boot();
}
