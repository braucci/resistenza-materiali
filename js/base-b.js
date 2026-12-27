// base-b.js — livello base, § 2.5–2.10: flessione, torsione, flessione e taglio,
// carico di punta, geometria delle masse, fatica.
import { wingDef, fuselage, halfHole } from './parts.js';
import { THREE, C, V, M, Def, Flow, clamp, ez, sub, lerp, fmt, txt, sig, tauC, bx, merge, iGeo, tubeGeo, line, setLine, ghost, wall, gridTex, fade, nz } from './core.js';
const tx=String.raw, PI=Math.PI, col=new THREE.Color();
const sh=m=>{ m.castShadow=m.receiveShadow=true; return m; };
// trave incurvata ad arco di cerchio (curvatura c>0: fibre inferiori tese)
const bend=(p,o,c)=>{ if(Math.abs(c)<1e-5) return o.copy(p); const R=1/c, f=p.x*c; return o.set((R-p.y)*Math.sin(f),R-(R-p.y)*Math.cos(f),p.z); };
// diagramma a striscia: ordinata f(x) riportata sopra la linea di base y0
function strip(k,x0,x1,n,colr,op=.5){ const g=new THREE.PlaneGeometry(1,1,n,1), m=k.add(new THREE.Mesh(g,M.flat(colr,op))), P=g.attributes.position;
  return {m,set(y0,f,u=1,z=0){ for(let i=0;i<=n;i++){ const x=lerp(x0,x1,i/n*u); P.setXYZ(i,x,y0+f(x),z); P.setXYZ(n+1+i,x,y0,z); } P.needsUpdate=true; }}; }
const dotG=(k,c=C.g,r=.06)=>k.add(new THREE.Mesh(new THREE.SphereGeometry(r,20,12),M.flat(c)));

// ------------------------------------------------------------------ 2.5 flessione
const fibre={ name:'Dentro la trave inflessa', ref:'fig. 2.20–2.21 · eq. (2.24)', mag:'(molto)', cam:{dir:[.3,.2,1],t:[0,.3,0],w:3.1,h:1.25}, cams:{2:{dir:[.3,.2,1],t:[0,1.15,0],w:3.1,h:2.15},3:{dir:[.3,.2,1],t:[0,.95,0],w:3.2,h:1.9}}, floor:-1.2,
  steps:['Le coppie incurvano|Due coppie Mf uguali e opposte agiscono agli estremi: l’asse, diritto, diventa un arco di cerchio.',
    'Chi si allunga e chi si accorcia|Le fibre dalla parte convessa si allungano, quelle dalla parte concava si accorciano. In mezzo c’è uno strato che si incurva ma conserva la sua lunghezza: lo strato neutro.',
    'Le sezioni restano piane|È l’ipotesi di Navier–Bernoulli: ogni sezione ruota attorno all’asse neutro come una porta sul cardine. Prolungate, le sezioni s’incontrano nel centro di curvatura O. L’allungamento di una fibra dipende solo dalla sua distanza y.',
    'La tensione è lineare|Per la legge di Hooke anche la σ cresce con y: nulla sull’asse neutro, massima sulle fibre estreme. La somma dei momenti di tutte queste tensioni è proprio Mf.'],
  make(k){ const L=4.4,h=.9,w=.6, d=new Def(bx(L,h,w,56,8,2),M.str({map:gridTex(22,6)})); k.add(d.mesh);
    const nl=k.add(line([V(),V()],0xffffff,.95)), ra=k.add(line([V(),V()],C.aid,.9,.07)), rb=k.add(line([V(),V()],C.aid,.9,.07)), O=dotG(k,C.aid,.05);
    const mr=k.arc(C.force,.6,3.6), ml=k.arc(C.force,.6,3.6,.028,true), P=[-.4,-.27,-.13,0,.13,.27,.4].map(y=>({y,a:k.arrow(C.ten,.022)}));
    const lO=k.lab('O',V(),{c:'s',dy:-16}), lR=k.lab('R',V(),{c:'s',dx:16}), ln=k.lab('~strato neutro',V(),{c:'n',dy:22}), ly=k.lab('\\sigma=E\\,\\dfrac{y}{R}',V(),{c:'v',dx:88,dy:-10}), lM=k.lab('M_f',V(),{c:'s',dy:-26}), a=V(),b=V(),n=V();
    return ()=>{ const c=.3*ez(k.ph(0)), q=ez(k.ph(1)), g=ez(k.ph(2)), s=ez(k.ph(3)), R=c>1e-4?1/c:1e4;
      d.warp((p,o,cc)=>{ bend(p,o,c); sig(cc,-q*p.y/(h/2)*.95); });
      const pts=[]; for(let i=0;i<=40;i++){ bend(V(-L/2+L*i/40,0,w/2+.004),a,c); pts.push(a.clone()); } setLine(nl,pts); nl.material.opacity=q;
      const oc=V(0,Math.min(R,3.1),0); O.position.copy(oc); O.visible=g>.05; lO.pos.copy(oc); lO.a=g;
      for(const [l,x] of [[ra,-.75],[rb,.75]]){ bend(V(x,-h/2,w/2),a,c); setLine(l,[a.clone(),a.clone().lerp(oc,g)]); l.material.opacity=g; } lR.pos.copy(a).lerp(oc,.55); lR.a=g;
      bend(V(L/2,0,0),a,c); bend(V(-L/2,0,0),b,c); mr.o.position.copy(a); ml.o.position.copy(b); mr.o.rotation.z=-1.8+L/2*c; ml.o.rotation.z=PI-1.8-L/2*c; mr.a(ez(k.ph(0))); ml.a(ez(k.ph(0)));
      lM.pos.copy(a).add(V(.5,.6,0)); ln.pos.copy(pts[8]); ln.a=q;
      for(const e of P){ bend(V(L/2,e.y,0),a,c); bend(V(L/2-.05,e.y,0),b,c); n.subVectors(a,b).normalize(); const v=-.8*s*e.y/.4; e.a.m.color.set(v>0?C.ten:C.com); e.a.m.emissive.set(v>0?C.ten:C.com);
        if(v>=0) e.a.dir(a,n,v,s); else e.a.set(a.clone().addScaledVector(n,-v),a.clone(),s); }
      bend(V(L/2,-.4,0),a,c); ly.pos.copy(a); ly.a=s;
      k.F(k.s===0?'M_f\\ \\Rightarrow\\ \\text{curvatura }\\dfrac{1}{R}':k.s===1?'\\ell_{\\text{tese}}\\;>\\;\\ell_0\\;>\\;\\ell_{\\text{compresse}}':k.s===2?'\\varepsilon=\\dfrac{(R+y)\\,d\\varphi-R\\,d\\varphi}{R\\,d\\varphi}=\\dfrac{y}{R}'
        :'\\sigma(y)=\\dfrac{M_f}{I}\\,y,\\qquad \\dfrac{1}{R}=\\dfrac{M_f}{E\\,I}\\qquad(EI:\\ \\text{rigidezza flessionale})'); }; } };

const doppioT={ name:'Doppio T o quadrato pieno', ref:'esercizio 2.3 · fig. 2.24–2.25 · eq. (2.25)', mag:'(a pari scala)', cam:{dir:[.35,.5,1],t:[0,.1,0],w:2.6,h:1.9},
  steps:['Stesso peso, due forme|Un doppio T da 50 × 136 mm e un quadrato pieno da 35,8 mm: stessa area, 1280 mm², stesso materiale.',
    'Stesso momento|Nel quadrato il materiale è raccolto attorno all’asse neutro: i bracci sono corti e per fare lo stesso momento servono tensioni enormi. Nel doppio T le solette lavorano lontano, con un braccio lungo.',
    'Il modulo di resistenza|Wf = I/ymax riassume la forma in un solo numero. A pari peso il doppio T resiste 7,4 volte di più: per questo i longheroni sono fatti così.'],
  slider:{lab:'M_f',min:1,max:14,val:12,step:.5,unit:'kN·m',d:1},
  make(k){ const L=4, dI=new Def(iGeo(L,.5,1.36,.08,.04,48)), dQ=new Def(bx(L,.358,.358,48,4,2)); dI.mesh.position.z=-1; dQ.mesh.position.z=1.1; k.add(dI.mesh,dQ.mesh);
    const lI=k.lab('',V(.9,.7,-1),{c:'ok',dy:-56}), lQ=k.lab('',V(.9,-.1,1.1),{c:'r',dy:70}), wI=k.lab('W_f=\\dfrac{I}{y_{max}}=56\\,722\\ \\mathrm{mm^3}',V(-1.5,.7,-1),{dy:-56}), wQ=k.lab('W_f=\\dfrac{a^3}{6}=7632\\ \\mathrm{mm^3}',V(-1.5,-.1,1.1),{dy:70});
    return ()=>{ const Mf=k.p*ez(k.ph(1)), sI=Mf*1e6/56722, sQ=Mf*1e6/7632, cI=Mf*.0012, cQ=Math.min(.34,Mf*.034), brk=sQ>469;
      dI.warp((p,o,c)=>{ bend(p,o,cI); sig(c,-p.y/.68*sI/216*.9); }); dQ.warp((p,o,c)=>{ bend(p,o,cQ); sig(c,-p.y/.179*Math.min(1,sQ/216)); if(brk) c.lerp(col.set(0xff1030),.35*(1+Math.sin(k.T*7))*Math.abs(p.y)/.179); });
      lI.set(`\\sigma_{max}=\\dfrac{M_f}{W_f}=${fmt(sI,1)}\\ \\mathrm{MPa}`); lI.el.className='lb '+(sI>216?'r':'ok'); lI.a=k.ph(1);
      lQ.set(`\\sigma_{max}=${fmt(sQ,0)}\\ \\mathrm{MPa}`+(brk?'>R_m=469':'')); lQ.el.className='lb '+(sQ>216?'r':'ok'); lQ.a=k.ph(1); wI.a=wQ.a=ez(k.ph(2));
      k.F(k.s<2?'\\sigma_{max}=\\dfrac{M_f}{W_f}\\le\\sigma_{amm}=216\\ \\mathrm{MPa}':'W_f=\\dfrac{I}{y_{max}}:\\qquad \\dfrac{56\\,722}{7632}=7{,}4',{gauge:k.s>=1?[{v:sI,max:216,d:0,lab:'\\text{doppio T}'},{v:sQ,max:216,d:0,lab:'\\text{quadrato}'}]:null}); }; } };

