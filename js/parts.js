// parts.js — pezzi ricorrenti: lamiere forate, rivetti, bulloni, ala e fusoliera.
import { THREE, C, V, M, Def, clamp, ez, lerp, bx, merge, sh, nz, hatchTex, panelTex } from './core.js';
const PI=Math.PI, H=Math.PI/2;
export const mkGeo=(p,ix,uv)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv||p.flatMap((_,i)=>i%3===0?[p[i]*.6,p[i+2]*.6]:[]),2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
// lastra di spessore t: fn(u,v,lato) dà [x,z]; lato=1 faccia superiore, 0 inferiore (serve per i fori svasati)
export function slab(fn,nu,nv,t,y0=0){ const p=[],ix=[], grid=(n,m,f)=>{ const b=p.length/3; for(let i=0;i<=n;i++)for(let j=0;j<=m;j++) p.push(...f(i/n,j/m)); for(let i=0;i<n;i++)for(let j=0;j<m;j++){ const q=b+i*(m+1)+j; ix.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1); } };
  const P=(u,v,s)=>{ const [x,z]=fn(u,v,s); return [x,y0+t*(s-.5),z]; };
  grid(nu,nv,(u,v)=>P(u,v,1)); grid(nu,nv,(u,v)=>P(u,v,0));
  for(const e of[0,1]){ grid(1,nv,(s,v)=>P(e,v,s)); grid(nu,1,(u,s)=>P(u,e,s)); } return mkGeo(p,ix); }
// distanza dal centro del foro al contorno rettangolare lungo la direzione a (0=+x)
const rayBox=(a,x0,x1,z0,z1)=>{ const c=Math.cos(a), s=Math.sin(a); return Math.min(c>1e-9?x1/c:c<-1e-9?x0/c:1e9, s>1e-9?z1/s:s<-1e-9?z0/s:1e9); };
// mezza lamiera attorno a un foro di raggio r: lato=1 parte destra (x>0), −1 parte sinistra. Mesh fitta vicino al foro.
export const halfHole=(side,r,W,Z,t,na=40,nr=22,zc=0,y0=0)=>slab((u,v)=>{ const a=(side>0?-H:H)+PI*v, R=rayBox(a,-W,W,-Z,Z), q=r+(R-r)*Math.pow(u,1.7); return [q*Math.cos(a),zc+q*Math.sin(a)]; },nr,na,t,y0);
// metà occhiello: corona fra il foro r e il bordo tondo R
export const halfRing=(r,R,t,na=40,nr=14,y0=0)=>slab((u,v)=>{ const a=-H+PI*v, q=r+(R-r)*u; return [q*Math.cos(a),q*Math.sin(a)]; },nr,na,t,y0);
// spaccato: metà lamiera (z<0) tagliata sul piano z=0, con mezzi fori; rt/rb = raggi in alto e in basso (svasatura)
export function cutPlate(x0,x1,w,t,holes=[],mat=M.alu(),hx=3){ const g=new THREE.Group(), cut=[], pc=[]; const cm=M.cut(1,1);
  const face=(a,b,c,d)=>{ const q=[a,t/2,0,b,t/2,0,c,-t/2,0,d,-t/2,0], uv=q.flatMap((_,i)=>i%3===0?[q[i]*hx,q[i+1]*hx]:[]); cut.push(mkGeo(q.map((v,i)=>i%3===2?.002:v),[0,2,1,0,3,2],uv)); };
  const hs=holes.map(h=>({rt:h.r,rb:h.r,...h})).sort((a,b)=>a.x-b.x);
  if(!hs.length){ pc.push(slab((u,v)=>[lerp(x0,x1,u),-w*(1-v)],2,2,t)); face(x0,x1,x1,x0); }
  hs.forEach((h,i)=>{ const a=i?(hs[i-1].x+h.x)/2:x0, b=i<hs.length-1?(h.x+hs[i+1].x)/2:x1; pc.push(slab((u,v,s)=>{ const an=PI+PI*v, r=s?h.rt:h.rb, R=rayBox(an,a-h.x,b-h.x,-w,1e-6); const q=r+(Math.max(R,r)-r)*u; return [h.x+q*Math.cos(an),Math.min(0,q*Math.sin(an))]; },6,48,t)); face(a,h.x-h.rt,h.x-h.rb,a); face(h.x+h.rt,b,b,h.x+h.rb); });
  g.add(new THREE.Mesh(merge(pc),mat),new THREE.Mesh(merge(cut),cm)); sh(g); g.userData.mat=mat; return g; }

// lamiera piana divisa lungo x=0 in due metà affiancate: la cricca può aprirla senza stirare la mesh. Vertici fitti vicino a x=0
export function splitPlane(W,Z,nx=44,nz=110,z0=0,pw=1.7){ const p=[],ix=[]; for(const s of[-1,1]){ const b=p.length/3; for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++) p.push(s*Math.max(1e-4,W*Math.pow(i/nx,pw)),0,z0+Z*j/nz); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const q=b+i*(nz+1)+j; s>0?ix.push(q,q+1,q+nz+1,q+1,q+nz+2,q+nz+1):ix.push(q,q+nz+1,q+1,q+1,q+nz+1,q+nz+2); } } return mkGeo(p,ix); }