// ------------------------------------------------------------------ 2.6 torsione
const albero={ name:'Sezione circolare', ref:'fig. 2.27–2.29 · eq. (2.29)–(2.30)', mag:'(molto)', cam:{dir:[.6,.3,1],t:[.2,0,0],w:2.9,h:1.5},
  steps:['Le sezioni ruotano|Due coppie Mt agiscono in piani perpendicolari all’asse. Ogni sezione ruota un poco rispetto alla vicina e le generatrici, da rette, diventano eliche.',
    'L’ipotesi di Coulomb|Le sezioni circolari ruotano come dischi rigidi e restano piane. Un punto lontano dall’asse percorre più strada: lo scorrimento γ = r·θ cresce con il raggio, e con esso la τ.',
    'Tensioni che girano|Le τ girano attorno all’asse, nulle al centro e massime al bordo. Il materiale vicino all’asse lavora poco: per questo gli alberi si fanno cavi.',
    'Dimensionare l’albero|Rovesciando la formula si trova il diametro minimo. Per 4 kN·m e un acciaio con τamm = 92 MPa servono 60,5 mm. Il diametro compare al cubo: raddoppiandolo l’albero porta otto volte tanto.'],
  slider:{lab:'M_t',min:.5,max:6,val:4,step:.25,unit:'kN·m',d:2},
  make(k){ const L=4,R=.5, d=new Def(new THREE.CylinderGeometry(R,R,L,56,40).rotateZ(-PI/2),M.str({map:gridTex(12,16)})); k.add(d.mesh); k.add(wall(-2.2,1.8,1.6));
    const mt=k.arc(C.force,.8,4.6); mt.o.rotation.y=PI/2; mt.o.position.x=2.3; const grp=k.add(new THREE.Group()); grp.position.x=2.012; const P=[];
    for(const [n,q] of[[6,.4],[10,.78]]) for(let i=0;i<n;i++){ const a=i/n*2*PI, ar=k.arrow(C.tau,.02); grp.add(ar.o); P.push({y:q*R*Math.cos(a),z:q*R*Math.sin(a),q,ar}); }
    const lv=k.lab('',V(2,R,0),{c:'v',dy:-64,dx:30}), lM=k.lab('M_t',V(2.3,.8,0),{c:'s',dy:-18});
    return ()=>{ const Mt=k.p, a=ez(k.ph(0)), th=.22*Mt/4*a, q=ez(k.ph(2)), tm=16*Mt*1e6/(PI*60.5**3);
      d.warp((p,o,c)=>{ const f=th*(p.x+2), cs=Math.cos(f), sn=Math.sin(f); o.set(p.x,p.y*cs-p.z*sn,p.y*sn+p.z*cs); tauC(c,a*Math.hypot(p.y,p.z)/R*tm/100); });
      grp.rotation.x=th*4; for(const e of P) e.ar.dir(V(0,e.y,e.z),V(0,-e.z,e.y).normalize(),.5*e.q*q*Mt/4,q);
      mt.a(a); lv.a=q; lv.set(`\\tau_{max}=${fmt(tm,1)}\\ \\mathrm{MPa}`); lv.el.className='lb '+(tm>92.05?'r':'v');
      k.F([tx`\gamma=r\,\theta`,tx`\tau(r)=G\,\gamma=G\,\theta\,r`,tx`\tau_{max}=\dfrac{M_t}{W_t},\qquad \theta=\dfrac{M_t}{G\,I_p}`,tx`d\ge\sqrt[3]{\dfrac{16\,M_t}{\pi\,\tau_{amm}}}`][k.s],{sub:['','',tx`\tau(r)=\dfrac{M_t}{I_p}\,r\qquad W_t=\dfrac{I_p}{R}=\dfrac{\pi d^3}{16}`,tx`=\sqrt[3]{\dfrac{16\cdot4\cdot10^6}{\pi\cdot92}}=60{,}5\ \mathrm{mm}`][k.s],gauge:k.s>=2?{v:tm,max:92.05,d:1,lab:tx`\tau_{max}`}:null}); }; } };

const fessura={ name:'Tubo chiuso o fessurato', ref:'fig. 2.31 · tab. 2.4 · eq. (2.32)–(2.33)', mag:'!rotazione di 1 m di tubo in scala vera', cam:{dir:[.75,.35,1],t:[.2,-.15,0],w:2.9,h:1.9},
  steps:['Lo stesso tubo, con un taglio|Tubo di comando in 2024-T4, R = 20 mm e t = 2 mm, torto da 20 N·m. Uno è chiuso, l’altro ha una fessura lungo una generatrice.',
    'Tubo chiuso|Le τ corrono lungo tutta la parete nello stesso verso, con braccio R. Al metro ruota di 0,41°: a occhio non si vede.',
    'Tubo fessurato|Le τ non possono attraversare la fessura: arrivate al bordo tornano indietro dentro lo spessore. Il braccio non è più R ma dell’ordine di t. Il tubo ruota di 124° al metro e i lembi scorrono.',
    'Quanto si perde|I rapporti dipendono solo da R/t = 10: tensioni 30 volte più alte, rotazione 300 volte più grande. Un cassone alare deve quindi restare chiuso.'],
  make(k){ const L=4,R=.42,t=.09, dc=new Def(tubeGeo(R,t,L,40,56),M.str({map:gridTex(12,12)})), ds=new Def(tubeGeo(R,t,L,40,56,.07),M.str({map:gridTex(12,12)}));
    dc.mesh.position.z=-.75; ds.mesh.position.z=.8; k.add(dc.mesh,ds.mesh); k.add(wall(-2.2,1.6,3));
    const circ=(r,n,a0,a1)=>{ const p=[]; for(let i=0;i<=n;i++){ const a=lerp(a0,a1,i/n); p.push(V(0,r*Math.cos(a),r*Math.sin(a))); } return p; };
    const fc=new Flow(circ(R,48,0,2*PI*(47/48)),18,C.tau,.035), g1=k.add(new THREE.Group()); g1.add(fc.o); g1.position.set(2.03,0,-.75);
    const fs=new Flow([...circ(R+t*.3,40,.1,2*PI-.1),...circ(R-t*.3,40,2*PI-.1,.1)],28,C.tau,.022), g2=k.add(new THREE.Group()); g2.add(fs.o); g2.position.set(2.03,0,.8);
    const lc=k.lab('',V(2,R,-.75),{c:'ok',dy:-62,dx:40}), ls=k.lab('',V(0,-R,.8),{c:'r',dy:64});
    return ()=>{ const a=ez(k.ph(1)), b=ez(k.ph(2)), thc=.0072*a/L*1, ths=2.17*b/L, w=ths*R*R;
      dc.warp((p,o,c)=>{ const f=thc*(p.x+2), cs=Math.cos(f), sn=Math.sin(f); o.set(p.x,p.y*cs-p.z*sn,p.y*sn+p.z*cs); tauC(c,.1*a); });
      ds.warp((p,o,c)=>{ const f=ths*(p.x+2), cs=Math.cos(f), sn=Math.sin(f); let an=Math.atan2(p.z,p.y); if(an<0) an+=2*PI; o.set(p.x-w*(an-PI),p.y*cs-p.z*sn,p.y*sn+p.z*cs); tauC(c,.95*b); });
      fc.step(k.T*.5,1,a); fs.step(k.T*.9,1,b); g2.rotation.x=ths*4;
      lc.a=a; lc.set(tx`\tau=3{,}98\ \mathrm{MPa}\quad \theta=0{,}414^\circ/\mathrm{m}`);
      ls.a=b; ls.set(tx`\tau_{max}=119{,}4\ \mathrm{MPa}\quad \theta=124{,}3^\circ/\mathrm{m}`);
      k.F([tx`M_t=20\ \mathrm{N\,m}`,tx`\tau=\dfrac{M_t}{2\pi R^2\,t}`,tx`\tau_{max}=\dfrac{M_t\,t}{I_t},\qquad I_t=\dfrac{2\pi R\,t^3}{3}`,tx`\dfrac{\tau_1}{\tau_2}=3\,\dfrac{R}{t},\qquad \dfrac{\theta_1}{\theta_2}=3\Big(\dfrac{R}{t}\Big)^2`][k.s],{sub:['',tx`I_t=2\pi R^3\,t,\qquad \theta=\dfrac{M_t}{G\,I_t}`,tx`\text{in generale, per una sezione aperta: }I_t=\sum\dfrac{a_i\,t_i^3}{3}`,tx`R/t=10\ \Rightarrow\ 30\text{ volte la tensione},\ 300\text{ volte la rotazione}`][k.s]}); }; } };

const rect=(b,h,x=0,z0=0)=>[V(x,h/2,z0-b/2),V(x,h/2,z0+b/2),V(x,-h/2,z0+b/2),V(x,-h/2,z0-b/2)];
const bredt={ name:'Bredt: il cassone alare', ref:'fig. 2.32, 2.36 · eq. (2.34)–(2.36) · esercizio 2.4', mag:'×20', cam:{dir:[1,.4,.75],t:[.3,0,0],w:2.7,h:1.6},
  steps:['Il flusso di taglio|In un cassone sottile e chiuso le τ percorrono la linea media. Il prodotto q = τ·t, il flusso di taglio, è lo stesso in ogni punto del contorno.',
    'Come l’acqua in un canale|Dove il canale si stringe l’acqua corre, dove si allarga rallenta, ma la portata non cambia. Così la τ è maggiore nei pannelli da 2 mm e minore nelle anime da 3 mm.',
    'Perché compare l’area|Ogni tratto ds del flusso, per il suo braccio r, dà il doppio dell’area di un triangolino. Sommati, i triangolini ricoprono tutta l’area Am racchiusa: da qui Mt = 2·q·Am.',
    'La rotazione|La rigidezza torsionale cresce con il quadrato dell’area racchiusa. A parità di peso vince la sezione che racchiude di più. Muovi Mt e controlla il limite di 1,5° al metro.'],
  slider:{lab:'M_t',min:2,max:20,val:12,step:1,unit:'kN·m'},
  make(k){ const L=3,b=4,h=1.5,tp=.05,ta=.08, geo=merge([bx(L,tp,b,30,1,8,0,h/2,0),bx(L,tp,b,30,1,8,0,-h/2,0),bx(L,h,ta,30,6,1,0,0,b/2),bx(L,h,ta,30,6,1,0,0,-b/2)]);
    const d=new Def(geo,M.str({map:gridTex(10,3)})); k.add(d.mesh); k.add(wall(-L/2-.2,2.4,5));
    const g=k.add(new THREE.Group()); g.position.x=L/2+.03; const fl=new Flow(rect(b,h),30,C.tau,.05); g.add(fl.o);
    const am=new THREE.Mesh(new THREE.PlaneGeometry(b,h).rotateY(PI/2),M.flat(C.cyan,.22)); g.add(am);
    const tri=new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(),V(),V()]),M.flat(C.tau,.6)); g.add(tri); const mt=k.arc(C.force,.55,4.6); mt.o.rotation.y=PI/2; mt.o.position.x=L/2+.9;
    const lq=k.lab('',V(L/2,h/2,.6),{c:'v',dy:-60,dx:-60}), l1=k.lab('',V(L/2,h/2,-1.4),{c:'v',dy:-40,dx:70}), l2=k.lab('',V(L/2,0,b/2),{c:'v',dx:-90,dy:30}), lA=k.lab('A_m=0{,}060\\ \\mathrm{m^2}',V(L/2,.1,.85),{c:'s'}), lt=k.lab('',V(L/2,-h/2,0),{c:'v',dy:60});
    return ()=>{ const Mt=k.p, q=Mt*1000/120, th=Mt*1000*7.234e-5, a=ez(k.ph(0)), rot=th*PI/180*20*ez(k.ph(3))*2/3;
      d.warp((p,o,c)=>{ const f=rot*(p.x+L/2)/L, cs=Math.cos(f), sn=Math.sin(f); o.set(p.x,p.y*cs-p.z*sn,p.y*sn+p.z*cs); tauC(c,a*q/(Math.abs(p.y)>h/2-.1?2:3)/70); });
      g.rotation.x=rot; fl.step(k.T*q/100*.9,.7+q/160,a); am.visible=k.s>=2; lA.a=k.s===2?1:0;
      const pr=rect(b,h), per=2*(b+h), s=(k.T*.9)%per, pt=s<b?[0,s/b]:s<b+h?[1,(s-b)/h]:s<2*b+h?[2,(s-b-h)/b]:[3,(s-2*b-h)/h], p0=pr[pt[0]].clone().lerp(pr[(pt[0]+1)%4],pt[1]), p1=pr[pt[0]].clone().lerp(pr[(pt[0]+1)%4],Math.min(1,pt[1]+.12));
      tri.geometry.setFromPoints([V(),p0.setX(.01),p1.setX(.01)]); tri.visible=k.s===2; mt.a(a);
      lq.set(`q=${fmt(q,1)}\\ \\mathrm{N/mm}`); l1.set(`\\tau_p=${fmt(q/2,1)}\\ \\mathrm{MPa}`); l2.set(`\\tau_a=${fmt(q/3,1)}\\ \\mathrm{MPa}`); l1.a=l2.a=k.ph(1);
      lt.a=k.ph(3); lt.set(`\\theta=${fmt(th,3)}^\\circ/\\mathrm{m}`); lt.el.className='lb '+(th>1.5?'r':'v');
      k.F([tx`q=\tau\,t\quad[\mathrm{N/mm}]`,tx`\tau_1\,t_1=\tau_2\,t_2`,tx`M_t=\oint q\,r\,ds=2\,q\,A_m`,tx`\theta=\dfrac{M_t}{G\,I_t},\qquad I_t=\dfrac{4A_m^2}{\oint ds/t}`][k.s],{sub:['','',tx`\Rightarrow\ q=\dfrac{M_t}{2A_m},\qquad \tau=\dfrac{M_t}{2A_m\,t}`,tx`I_t=\dfrac{4\cdot0{,}060^2}{500}=2{,}88\cdot10^{-5}\ \mathrm{m^4}`][k.s],gauge:k.s===3?{v:th,max:1.5,d:2,lab:tx`\theta`,u:'°/m'}:null}); }; } };

const celle={ name:'Sezione a due celle', ref:'fig. 2.37–2.38 · eq. (2.37) · esercizio 2.5', cam:{dir:[1,.28,.22],t:[0,0,1.6],w:3.2,h:1.3},
  steps:['Due circuiti affiancati|Il bordo d’attacco e il cassone hanno in comune l’anima anteriore. In ogni cella circola il suo flusso: q₁ e q₂.',
    'Un’equazione non basta|L’equilibrio dice solo che i due flussi, insieme, danno Mt. Con due incognite e una sola equazione la sezione è iperstatica.',
    'Girano insieme|Manca una condizione sulla deformazione. Le centine conservano la forma della sezione, quindi le due celle ruotano dello stesso θ: ecco la seconda equazione.',
    'Il risultato|Con Mt = 12 kN·m quasi tutto passa dal cassone. Nell’anima comune i due flussi sono opposti e resta la differenza. Il bordo d’attacco irrigidisce comunque l’ala dell’11 %.'],
  make(k){ const L=1.1,b=4,h=1.5,R=.75, ma=M.alu();
    const geo=merge([bx(L,.05,b,1,1,1,0,h/2,b/2),bx(L,.05,b,1,1,1,0,-h/2,b/2),bx(L,h,.08,1,1,1,0,0,0),bx(L,h,.08,1,1,1,0,0,b)]); sh(k.add(new THREE.Mesh(geo,ma)));
    sh(k.add(new THREE.Mesh(tubeGeo(R,.03,L,2,40,PI).rotateX(PI/2),ma)));
    const x=L/2+.03, nose=[]; for(let i=0;i<=24;i++){ const a=PI/2+PI*i/24; nose.push(V(x,(R-.12)*Math.sin(a),(R-.12)*Math.cos(a)-.1+ .0)); }
    const f1=new Flow(nose.map(p=>p.clone()),14,C.tau,.04), f2=new Flow([V(x,h/2-.13,.14),V(x,h/2-.13,b-.14),V(x,-h/2+.13,b-.14),V(x,-h/2+.13,.14)],26,C.tau,.05); k.add(f1.o,f2.o);
    const l1=k.lab('q_1',V(x,0,-.3),{c:'s',dy:-10}), l2=k.lab('q_2',V(x,0,2),{c:'s'}), ld=k.lab('q_2-q_1',V(x,0,0),{c:'v',dy:-104}), lt=k.lab('',V(x,h/2,3.2),{c:'ok',dy:-48});
    const t1=k.lab('39{,}7\\ \\mathrm{MPa}',V(x,-.4,-.6),{c:'n',dx:40,dy:50}), t2=k.lab('47{,}1\\ \\mathrm{MPa}',V(x,h/2,2),{c:'n',dy:-26}), t3=k.lab('31{,}4\\ \\mathrm{MPa}',V(x,0,b),{c:'n',dx:54});
    return ()=>{ const r=ez(k.ph(3)); f1.step(k.T*.4,.8,1); f2.step(k.T*.94,1.15,1);
      l1.set(k.s<3?'q_1':'q_1=39{,}7\\ \\mathrm{N/mm}'); l2.set(k.s<3?'q_2':'q_2=94{,}2\\ \\mathrm{N/mm}'); ld.set(k.s<3?'q_2-q_1':'q_2-q_1=54{,}4\\ \\mathrm{N/mm}\\ (18{,}1\\ \\mathrm{MPa})');
      t1.a=t2.a=t3.a=r; lt.a=r; lt.set('\\theta=0{,}783^\\circ/\\mathrm{m}\\quad(\\text{cassone da solo: }0{,}868)');
      k.F(k.s===0?'\\tau=\\dfrac{q}{t}\\ \\text{in ogni pannello}':k.s===1?'M_t=2A_{m1}\\,q_1+2A_{m2}\\,q_2':'\\theta=\\dfrac{q_1\\,(s/t)_1-(q_2-q_1)\\,(s/t)_{12}}{2G\\,A_{m1}}=\\dfrac{q_2\\,(s/t)_2+(q_2-q_1)\\,(s/t)_{12}}{2G\\,A_{m2}}'); }; } };

// ------------------------------------------------------------------ 2.7 flessione e taglio
const mensola={ name:'Mensola: taglio e momento', ref:'fig. 2.40–2.43', mag:'(molto)', cam:{dir:[.22,.16,1],t:[0,-.3,0],w:3.4,h:2.55}, cams:{0:{dir:[.22,.16,1],t:[0,.95,0],w:3.3,h:1.3},1:{dir:[.22,.16,1],t:[0,.55,0],w:3.4,h:1.75}}, floor:-3,
  steps:['Forza e reazioni|Mensola con P = 40 kN all’estremo libero e ℓ = 1,5 m. L’incastro risponde con una forza uguale a P e con una coppia P·ℓ, che impedisce alla trave di ruotare.',
    'Il taglio|Si taglia in un punto qualunque e si guarda a destra: c’è sempre e soltanto P. Il diagramma del taglio è un rettangolo.',
    'Il momento|Il braccio di P cresce man mano che ci si avvicina all’incastro. Il diagramma è un triangolo, disegnato dalla parte delle fibre tese, con il massimo alla radice.',
    'Se il carico è distribuito|La portanza non è concentrata in punta. Con la stessa risultante distribuita il taglio diventa un triangolo, il momento un arco di parabola e il massimo si dimezza.'],
  slider:{lab:'x/\\ell',min:0,max:1,val:.4,step:.02,d:2},
  make(k){ const L=4,h=.5, d=new Def(bx(L,h,.45,48,4,1),M.str({map:gridTex(20,3)})); d.mesh.position.y=1; k.add(d.mesh); const w=k.add(wall(-2.2,1.6,1.4)); w.position.y=1;
    const P=k.arrow(C.force,.05), ra=k.arrow(C.force,.04), ma=k.arc(C.force,.55,3.8,.026,true), dist=[...Array(9)].map(()=>k.arrow(C.force,.022));
    ma.o.position.set(-2.45,1,.5); ma.o.rotation.z=1.2;
    const dT=strip(k,-2,2,40,C.tau,.5), dM=strip(k,-2,2,40,C.ten,.5), b1=k.add(line([V(-2,-.9,0),V(2,-.9,0)],C.aid)), b2=k.add(line([V(-2,-2.7,0),V(2,-2.7,0)],C.aid));
    const cut=k.add(new THREE.Mesh(new THREE.PlaneGeometry(.9,1.1).rotateY(PI/2),M.glass(C.cyan,.35))), vl=k.add(line([V(),V()],C.cyan,.7,.06));
    const lP=k.lab('P',V(2,2.1,0),{c:'s',dx:16}), lR=k.lab('R_A',V(-2.6,.2,0),{c:'s',dy:14}), lMA=k.lab('M_A',V(-2.45,1.55,.5),{c:'s',dy:-14}), lT=k.lab('',V(),{c:'v',dx:76,dy:-22}), lM=k.lab('',V(),{c:'v',dx:86,dy:-24}), nT=k.lab('T',V(-2,-.6,0),{c:'s',dx:-16}), nM=k.lab('M_f',V(-2,-2.2,0),{c:'s',dx:-20});
    return ()=>{ const u=ez(k.ph(3)), a=ez(k.ph(0)), xs=-2+4*k.p, s=k.p*1.5, dl=.55*a;
      d.warp((p,o,c)=>{ const t=(p.x+2)/4, v=-dl*lerp((3*t*t-t*t*t)/2,(t*t*(6-4*t+t*t))/3,u), vp=-dl/4*lerp((6*t-3*t*t)/2,(12*t-12*t*t+4*t*t*t)/3,u); o.set(p.x-p.y*vp,p.y+v,p.z); sig(c,a*p.y/(h/2)*lerp(1-t,(1-t)*(1-t),u)*.95); });
      P.set(V(2,2.2-dl,0),V(2,1.3-dl,0),a*(1-u)); dist.forEach((r,i)=>{ const x=-1.75+i*.47, t=(x+2)/4; r.set(V(x,1.85-dl*t*t,0),V(x,1.3-dl*t*t,0),u); }); ra.set(V(-2.6,.2,0),V(-2.6,.95,0),a); ma.a(a); lP.a=a*(1-u); lP.pos.set(2,2.2-dl,0);
      dT.set(-.9,x=>.6*lerp(1,(2-x)/4,u),ez(k.ph(1))); dM.set(-2.7,x=>1.2*lerp((2-x)/4,.5*Math.pow((2-x)/4,2),u),ez(k.ph(2)));
      cut.position.set(xs,1-dl*.3*k.p,0); setLine(vl,[V(xs,.6,0),V(xs,k.s<1?.3:k.s<2?-.9:-2.7,0)]); b1.visible=k.s>=1; b2.visible=k.s>=2;
      const Tx=lerp(40,40*(1.5-s)/1.5,u), Mx=lerp(40*(1.5-s),40/1.5*(1.5-s)**2/2,u);
      lT.pos.set(xs,-.5,0); lT.a=k.ph(1); lT.set(u<.5?`T=${fmt(Tx,0)}\\ \\mathrm{kN}`:`T=${fmt(Tx,1)}\\ \\mathrm{kN}`);
      lM.pos.set(xs,-2.2,0); lM.a=k.ph(2); lM.set(u<.5?`M_f=-${fmt(Mx,1)}\\ \\mathrm{kN\\,m}`:`M_f=-${fmt(Mx,1)}\\ \\mathrm{kN\\,m}`); nT.a=k.ph(1); nM.a=k.ph(2);
      k.F([tx`R_A=P,\qquad M_A=P\,\ell`,tx`T(x)=+P`,tx`M_f(x)=-P\,(\ell-x)`,tx`T(x)=p\,(\ell-x),\qquad M_f(x)=-\dfrac{p\,(\ell-x)^2}{2}`][k.s],{sub:['','',tx`|M_f|_{max}=P\,\ell=60\ \mathrm{kN\,m}`,tx`|M_f|_{max}=\dfrac{p\,\ell^2}{2}=30\ \mathrm{kN\,m}`][k.s]}); }; } };