// profilo del rivetto (raggio, quota): testa sopra la quota 0, gambo verso il basso. f=0 appena infilato, f=1 ribadito
export function rivetProfile({r=.25,grip=.4,head='tonda',f=1,tail=null,gap=0}){ const q=[], tl=tail??1.5*2*r, y1=-grip;
  if(head==='tonda'){ const Rh=2*r, h=1.45*r; for(let i=0;i<=10;i++){ const a=i/10*H; q.push([Rh*Math.sin(a)*(1-.0*a),h*Math.cos(a)]); } q.push([Rh,0],[r*1.02,0]); }
  else { const Rh=1.85*r, h=(Rh-r)/Math.tan(50*PI/180); q.push([0,.004],[Rh*.96,.004],[Rh,-.01],[r,-h]); }
  const rr=lerp(r-gap,r,clamp(f*2)), Rs=lerp(r-gap,1.5*r,ez(f)), hs=lerp(tl,.62*2*r,ez(f)), b=lerp(.12*r,.45*r,f); q.push([rr,y1+.001]);
  for(let i=0;i<=8;i++){ const t=i/8, bul=Math.sin(PI*clamp(.12+t*.88))*(.25*r)*f*(1-f*.35); q.push([Math.min(Rs+bul,Rs*1.18)-(t>.9?b*.3:0)-(i===0?Rs*.03:0),y1-hs*t]); } q.push([Math.max(.01,Rs-b),y1-hs-.0],[0,y1-hs]); return q.map(p=>new THREE.Vector2(Math.max(0,p[0]),p[1])); }
export const rivetGeo=o=>new THREE.LatheGeometry(rivetProfile(o),40);
export const rivMat=(o={})=>new THREE.MeshStandardMaterial({color:0xc9b98a,metalness:.85,roughness:.42,side:THREE.DoubleSide,...o});   // lega con conversione cromica, dal tono dorato

// bullone aeronautico: testa esagonale, gambo liscio, filetto, rondella e dado. Asse y, piano di appoggio della testa a y=0
export const hexGeo=(d,h,y=0)=>{ const R=.9*d, s=new THREE.Shape(); for(let i=0;i<6;i++){ const a=i*PI/3; i?s.lineTo(R*Math.cos(a),R*Math.sin(a)):s.moveTo(R*Math.cos(a),R*Math.sin(a)); } s.closePath();
  return new THREE.ExtrudeGeometry(s,{depth:h*.8,bevelEnabled:true,bevelThickness:h*.1,bevelSize:.05*d,bevelSegments:2}).rotateX(-H).translate(0,y+h*.1,0); };
export const threadGeo=(r,L,y)=>{ const n=Math.max(4,Math.round(L/(.22*r))), p=[[0,0]]; for(let i=0;i<n;i++) p.push([r*.86,L*i/n],[r,L*(i+.5)/n]); p.push([r*.8,L],[0,L]); return new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),32).translate(0,y,0); };
export function bolt(d,grip,mat=M.cad()){ const g=new THREE.Group(), r=d/2, add=(q,m=mat)=>{ const x=new THREE.Mesh(q,m); g.add(x); return x; }, wa=(y)=>add(new THREE.CylinderGeometry(d*1.02,d*1.02,.12*d,36).translate(0,y,0),M.steel());
  const o={g}; o.head=add(hexGeo(d,.6*d,.12*d)); o.w1=wa(.06*d); o.w2=wa(-grip-.06*d); o.nut=add(hexGeo(d,.72*d,-grip-.12*d-.72*d)); o.thr=add(threadGeo(r,.45*d,-grip-.12*d-.72*d-.42*d)); sh(g); return o; }

// ala rastremata con profilo NACA a 4 cifre, lungo x; pannelli e file di rivetti disegnati sulla pelle
export function wingGeo(L=5,c0=1.6,c1=.7,th=.14,nx=40,nc=26){ const p=[],uv=[],ix=[], yt=x=>5*th*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4), yc=x=>.02*(x<.4?(.8*x-x*x)/.16:(.2+.8*x-x*x)/.36);
  const pts=[]; for(let i=0;i<=2*nc;i++){ const s=i/nc, x=s<1?.5*(1+Math.cos(PI*s)):.5*(1-Math.cos(PI*(s-1))); pts.push([x,yc(x)+(s<1?1:-1)*yt(x)]); }
  for(let i=0;i<=nx;i++){ const u=i/nx, c=lerp(c0,c1,u); pts.forEach(([x,y],j)=>{ p.push(L*u,y*c,(x-.35)*c); uv.push(u,x*.999+(j>nc?1:0)); }); }
  const m=pts.length; for(let i=0;i<nx;i++)for(let j=0;j<m-1;j++){ const q=i*m+j; ix.push(q,q+1,q+m,q+1,q+m+1,q+m); }
  const b=p.length/3; pts.forEach(([x,y])=>{ p.push(L,y*c1,(x-.35)*c1); uv.push(0,0); }); for(let j=1;j<nc;j++) ix.push(b+j,b+2*nc-j,b+j-1,b+j-1,b+2*nc-j,b+2*nc-j+1);
  return mkGeo(p,ix,uv); }
export const wingDef=(L,c0,c1,th)=>new Def(wingGeo(L,c0,c1,th),M.str({map:panelTex(7,3),metalness:.45,roughness:.5}));
// tronco di fusoliera lungo z, aperto alle estremità: si vedono ordinate e correnti con il primer
export function fuselage(r=.85,L=4.4,x=0,y=0){ const g=new THREE.Group(), pr=M.primer(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,56,1,true).rotateX(H),M.alu({map:panelTex(10,4),color:0xd6dde2,roughness:.5})),new THREE.Mesh(new THREE.CylinderGeometry(r*.985,r*.985,L*.998,56,1,true).rotateX(H),pr));
  for(let i=0;i<=5;i++) g.add(new THREE.Mesh(new THREE.TorusGeometry(r*.94,.035,6,48).translate(0,0,-L/2+.03+i*(L-.06)/5),pr)); for(let i=0;i<18;i++){ const a=i/18*2*PI; g.add(new THREE.Mesh(bx(.04,.04,L*.99,1,1,1,r*.955*Math.cos(a),r*.955*Math.sin(a),0),pr)); } g.position.set(x,y,0); return sh(g); }