const strati={ name:'Trave a strati', ref:'fig. 2.44', mag:'(a pari scala)', cam:{dir:[.4,.55,1],t:[0,-.2,0],w:2.8,h:2}, floor:-2,
  steps:['Strati liberi|Cinque tavole sovrapposte, senza colla né bulloni: ognuna si inflette per conto suo. Agli estremi scorrono l’una sull’altra e i bordi formano una scaletta.',
    'Strati uniti|I bulloni impediscono lo scorrimento e le tavole lavorano come un pezzo solo. Stesso materiale, stesso carico: la freccia si riduce di 25 volte.',
    'Che cosa fanno i bulloni|Lo scorrimento è impedito da forze parallele all’asse. In una trave intera le fornisce il materiale: sono le τ longitudinali. In un longherone rivettato le portano i rivetti fra anima e correnti.'],
  make(k){ const L=4,n=5,t=.16, mk=z=>[...Array(n)].map((_,i)=>{ const d=new Def(bx(L,t,.6,40,1,1,0,(i-2)*t,0),M.str({map:gridTex(20,1)})); d.mesh.position.z=z; k.add(d.mesh); return {d,y:(i-2)*t}; });
    const A=mk(-1.1), B=mk(1.1); k.add(wall(-2.2,1.8,3)); const bolts=[-1.2,-.2,.8,1.7].map(x=>({x,m:sh(k.add(new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,n*t+.12,14),M.dark())))}));
    const pa=k.arrow(C.force,.045), pb=k.arrow(C.force,.045), ta=[...Array(8)].map(()=>k.arrow(C.tau,.022));
    const la=k.lab('~liberi: scorrono',V(2.1,.3,-1.1),{c:'n',dx:70}), lb=k.lab('~vincolati: un corpo unico',V(2.1,.3,1.1),{c:'n',dx:90});
    const v=(x,dl)=>{ const s=(x+2)/4; return [-dl*(3*s*s-s*s*s)/2,-dl/4*(6*s-3*s*s)/2]; };
    return ()=>{ const a=ez(k.ph(0)), b=ez(k.ph(1)), q=ez(k.ph(2)), dA=1.0*a, dB=.04*b;
      for(const e of A) e.d.warp((p,o,c)=>{ const [y,yp]=v(p.x,dA); o.set(p.x-(p.y-e.y)*yp,p.y+y,p.z); sig(c,a*(p.y-e.y)/(t/2)*(1-(p.x+2)/4)*.9); });
      for(const e of B) e.d.warp((p,o,c)=>{ const [y,yp]=v(p.x,dB); o.set(p.x-p.y*yp,p.y+y,p.z); sig(c,b*p.y/(n*t/2)*(1-(p.x+2)/4)*.9); });
      bolts.forEach(e=>{ e.m.position.set(e.x,v(e.x,dB)[0],1.1); e.m.visible=k.s>=1; });
      pa.set(V(2,1.25-dA,-1.1),V(2,.45-dA,-1.1),a); pb.set(V(2,1.25,1.1),V(2,.45,1.1),b);
      ta.forEach((r,i)=>{ const x=-1.4+(i>>1)*.95, up=i&1; r.set(V(x+(up?.3:-.3),up?.05:-.05,1.42),V(x+(up?-.3:.3),up?.05:-.05,1.42),q); });
      la.pos.set(2.1,.3-dA,-1.1); la.a=a; lb.a=b; k.F([tx`I_{liberi}=n\,\dfrac{b\,t^3}{12}`,tx`I_{uniti}=\dfrac{b\,(n\,t)^3}{12}=n^2\,I_{liberi}`,tx`\tau\,b\,a=\Delta F`][k.s],{sub:[tx`n=5\text{ strati, ognuno con il proprio asse neutro}`,tx`n=5\ \Rightarrow\ \text{25 volte più rigida}`,tx`\text{forza di scorrimento su un tratto lungo }a`][k.s]}); }; } };

const jour={ name:'Formula di Jourawski', ref:'fig. 2.45–2.48 · eq. (2.41)–(2.44) · esercizio 2.6', cam:{dir:[.5,.3,1],t:[.1,.1,-1.25],w:1.95,h:1.3}, cams:{2:{dir:[1,.28,.75],t:[.1,0,-1.1],w:1.6,h:1.3},3:{dir:[1,.28,.6],t:[.2,0,1.5],w:1.6,h:1.3}},
  steps:['Il blocchetto che scivola|Fra due sezioni vicine il momento cresce di T·a. Sul blocchetto sopra la quota y₁ le compressioni ai due lati non sono uguali: la differenza ΔF lo spingerebbe via.',
    'Chi lo trattiene|Le τ sulla faccia inferiore del blocchetto, larga b. Per la reciprocità le stesse τ agiscono sulla sezione. L’equilibrio dà la formula di Jourawski.',
    'Nel rettangolo|Sulle fibre estreme non c’è nulla da trattenere: τ = 0. Sull’asse neutro il blocchetto è il più grande possibile: τ massima, una volta e mezza la media. Muovi y₁.',
    'Nel doppio T|Dove la larghezza passa da b a ta la τ sale di colpo. L’anima porta il 92,6 % del taglio, le solette quasi nulla: si può calcolare come se lavorasse da sola.'],
  slider:{lab:'y_1/h',min:-.45,max:.45,val:.2,step:.01,d:2},
  make(k){ const a=.8,b=1,h=2, zR=-1.25, zI=1.35;
    const slab=k.add(new THREE.Mesh(bx(a,h,b,1,1,1,0,0,zR),M.glass(C.alu,.4))); const gho=k.add(ghost(bx(a,h,b,1,1,1,0,0,zR),.8));
    const blk=sh(k.add(new THREE.Mesh(bx(a,1,b).translate(0,.5,0),M.alu({color:0xd8dee4})))); const dI=new Def(iGeo(a,1,2,.15,.08,2)); dI.mesh.position.z=zI; k.add(dI.mesh);
    const F1=[0,1,2].map(()=>k.arrow(C.com,.03)), F2=[0,1,2].map(()=>k.arrow(C.com,.03)), tl=[0,1,2,3,4,5].map(()=>k.arrow(C.tau,.026));
    const pr=[...Array(9)].map(()=>k.arrow(C.tau,.022)), pi=[...Array(11)].map(()=>k.arrow(C.tau,.022)), cr=k.add(line([V(),V()],C.tau,1)), ci=k.add(line([V(),V()],C.tau,1)), na=k.add(line([V(.5,0,zR-.8),V(.5,0,zR+.8)],C.aid,.8,.06));
    const lf=k.lab('F',V(),{c:'s',dx:-16}), lg=k.lab('F+\\Delta F',V(),{c:'s',dx:36}), lt=k.lab('\\Delta F',V(),{dy:44,dx:-20}), lv=k.lab('',V(a/2,0,zR),{c:'v',dx:90,dy:20}), lb=k.lab('b',V(0,1,zR),{c:'s',dy:-18,line:false});
    const i1=k.lab('\\tau_{max}=28{,}9\\ \\mathrm{MPa}',V(a/2,0,zI),{c:'v',dx:110}), i2=k.lab('\\tau_{min}=23{,}9',V(a/2,.85,zI),{c:'n',dx:96,dy:10}), i3=k.lab('1{,}9\\ \\text{nella soletta}',V(a/2,.93,zI+.3),{c:'n',dx:70,dy:-26});
    // τ nel doppio T dell’esercizio 2.6, in MPa
    const tI=y=>{ const T=40000,I=29000333,Y=Math.abs(y)*100; return Y>85?T/(I*100)*100/2*(1e4-Y*Y):T/(I*8)*(100*(4e4-28900)/8+4*(7225-Y*Y)); };
    return ()=>{ const y1=k.p*h, s0=ez(k.ph(0)), s1=ez(k.ph(1)), s2=ez(k.ph(2)), s3=ez(k.ph(3)), hb=h/2-y1; const R3=k.s<3; slab.visible=gho.visible=blk.visible=na.visible=cr.visible=R3; dI.mesh.visible=!R3; lb.a=R3?1:0; blk.scale.y=hb; blk.position.set(0,y1,zR); blk.material.transparent=true; blk.material.opacity=k.s<2?1:.25;
      [0,1,2].forEach(i=>{ const y=y1+hb*(i+.5)/3, f=.25+.5*Math.max(0,y)/1; F1[i].set(V(-a/2-f,y,zR),V(-a/2,y,zR),s0*(k.s<2?1:0)); F2[i].set(V(a/2+f*1.7,y,zR),V(a/2,y,zR),s0*(k.s<2?1:0)); });
      tl.forEach((r,i)=>{ const z=zR-.3+(i%3)*.3, x=i<3?-.05:.3; r.set(V(x-.25,y1-.03,z),V(x+.1,y1-.03,z),s1*(k.s<2?1:0)); });
      lf.pos.set(-a/2-.6,y1+hb/2,zR); lg.pos.set(a/2+1,y1+hb/2,zR); lf.a=lg.a=s0*(k.s<2?1:0); lt.pos.set(0,y1,zR+b/2); lt.a=s1*(k.s<2?1:0);
      const pp=[]; pr.forEach((r,i)=>{ const y=-h/2+h*(i+.5)/9, t=1-4*y*y/(h*h); r.set(V(a/2+.02,y+.14*t,zR),V(a/2+.02,y-.14*t,zR),R3?s2:0); }); for(let i=0;i<=30;i++){ const y=-1+2*i/30; pp.push(V(a/2+.02,y,zR+.55+.4*(1-y*y)*s2)); } setLine(cr,pp); cr.material.opacity=s2;
      const tt=1.5*(1-4*k.p*k.p); lv.pos.set(a/2,y1,zR+.5); lv.a=R3?Math.max(s1,s2):0; lv.set(`\\tau(y_1)=${fmt(tt,2)}\\,\\dfrac{T}{A}`);
      dI.warp((p,o,c)=>{ tauC(c,s3*tI(p.y)/32); }); const qq=[]; pi.forEach((r,i)=>{ const y=-.8+1.6*i/10, t=tI(y)/29; r.set(V(a/2+.02,y+.07*t,zI),V(a/2+.02,y-.07*t,zI),s3); });
      for(let i=0;i<=60;i++){ const y=-1+2*i/60; qq.push(V(a/2+.02,y,zI+.6+.5*tI(y)/29*s3)); } setLine(ci,qq); ci.material.opacity=s3; i1.a=i2.a=i3.a=s3;
      k.F([tx`\Delta F=\dfrac{T\,a\,S_1}{I}`,tx`\tau(y_1)=\dfrac{T\,S_1}{I\,b}`,tx`\tau_{max}=1{,}5\,\dfrac{T}{A}`,tx`\tau_{anima}\approx\dfrac{T}{h_1\,t_a}`][k.s],{sub:[tx`\Delta\sigma=\dfrac{T\,a}{I}\,y,\qquad \Delta F=\int_{A_1}\Delta\sigma\,dA`,tx`\tau\,b\,a=\Delta F\qquad q=\tau\,b=\dfrac{T\,S_1}{I}`,tx`\tau(y_1)=\dfrac32\,\dfrac{T}{b\,h}\Big(1-\dfrac{4y_1^2}{h^2}\Big)`,tx`=\dfrac{40\,000}{170\cdot8}=29{,}4\ \mathrm{MPa}\quad(\text{esatto: }28{,}9)`][k.s]}); }; } };

// ------------------------------------------------------------------ 2.8 carico di punta
const PCR=6861;
const eulero={ name:'Carico critico di Eulero', ref:'fig. 2.52–2.54, 2.57 · eq. (2.47)', mag:'(molto)', cam:{dir:[.3,.1,1],t:[.5,.2,0],w:2.4,h:2.6}, floor:-2.3,
  steps:['Sotto il carico critico|Spostata di lato, l’asta torna diritta: la sua rigidezza vince. È un equilibrio stabile, come una pallina sul fondo di una ciotola.',
    'Il carico critico|Per P = Pcr la spinta di P e il richiamo elastico si pareggiano: l’asta resta dove la si lascia, piegata a semionda di sinusoide. L’equilibrio è indifferente.',
    'Oltre|Basta un soffio e l’asta collassa. Eppure la verifica a compressione, con 14 576 N ammissibili, la direbbe sicura: qui il limite è la forma, non il materiale.'],
  slider:{lab:'P',min:0,max:9000,val:3400,step:50,unit:'N'},
  make(k){ const L=4, d=new Def(new THREE.CylinderGeometry(.06,.06,L,20,60).translate(0,0,0),M.str({metalness:.8})); k.add(d.mesh);
    const pm=M.dark(); sh(k.add(new THREE.Mesh(bx(1,.25,.9,1,1,1,0,-2.2,0),pm))); const top=sh(k.add(new THREE.Mesh(bx(.9,.2,.8),pm)));
    for(const y of[-2,2]) k.add(new THREE.Mesh(new THREE.SphereGeometry(.1,20,12).translate(0,y,0),M.steel()));
    const P=k.arrow(C.force,.05), bowl=k.add(line([V(),V()],C.cyan,1)), ball=dotG(k,C.tau,.09), push=k.arrow(C.aid,.03);
    const lp=k.lab('',V(0,2.2,0),{c:'v',dx:-90,dy:-10}), ls=k.lab('',V(1.9,-.8,0),{c:'n',dy:40,line:false}), lc=k.lab('P_{cr}=\\dfrac{\\pi^2\\cdot72\\,500\\cdot9589}{1000^2}=6861\\ \\mathrm{N}',V(0,-1,0),{dx:-130,dy:30});
    let y=0, vy=0, last=0, ls0=-1, kick=0;
    return ()=>{ if(k.s!==ls0){ ls0=k.s; k.setP([3400,6861,8200][k.s]); y=0; kick=k.T+.6; } const dt=clamp(k.T-last,0,.05); last=k.T; const r=k.p/PCR;
      if(k.T>kick){ y=r>1?.04:.5; kick=k.T+(r<.98?3.2:1e9); }
      if(r<.98) y*=Math.exp(-dt*3.2*(1-r)); else if(r>1.02) y=Math.min(1.5,y+dt*y*3*(r-1)*4+dt*.002);
      const sh2=.25*Math.min(1,y)*y; d.warp((p,o,c)=>{ const t=(p.y+2)/4, w=Math.sin(PI*t); o.set(p.x+y*w,p.y-sh2*t,p.z); sig(c,-r*.3-y*w*(p.x/.06)*.8); });
      top.position.set(0,2.2-sh2,0); P.set(V(0,2.35-sh2+.3+.9*Math.min(1.3,r),0),V(0,2.32-sh2,0)); push.set(V(-.9,0,0),V(y-.1,0,0),k.T-kick+3.2<.5&&r<.98?1:0);
      const c=(1-r)*1.4, pts=[]; for(let i=-20;i<=20;i++){ const x=i/20*.75; pts.push(V(1.9+x,-.9+c*x*x,0)); } setLine(bowl,pts); const xb=clamp(y*(r>1?1:.75),-.75,.75); ball.position.set(1.9+xb,-.9+c*xb*xb+.09,0);
      lp.set(`\\dfrac{P}{P_{cr}}=${fmt(r,2)}`); lp.el.className='lb '+(r>1.02?'r':r>.98?'v':'ok'); lp.pos.set(0,2.3-sh2,0); ls.set(r<.98?'~equilibrio stabile':r>1.02?'~equilibrio instabile':'~equilibrio indifferente');
      k.F(['EI\\,y\'\'+P\\,y=0\\ \\Rightarrow\\ y=C_1\\sin\\alpha x,\\quad \\alpha^2=\\dfrac{P}{EI}','\\alpha\\,\\ell=\\pi\\ \\Rightarrow\\ P_{cr}=\\dfrac{\\pi^2E\\,I_{min}}{\\ell_e^{\\,2}},\\qquad \\ell_e=\\beta\\,\\ell'][Math.min(k.s,1)]); }; } };

const vincoli={ name:'Vincoli e lunghezza libera', ref:'fig. 2.55 · eq. (2.47)', mag:'(molto)', cam:{dir:[.25,.12,1],t:[0,.1,0],w:3.6,h:2.3}, floor:-2,
  steps:['Quattro aste uguali|Cambiano solo i vincoli. La lunghezza libera d’inflessione ℓe = β·ℓ è la lunghezza della semionda: la linea gialla accanto a ogni asta.',
    'Cede la mensola|Il carico cresce uguale per tutte. La mensola, con β = 2, ha una semionda lunga il doppio e un carico critico quattro volte più piccolo dell’asta incernierata.',
    'Poi le altre|Cedono l’asta con due cerniere, quella con incastro e cerniera e, ultima, la doppiamente incastrata, che porta quattro volte la prima. Impedire le rotazioni agli estremi conviene.'],
  make(k){ const L=3.4, a=4.4934, S=[
      {b:1,n:'cerniera–cerniera',f:t=>Math.sin(PI*t),e:[0,1]},{b:2,n:'incastro–libero',f:t=>1-Math.cos(PI*t/2),e:[0,1]},
      {b:.7,n:'incastro–cerniera',f:t=>(1-Math.cos(a*t)+(Math.sin(a*t)-a*t)/a)/1.4,e:[.3,1]},{b:.5,n:'incastro–incastro',f:t=>(1-Math.cos(2*PI*t))/2,e:[.25,.75]}];
    const pm=M.dark(); sh(k.add(new THREE.Mesh(bx(8.2,.2,1,1,1,1,0,-1.8,0),pm)));
    S.forEach((s,i)=>{ s.x=-3+i*2; s.d=new Def(new THREE.CylinderGeometry(.05,.05,L,16,60).translate(s.x,0,0),M.str({metalness:.8})); k.add(s.d.mesh); s.P=k.arrow(C.force,.04); s.le=k.add(line([V(),V()],C.tau,1));
      s.cap=sh(k.add(new THREE.Mesh(i===1?new THREE.SphereGeometry(.001):i===3?bx(.6,.25,.6):new THREE.SphereGeometry(.1,16,10),i===3?pm:M.steel())));
      if(i!==0) sh(k.add(new THREE.Mesh(bx(.6,.25,.6,1,1,1,s.x,-1.6,0),pm))); else k.add(new THREE.Mesh(new THREE.SphereGeometry(.1,16,10).translate(s.x,-1.7,0),M.steel()));
      s.l=k.lab(`\\beta=${String(s.b).replace('.','{,}')}\\quad \\ell_e=${String(s.b).replace('.','{,}')}\\,\\ell`,V(s.x,-1.8,0),{c:'n',dy:30,line:false}); s.c=k.lab('',V(s.x,1.9,0),{c:'v',dy:-48}); });
    const lP=k.lab('',V(-3.9,.2,0),{c:'v',dx:-40,line:false});
    return ()=>{ const Pn=k.s===0?.08*k.u:k.s===1?.08+.5*ez(k.u):.58+3.9*ez(k.u);
      for(const s of S){ const pc=1/(s.b*s.b), am=.5*ez((Pn-pc)/(.3*pc)), dy=.3*am*am;
        s.d.warp((p,o,c)=>{ const t=(p.y+L/2)/L; o.set(p.x+am*s.f(t)*(s.b===2?1.4:1),p.y-dy*t,p.z); sig(c,-Math.min(1,Pn/pc)*.45-am); });
        const tx=s.x+am*s.f(1)*(s.b===2?1.4:1), ty=L/2-dy; s.cap.position.set(tx,ty+(s.b===.5?.12:0),0); s.P.set(V(tx,ty+.35+.25*Math.min(4,Pn),0),V(tx,ty+.2,0));
        setLine(s.le,[V(s.x-.35,-L/2+L*s.e[0],0),V(s.x-.35,-L/2+L*s.e[1],0)]); s.c.a=am>.05?1:0; s.c.set(`P_{cr}=${s.b===1?'':s.b===2?'\\tfrac14\\,':s.b===.7?'2\\,':'4\\,'}\\dfrac{\\pi^2EI}{\\ell^2}`); }
      lP.set(`P=${fmt(Pn,2)}\\ \\dfrac{\\pi^2EI}{\\ell^2}`); k.F('P_{cr}=\\dfrac{\\pi^2E\\,I_{min}}{\\ell_e^{\\,2}},\\qquad \\ell_e=\\beta\\,\\ell'); }; } };

const snell={ name:'Snellezza: Eulero o Johnson', ref:'fig. 2.56, 2.58 · eq. (2.48)–(2.51) · esercizio 2.7', cam:{dir:[.3,.1,1],t:[0,.1,0],w:1.4,h:2.6}, floor:-2.3,
  steps:['Un solo numero|La snellezza λ = ℓe/r riunisce lunghezza, vincoli e forma della sezione. Puntone del castello motore: tubo in acciaio 4130, D = 30 mm, t = 1,5 mm, r = 10,09 mm.',
    'Aste snelle|A destra di λ₀ = 96,4 vale l’iperbole di Eulero. La tensione critica dipende da E e non dalla resistenza: un acciaio migliore non aiuta.',
    'Aste tozze|A sinistra Eulero darebbe tensioni superiori a quelle che il materiale regge. Si usa la parabola di Johnson: parte da Re e si raccorda a Eulero in Re/2.',
    'La verifica|Il carico di esercizio, 12 kN, deve restare sotto Pcr diviso per kp = 1,5. Allunga il puntone e guarda il margine sparire.'],
  slider:{lab:'\\ell',min:300,max:2000,val:1200,step:20,unit:'mm'},
  make(k){ const d=new Def(new THREE.CylinderGeometry(.07,.07,1,20,50),M.str({metalness:.8})); k.add(d.mesh); const pm=M.dark(); sh(k.add(new THREE.Mesh(bx(1,.2,.9,1,1,1,0,-2.2,0),pm))); const top=sh(k.add(new THREE.Mesh(bx(.8,.18,.7),pm)));
    const P=k.arrow(C.force,.05), ll=k.lab('',V(.1,0,0),{c:'v',dx:90}), lk=k.lab('',V(0,0,0),{c:'ok',dx:-100,dy:-30});
    const E=205000,Re=435,A=134.3,r=10.09,l0=PI*Math.sqrt(2*E/Re), sc=x=>x<=l0?Re*(1-Re*x*x/(4*PI*PI*E)):PI*PI*E/(x*x);
    const G=k.plot({x:[0,200],y:[0,480],xl:'snellezza λ',yl:'σcr [MPa]'});
    return ()=>{ const l=k.p, lam=l/r, s=sc(lam), Pc=s*A, kp=Pc/12000, H=l/2000*4, bow=kp<1?.4*ez((1-kp)*3)*(1+.1*Math.sin(k.T*3)):0;
      d.warp((p,o,c)=>{ const t=p.y+.5; o.set(p.x+bow*Math.sin(PI*t),-2.1+H*t,p.z); sig(c,-89.4/s*.9); }); top.position.set(0,-2.1+H+.09,0); P.set(V(0,-2.1+H+.95,0),V(0,-2.1+H+.2,0));
      ll.pos.set(.07,-2.1+H/2,0); ll.set(`\\lambda=${fmt(lam,1)}\\qquad \\sigma_{cr}=${fmt(s,1)}\\ \\mathrm{MPa}`); lk.pos.set(0,-2.1+H,0); lk.a=k.ph(3);
      lk.set(`P_{cr}=${fmt(Pc/1000,1)}\\ \\mathrm{kN}\\quad k_p=${fmt(kp,2)}`); lk.el.className='lb '+(kp<1.5?'r':'ok');
      G.clear().axes([50,100,150,200],[100,200,300,400]).f(x=>PI*PI*E/(x*x),l0,200,C.cyan,k.s>=1?2.5:1.2).f(x=>PI*PI*E/(x*x),55,l0,C.cyan,1,[3,3]).f(x=>Re*(1-Re*x*x/(4*PI*PI*E)),0,l0,C.tau,k.s>=2?2.5:1.2)
        .hl(Re,C.aid,'Rp0,2 = 435').vl(l0,C.aid,'λ₀ = 96,4').t(150,PI*PI*E/22500,'Eulero',C.cyan,'left',4,-8).t(30,Re*.93,'Johnson',C.tau,'left',0,18).hl(89.4,C.com,'σ = P/A = 89,4').dot(lam,s,kp<1.5?C.ten:C.ok);
      k.F([tx`\lambda=\dfrac{\ell_e}{r},\qquad r=\sqrt{\dfrac{I_{min}}{A}}`,tx`\sigma_{cr}=\dfrac{P_{cr}}{A}=\dfrac{\pi^2E}{\lambda^2}`,tx`\sigma_{cr}=R_e\Big(1-\dfrac{R_e\,\lambda^2}{4\pi^2E}\Big)`,tx`P\le\dfrac{P_{cr}}{k_p}`][k.s],{sub:['','',tx`\text{per }\lambda\le\lambda_0=\pi\sqrt{2E/R_e}`,tx`\text{cioè }\sigma=\dfrac{P}{A}\le\dfrac{\sigma_{cr}}{k_p}`][k.s],gauge:k.s===3?{v:12,max:Pc/1500,d:1,lab:'P',u:'kN'}:null}); }; } };

// ------------------------------------------------------------------ 2.9 geometria delle masse (1 unità = 10 mm)
const plate=(k,w,h,x,y,c=C.alu,op=1)=>sh(k.add(new THREE.Mesh(bx(w,h,.2,1,1,1,x,y,0),op<1?M.glass(c,op):M.alu({color:c,metalness:.25,roughness:.6}))));
const baric={ name:'Momento statico e baricentro', ref:'fig. 2.61, 2.65 · eq. (2.56)–(2.57) · esercizio 2.8', cam:{dir:[.25,.12,1],t:[0,2,0],w:3.6,h:2.6}, floor:-.6,
  steps:['Il momento statico|Ogni areola dA conta per la sua distanza y dall’asse. La somma dà lo stesso risultato di tutta l’area concentrata in un punto: il baricentro.',
    'Una sezione composta|Corrente a T: flangia 40 × 5 mm e anima 5 × 35 mm. Di ciascun rettangolo si conoscono l’area e il baricentro.',
    'Il baricentro dell’insieme|Si sommano i momenti statici e si divide per l’area totale. G cade fra G₁ e G₂, più vicino alla parte più grande.',
    'L’asse baricentrico|Rispetto a un asse che passa per G il contributo sopra e quello sotto si annullano. È il motivo per cui, nella flessione, l’asse neutro passa per il baricentro.'],
  make(k){ const fl=plate(k,4,.5,0,3.75), an=plate(k,.5,3.5,0,1.75), ax=k.add(line([V(-3,0,.12),V(3,0,.12)],C.cyan,1)), ag=k.add(line([V(-3,2.8167,.12),V(3,2.8167,.12)],C.g,1,.1));
    const dA=k.add(new THREE.Mesh(bx(.3,.3,.24),M.flat(C.tau))), dl=k.add(line([V(),V()],C.tau,.9,.08)), g1=dotG(k,C.aid,.08), g2=dotG(k,C.aid,.08), G=dotG(k,C.g,.1); g1.position.set(0,3.75,.13); g2.position.set(0,1.75,.13);
    const up=k.add(new THREE.Mesh(merge([bx(4.02,.5,.22,1,1,1,0,3.75,0),bx(.52,.683,.22,1,1,1,0,3.158,0)]),M.flat(C.ten,.35))), dn=k.add(new THREE.Mesh(bx(.52,2.8167,.22,1,1,1,0,1.408,0),M.flat(C.com,.35)));
    const lx=k.lab('x',V(3,0,.12),{c:'s',dx:12}), ly=k.lab('y',V(),{c:'s',dx:14}), l1=k.lab('G_1\\ (A_1,\\,y_1)',V(0,3.75,.13),{c:'n',dx:-90}), l2=k.lab('G_2\\ (A_2,\\,y_2)',V(0,1.75,.13),{c:'n',dx:-90}), lG=k.lab('',V(0,2.8167,.13),{c:'v',dx:150,dy:-6});
    return ()=>{ const a=ez(k.ph(0)), b=ez(k.ph(1)), c=ez(k.ph(2)), e=ez(k.ph(3)), t=k.T*.5%1, px=-1.6+3.2*t, py=3.75;
      dA.position.set(k.s===0?px:1.4,py,.02); dA.visible=k.s===0; setLine(dl,[V(dA.position.x,py,.14),V(dA.position.x,0,.14)]); dl.visible=k.s===0; ly.pos.set(dA.position.x,2,.14); ly.a=k.s===0?1:0;
      g1.visible=g2.visible=b>.05; l1.a=l2.a=b; G.visible=c>.05; G.position.set(0,lerp(3.75,2.8167,c),.14); ag.visible=c>.5; lG.a=c; lG.pos.copy(G.position);
      lG.set(tx`y_G=28{,}17\ \mathrm{mm}`); up.visible=dn.visible=k.s===3; up.material.opacity=dn.material.opacity=.4*e;
      k.F([tx`S_x=\int_A y\,dA=A\,y_G`,tx`S_x=A_1\,y_1+A_2\,y_2`,tx`y_G=\dfrac{S_x}{A}=\dfrac{\sum A_i\,y_i}{\sum A_i}`,tx`S_{x_G}=0`][k.s],{sub:['',tx`=200\cdot37{,}5+175\cdot17{,}5=10\,562{,}5\ \mathrm{mm^3}`,tx`=\dfrac{10\,562{,}5}{375}=28{,}17\ \mathrm{mm}`,tx`+1983\ \mathrm{mm^3}\text{ sopra},\ -1983\text{ sotto}`][k.s]}); }; } };

const inerzia={ name:'Momento d’inerzia', ref:'fig. 2.62–2.63 · eq. (2.58)–(2.59)', cam:{dir:[.3,.2,1],t:[.9,0,0],w:5.4,h:3.5}, floor:-3.6,
  steps:['La distanza al quadrato|Nel momento d’inerzia del second’ordine ogni areola conta per il quadrato della distanza dall’asse. Chi è lontano pesa moltissimo.',
    'Sei strisce uguali|Rettangolo 40 × 60 mm diviso in strisce da 400 mm². Hanno la stessa area ma contributi molto diversi, perché cresce y².',
    'Lavorano le estreme|Le due strisce esterne sono un terzo dell’area e danno il 71 % della somma: 700 000 mm⁴. Il valore esatto, b·h³/12, è 720 000.',
    'Spostare il materiale|Togliendo materiale dal centro e portandolo ai bordi l’area resta la stessa e il momento d’inerzia quasi raddoppia: nasce il doppio T.'],
  make(k){ const ys=[-2.5,-1.5,-.5,.5,1.5,2.5], S=ys.map(y=>({y,p:plate(k,1,1,0,0,C.alu),b:k.add(new THREE.Mesh(bx(1,1,1).translate(.5,0,0),M.flat(Math.abs(y)>2?C.ten:Math.abs(y)>1?C.tau:C.cyan,.85))),l:k.lab('',V(),{c:'n',dx:60})}));
    const ax=k.add(line([V(-4,0,.12),V(4,0,.12)],C.g,1,.1)), lx=k.lab('x_G',V(4,0,.12),{c:'s',dx:16}), dA=k.add(new THREE.Mesh(bx(.36,.36,.26),M.flat(C.area))), yl=k.add(line([V(),V()],C.len,1,.1)), qb=k.add(new THREE.Mesh(bx(1,.36,.2).translate(.5,0,0),M.flat(C.area,.85))), ly=k.lab('y',V(),{c:'s',dx:14}), lq=k.lab('y^2\\,dA',V(),{c:'n',dx:54});
    return ()=>{ const g=ez(k.ph(1)), m=ez(k.ph(3)); let I=0;
      for(const s of S){ const ay=Math.abs(s.y), w=ay>2?4+5.6*m:4-2.8*m, c=100*w*(100*s.y*s.y+100/12*0), hh=c/250000*1.8*g*(1-m); I+=100*w*(100*s.y*s.y);
        s.p.scale.set(w,.96,1); s.p.position.set(0,s.y,0); s.b.scale.set(Math.max(.001,hh),.7,.2); s.b.position.set(w/2+.2,s.y,0); s.b.visible=hh>.01;
        s.l.pos.set(w/2+.2+hh,s.y,0); s.l.a=k.s>=1&&k.s<3?g:0; s.l.set(fmt(c,0)); }
      const z0=k.s===0, yy=2.8*Math.sin(k.T*.9), qw=yy*yy/7.84*2.4; dA.visible=yl.visible=qb.visible=z0; dA.position.set(1.2,yy,.02); setLine(yl,[V(1.2,0,.17),V(1.2,yy,.17)]); qb.scale.x=Math.max(.001,qw); qb.position.set(2.2,yy,0); ly.a=z0?1:0; ly.pos.set(1.2,yy/2,.17); lq.a=z0?1:0; lq.pos.set(2.2+qw,yy,0);
      k.F(k.s<3?tx`I_x=\int_A y^2\,dA`:tx`I_x=\sum A_i\,y_i^2`,{sub:[tx`I_y=\int_A x^2\,dA,\qquad I_p=\int_A r^2\,dA=I_x+I_y\quad[\mathrm{mm^4}]`,tx`\text{contributi }A_i\,y_i^2\text{ in }\mathrm{mm^4}`,tx`\sum A_i\,y_i^2=700\,000\qquad \dfrac{b\,h^3}{12}=720\,000\ \mathrm{mm^4}`,`=${fmt(I,0)}\\ \\mathrm{mm^4}\\quad(\\times${fmt(I/700000,2)}\\text{ a pari area})`][k.s]}); }; } };

const steiner={ name:'Teorema di Steiner', ref:'fig. 2.64 · eq. (2.61)–(2.62)', cam:{dir:[.3,.15,1],t:[0,0,0],w:3.2,h:3.9}, floor:-4.6,
  steps:['Rispetto al baricentro|Rettangolo 40 × 60 mm: IxG = b·h³/12 = 720 000 mm⁴.',
    'Un asse parallelo|A distanza d ogni areola dista y + d. Sviluppando il quadrato, il termine misto contiene il momento statico rispetto a G, che è nullo. Resta A·d².',
    'Il minimo è in G|Qualunque spostamento aggiunge qualcosa: fra tutti gli assi paralleli il baricentrico dà il valore minimo. Alla base, d = 30 mm, si trova b·h³/3.',
    'A che cosa serve|Dal momento d’inerzia si ricavano le grandezze usate nelle verifiche: il raggio d’inerzia per il carico di punta e i moduli di resistenza a flessione e a torsione.'],
  slider:{lab:'d',min:-40,max:40,val:30,step:1,unit:'mm'},
  make(k){ const lam=new Def(bx(4,6,.2,12,30,1),M.str({metalness:0,roughness:.9,emissive:0x2a2f33})); k.add(lam.mesh); const ag=k.add(line([V(-3.2,0,.12),V(3.2,0,.12)],C.g,1,.1)), ax=k.add(line([V(),V()],C.cyan,1)), dd=k.add(line([V(),V()],C.tau,1)), G=dotG(k,C.g,.09); G.position.z=.13;
    const lg=k.lab('x_G',V(3.2,0,.12),{c:'s',dx:16}), lx=k.lab("x'",V(),{c:'s',dx:16}), ld=k.lab('d',V(),{c:'s',dx:-14}), ca=new THREE.Color(C.area);
    const P=k.plot({x:[-40,40],y:[0,5],xl:'d [mm]',yl:'I [10⁶ mm⁴]'});
    return ()=>{ const d=k.p*ez(k.ph(1)*1.5), y=-d/10, I=720000+2400*d*d; setLine(ax,[V(-3.2,y,.12),V(3.2,y,.12)]); setLine(dd,[V(-2.6,0,.12),V(-2.6,y,.12)]);
      lx.pos.set(3.2,y,.12); ld.pos.set(-2.6,y/2,.12); lam.warp((p,o,c)=>{ const q=(p.y*10+d)/70; c.set(0xc9d2da).lerp(ca,Math.min(1,q*q*1.3)); }); ax.visible=dd.visible=k.s>0; lx.a=ld.a=k.s>0?1:0;
      P.clear().axes([-40,-20,0,20,40],[1,2,3,4],v=>txt(v,0),v=>txt(v,0)).f(x=>(720000+2400*x*x)/1e6,-40,40,C.cyan,2.5).hl(.72,C.g,'IxG = 0,72').dot(d,I/1e6,C.tau).t(0,.72,'minimo in G',C.g,'center',0,-10);
      k.F([tx`I_{x_G}=\dfrac{b\,h^3}{12}`,tx`I_{x'}=I_{x_G}+A\,d^2`,tx`I_{x'}=I_{x_G}+A\,d^2`,tx`r=\sqrt{\dfrac{I}{A}},\quad W_f=\dfrac{I}{y_{max}},\quad W_t=\dfrac{I_p}{R}`][k.s],{sub:[tx`=\int_{-h/2}^{h/2}b\,y^2\,dy=\dfrac{40\cdot60^3}{12}=720\,000\ \mathrm{mm^4}`,tx`\int_A(y+d)^2dA=I_{x_G}+2d\int_A y\,dA+A\,d^2,\quad \int_A y\,dA=0`,`=720\\,000+2400\\cdot${fmt(Math.abs(d),0)}^2=${fmt(I,0)}\\ \\mathrm{mm^4}`,''][k.s]}); }; } };

// ------------------------------------------------------------------ 2.10 fatica
const ciclo={ name:'Ciclo di sollecitazione', ref:'fig. 2.69 · esercizio 2.9', mag:'(molto)', floor:-5.5, cam:{dir:[.3,-.33,1],t:[1.95,.2,0],w:3.6,h:1.55},
  steps:['Il carico oscilla|In volo livellato la soletta inferiore del longherone lavora a 70 MPa. Le raffiche fanno variare il fattore di carico n fra 0,4 e 1,6 e la tensione lo segue.',
    'Descrivere un ciclo|Bastano la tensione massima e la minima. Da queste si ricavano la media σm, l’ampiezza σa e il rapporto R. A fatica conta soprattutto l’ampiezza.',
    'Terra, aria, terra|A terra l’ala pende sotto il proprio peso e la soletta è compressa a −15 MPa. In volo passa a 112. È un solo ciclo per volo, ma con un’ampiezza del 51 % più grande.'],
  make(k){ const L=5, d=wingDef(L,1.7,.8,.15); k.add(d.mesh); { const giu=new THREE.DirectionalLight(0xf4f8ff,3); giu.position.set(1.5,-6,7); k.add(giu); } k.add(fuselage(.85,3.2,-.7,-.1));
    const lv=k.lab('',V(.7,-.14,.4),{c:'v',dy:58}), G=k.plot({x:[0,4],y:[-40,140],xl:'tempo',yl:'σ [MPa]'}), hist=[];
    const nOf=T=>{ if(k.s<2) return 1+.6*Math.sin(T*2.4); const t=(T%8)/8; return t<.12?-15/70:t<.25?lerp(-15/70,1,ez((t-.12)/.13)):t<.8?1+.6*Math.sin((t-.25)/.55*PI*6)*(.5+.5*Math.sin((t-.25)/.55*PI)):lerp(1,-15/70,ez((t-.8)/.12)); };
    let ls=-1;
    return ()=>{ if(ls!==k.s){ ls=k.s; hist.length=0; } const n=nOf(k.T), s=70*n; hist.push([k.T,s]); while(hist.length&&hist[0][0]<k.T-4) hist.shift();
      d.warp((p,o,c)=>{ const t=p.x/L, cx=lerp(1.7,.8,t); o.set(p.x,p.y+.3*n*t*t*1.6,p.z); sig(c,-(p.y/cx-.02)/.075*n*(1-t)*(1-t)*.8); });
      lv.set(`n=${fmt(n,2)}\\qquad \\sigma=70\\,n=${fmt(s,0)}\\ \\mathrm{MPa}`);
      G.clear().axes([],[-15,28,70,112]).hl(0,C.aid,'',[1,0]).path(hist.map(h=>[h[0]-k.T+4,h[1]]),C.cyan,2.2).dot(4,s,C.tau);
      if(k.s===1) G.hl(112,C.ten,'σmax').hl(28,C.com,'σmin').hl(70,C.tau,'σm').path([[.5,70],[.5,112]],C.tau,2).t(.5,91,'σa',C.tau,'left',6,4);
      if(k.s===2) G.hl(112,C.ten,'σmax = 112').hl(-15,C.com,'σmin = −15').hl(48.5,C.tau,'σm = 48,5');
      k.F([tx`\sigma=\sigma_{n=1}\cdot n`,tx`\sigma_m=\dfrac{\sigma_{max}+\sigma_{min}}{2},\qquad \sigma_a=\dfrac{\sigma_{max}-\sigma_{min}}{2}`,tx`\sigma_a=\dfrac{112+15}{2}=63{,}5\ \mathrm{MPa}`][k.s],{sub:[tx`\sigma_{max}=70\cdot1{,}6=112\qquad \sigma_{min}=70\cdot0{,}4=28\ \mathrm{MPa}`,tx`\sigma_m=70,\quad \sigma_a=42\ \mathrm{MPa},\quad R=\dfrac{\sigma_{min}}{\sigma_{max}}=0{,}25`,tx`\sigma_m=\dfrac{112-15}{2}=48{,}5\ \mathrm{MPa},\quad R=-0{,}13`][k.s]}); }; } };

const wohler={ name:'Curva di Wöhler', ref:'fig. 2.70', mag:'(molto)', cam:{dir:[.4,.25,1],t:[.2,-.1,0],w:2.7,h:1.5},
  steps:['La flessione rotante|Il carico è fermo e il provino gira: ogni fibra passa dalla trazione alla compressione a ogni giro. È quello che accadeva agli assali dei vagoni.',
    'La curva S–N|Si ripete la prova con ampiezze diverse e si segna il numero di cicli a rottura, in scala logaritmica. Meno tensione, molti più cicli.',
    'Acciaio e alluminio|L’acciaio ha un limite di fatica σL, sotto il quale la vita è illimitata. Le leghe di alluminio no: la curva continua a scendere, e prima o poi si rompono. Muovi σa.'],
  slider:{lab:'\\sigma_a',min:100,max:320,val:200,step:5,unit:'MPa'},
  make(k){ const prof=[]; for(let i=0;i<=60;i++){ const y=-2+4*i/60, a=Math.abs(y+.3); prof.push(new THREE.Vector2(a<.5?.14+.16*ez(a/.5):.3,y)); }
    const l1=prof.filter(p=>p.y<-.3), l2=prof.filter(p=>p.y>-.3), ne=e=>new THREE.Vector2(.14,-.3+e), d=new Def(merge([new THREE.LatheGeometry([...l1,ne(0),new THREE.Vector2(0,-.3)],36),new THREE.LatheGeometry([new THREE.Vector2(0,-.3+1e-3),ne(1e-3),...l2],36)]).rotateZ(-PI/2),M.str({map:gridTex(6,10),metalness:.7})); k.add(d.mesh);
    const pm=M.dark(); for(const x of[-1.85,-1.2]) sh(k.add(new THREE.Mesh(bx(.35,1.5,.9,1,1,1,x,-.5,0),pm))); const wt=sh(k.add(new THREE.Mesh(bx(.5,.6,.5),M.steel()))), rod=k.add(line([V(),V()],C.aid,1));
    const lN=k.lab('',V(-.3,.3,0),{c:'v',dy:-60}), nA=x=>Math.pow(10,3+Math.log10(330/x)/.108), nS=x=>x<=230?Infinity:Math.pow(10,3+(420-x)/190*3);
    const G=k.plot({x:[1e3,1e8],y:[0,450],lx:true,xl:'N (cicli a rottura)',yl:'σa [MPa]'}); let t0=0, ls=-1, lp=-1;
    return ()=>{ if(ls!==k.s||lp!==k.p){ ls=k.s; lp=k.p; t0=k.T; } const sa=k.p, Nr=nA(sa), el=k.T-t0, N=Math.pow(10,Math.min(Math.log10(Nr),el*1.6)), br=N>=Nr*.999, bt=br?clamp((el-Math.log10(Nr)/1.6)/1,0,1.6):0, rot=br?0:k.T*9, dr=.3*sa/320+(br?1.2*Math.min(1,bt)**2:0);
      if(bt>=1.6) t0=k.T; d.warp((p,o,c)=>{ const cs=Math.cos(rot), sn=Math.sin(rot), y=p.y*cs-p.z*sn, z=p.y*sn+p.z*cs, t=clamp((p.x+1.2)/3.2), right=p.x>-.2995;
        o.set(p.x+(br?(right?.2*bt:0)+.03*nz((p.y+p.z)*9)*Math.exp(-Math.abs(p.x+.3)/.03):0),y-(br&&!right?0:dr*t*t*(br?1:1)),z); sig(c,br?0:y/.3*sa/320*Math.exp(-Math.pow((p.x+.3)/.9,2))*1.2); });
      wt.position.set(2,-dr-.75,0); setLine(rod,[V(2,-dr,0),V(2,-dr-.5,0)]);
      lN.set(br?`\\text{rottura a }N=${fmt(Nr,0)}\\ \\text{cicli}`:`N=${fmt(N,0)}`); lN.el.className='lb '+(br?'r':'v');
      G.clear().axes([1e3,1e4,1e5,1e6,1e7,1e8],[100,200,300,400],v=>'10'+'³⁴⁵⁶⁷⁸'[Math.log10(v)-3]).f(x=>330*Math.pow(10,-(Math.log10(x)-3)*.108),1e3,1e8,C.cyan,2.2).f(x=>x<1e6?420-190*(Math.log10(x)-3)/3:230,1e3,1e8,C.tau,2.2)
        .t(3e7,230,'acciaio: σL',C.tau,'right',0,-8).t(3e7,110,'lega di alluminio',C.cyan,'right',0,-10).hl(sa,C.aid).dot(Nr,sa,C.cyan); if(isFinite(nS(sa))) G.dot(nS(sa),sa,C.tau); else G.t(1e7,sa,'acciaio: vita illimitata',C.tau,'left',0,14);
      k.F([tx`\sigma_m=0,\qquad R=\dfrac{\sigma_{min}}{\sigma_{max}}=-1`,tx`\sigma_a=f(N)`,tx`\sigma_a\le\sigma_L\ \Rightarrow\ N\to\infty`][k.s],{sub:[tx`\text{ciclo alterno simmetrico}`,tx`N\text{ in scala logaritmica}`,tx`\text{solo acciai e titanio; per l’alluminio si fissa }N\text{, ad esempio }10^8`][k.s]}); }; } };

const cricca={ name:'Intaglio, cricca, rottura', ref:'fig. 2.67, 2.71 · eq. (2.64)', mag:'(molto)', cam:{dir:[.15,.8,1],t:[0,0,0],w:3.1,h:1.5}, cams:{1:{dir:[.25,.9,1],t:[0,0,.35],w:1.35,h:.8},2:{dir:[.2,.9,1],t:[0,0,0],w:2.3,h:1.4},3:{dir:[-1,.5,.55],t:[.7,0,.05],w:1.9,h:.95}}, floor:-1,
  steps:['L’intaglio|Una lamiera forata è tirata. Le linee di forza girano attorno al foro e si addensano ai suoi lati: lì la tensione è circa tre volte quella nominale.',
    'L’innesco|Con carichi ripetuti, dove la tensione è più alta piani di atomi scorrono avanti e indietro finché nasce una microcricca. Il carico è molto inferiore a quello di rottura.',
    'La propagazione|A ogni ciclo la cricca avanza di una frazione di micrometro. La superficie resta liscia, segnata dalle linee di arresto: sono la firma della fatica.',
    'La rottura finale|Quando la sezione rimasta non regge più, cede di schianto. La frattura ha due zone: liscia dove è avanzata la cricca, ruvida dove il pezzo si è strappato.'],
  make(k){ const a=.28,W=2.4,H=1.3,t=.2, D=[1,-1].map(q=>({q,d:new Def(halfHole(q,a,W,H,t,72,48),M.str({metalness:.6,roughness:.42}))})); D.forEach(e=>k.add(e.d.mesh)); const top=t/2;
    // linee di forza (qualitative): girano attorno al foro e si addensano ai suoi lati
    const lf=[-1.1,-.85,-.6,-.38,-.2,-.07,.07,.2,.38,.6,.85,1.1].map(q=>{ const P=[], b=Math.abs(q); for(let i=0;i<=90;i++){ const x=-W+2*W*i/90; let lo=Math.max(b,Math.sqrt(Math.max(0,a*a-x*x))), hi=b+a; for(let n=0;n<26;n++){ const y=(lo+hi)/2; y*(1-a*a/(x*x+y*y))<b?lo=y:hi=y; } P.push(V(x,top+.006,Math.sign(q)*lo)); } return k.add(line(P,C.ten,1)); });
    const A=[-.8,0,.8].flatMap(z=>[k.arrow(C.force,.035),k.arrow(C.force,.035)]), lk=k.lab('\\sigma_{picco}=180\\ \\mathrm{MPa}',V(0,top,-a),{c:'r',dy:-60,dx:40}), ln=k.lab('\\sigma_{nom}=60\\ \\mathrm{MPa}',V(1.75,top,-.95),{c:'n',dy:-30}), lc=k.lab('',V(0,top,a),{c:'v',dy:60,dx:60}), z1=k.lab('~liscia: propagazione',V(),{c:'v',dy:-74,dx:-20}), z2=k.lab('~ruvida: schianto',V(),{c:'r',dy:58,dx:70});
    return ()=>{ const s=k.s,u=k.u, pul=.6+.4*Math.sin(k.T*6), ld=ez(k.ph(0))*(s===0?1:pul), cf=.58, cl=s<1?0:s===1?.05*u:s===2?.05+(cf-.05)*u*u:cf, br=s===3?ez(sub(u,.12,.4)):0, tip=a+cl;
      for(const {q,d} of D) d.warp((p,o,c)=>{ const x=p.x, y=-p.z, r=Math.hypot(x,y), th=Math.atan2(y,x), g=a*a/(r*r), c2=Math.cos(2*th), s2=Math.sin(2*th), rr=.5*(1-g)+.5*(1-4*g+3*g*g)*c2, tt=.5*(1+g)-.5*(1+3*g*g)*c2, rt=-.5*(1+2*g-3*g*g)*s2, ct=Math.cos(th), sn=Math.sin(th), ay=Math.abs(y); let sx=rr*ct*ct+tt*sn*sn-2*rt*sn*ct;
        if(cl>0){ const rho=Math.hypot(x,ay-tip); sx+=1.6*Math.sqrt(cl/(rho+.03))*Math.exp(-rho/.35); if(ay<tip&&Math.abs(x)<.25) sx*=Math.abs(x)/.25; }
        const op=cl>0&&ay<tip?(.004+.05*Math.sqrt(tip-ay))*ld*Math.exp(-Math.abs(x)/.3):0; sig(c,br>.02?0:sx/3*ld); o.set(x*(1+.012*ld)+q*(op+br*(q>0?.55:2.3)),p.y,p.z);
        if(br>.02&&Math.abs(x)<1e-3){ if(ay<a+cf){ c.set(0xd9dfe3).multiplyScalar(.74+.26*Math.cos((ay-a)*42)); } else { c.set(0x5f666c).multiplyScalar(.75+.5*Math.abs(nz(y*5))); o.x+=q*.035*nz(y*6+p.y*9); } } });
      A.forEach((r,i)=>{ const z=[-.8,0,.8][i>>1], g=i&1?1:-1, x=g*(W*(1+.012*ld)+br*(g>0?.55:2.3)); r.set(V(x,0,z),V(x+g*(.35+.35*ld*(1-br)),0,z),g<0?1-br:1); }); lf.forEach(l=>{ l.visible=s===0; l.material.opacity=.75*ez(u*2); });
      lk.a=s===0?ez(k.ph(0)):0; ln.a=s===0?1:0; lc.a=s===1||s===2?1:0; lc.pos.set(0,top,tip); lc.set(['','~microcricca','\\approx0{,}36\\ \\mu\\mathrm{m}\\ \\text{per ciclo}',''][s]); z1.a=z2.a=br>.9?1:0; z1.pos.set(.57,0,a+.3); z2.pos.set(.57,0,a+cf+.25);
      k.F([tx`K_t=\dfrac{\sigma_{picco}}{\sigma_{nom}}\approx3`,tx`\sigma_{picco}=K_t\,\sigma_{nom}`,tx`\dfrac{da}{dN}>0`,tx`\sigma=\dfrac{N}{A_{residua}}\to R_m`][s],{sub:[tx`\text{piccolo foro circolare: }3\cdot60=180\ \mathrm{MPa}`,tx`\text{la cricca nasce dove la tensione locale è più alta}`,tx`a:\ \text{lunghezza della cricca},\quad N:\ \text{numero di cicli}`,tx`\text{l’area che resta non basta più}`][s]});}; } };

export const B=[
  {id:'flessione',lvl:0,sec:'2.5',name:'Flessione',short:'Flessione',views:[fibre,doppioT]},
  {id:'torsione',lvl:0,sec:'2.6',name:'Torsione',short:'Torsione',views:[albero,fessura,bredt,celle]},
  {id:'flessionetaglio',lvl:0,sec:'2.7',name:'Flessione e taglio',short:'Flessione e taglio',views:[mensola,strati,jour]},
  {id:'punta',lvl:0,sec:'2.8',name:'Carico di punta',short:'Carico di punta',views:[eulero,vincoli,snell]},
  {id:'masse',lvl:0,sec:'2.9',name:'Geometria delle masse',short:'Geometria delle masse',views:[baric,inerzia,steiner]},
  {id:'fatica',lvl:0,sec:'2.10',name:'Fatica',short:'Fatica',views:[ciclo,wohler,cricca]},
];
