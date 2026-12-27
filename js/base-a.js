// base-a.js — livello base, § 2.1–2.4: tensioni, caratteristiche della sollecitazione,
// legge di Hooke, prova di trazione, trazione e compressione.
import { wingDef, fuselage } from './parts.js';
import { THREE, C, V, M, Def, clamp, ez, sub, lerp, fmt, txt, sig, tauC, bx, line, setLine, ghost, wall, gridTex, fade } from './core.js';
const tx=String.raw, PI=Math.PI, col=new THREE.Color();
const sh=m=>{ m.castShadow=m.receiveShadow=true; return m; };

// ------------------------------------------------------------------ 2.1.1 tensioni interne
const tensione={ name:'σ = N / A', ref:'fig. 2.1 · eq. (2.1)', cam:{dir:[.45,.32,1],t:[0,.1,0],w:3.9,h:1.5},
  steps:['Una barra tesa|Due forze N uguali e opposte, dirette lungo l’asse, tirano la barra. Da fuori si vedono solo le forze: come reagisce il materiale all’interno?',
    'Il taglio ideale|Per scoprirlo si immagina di tagliare la barra con un piano S normale all’asse. Senza più nulla a trattenerli, i due tronchi si allontanerebbero.',
    'Le tensioni interne|Se non accade è perché, attraverso S, ogni tronco trattiene l’altro. Questa azione è distribuita su tutta l’area A: divisa per l’area è la tensione normale σ, in N/mm² cioè in MPa.',
    'L’equilibrio di un tronco|Basta isolare un tronco: la risultante delle tensioni, σ·A, deve equilibrare la forza N. Da qui la formula. Muovi N e osserva come cresce la σ.'],
  slider:{lab:'N',min:4,max:24,val:13,step:1,unit:'kN'},
  make(k){ const r=.38,L=2.3,A=78.54, ma=M.alu(), mb=M.alu({transparent:true});
    const geo=()=>new THREE.CylinderGeometry(r,r,L,56,1).rotateZ(PI/2), a=sh(k.add(new THREE.Mesh(geo(),ma))), b=sh(k.add(new THREE.Mesh(geo(),mb)));
    const pl=k.add(new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7).rotateY(PI/2),M.glass(C.cyan,.22)));
    const nA=k.arrow(C.force,.05), nB=k.arrow(C.force,.05), res=k.arrow(C.ten,.05), pts=[[0,0]];
    for(const [n,q] of [[6,.45],[12,.84]]) for(let i=0;i<n;i++) pts.push([q*r*Math.cos(i/n*2*PI),q*r*Math.sin(i/n*2*PI)]);
    const sa=pts.map(()=>k.arrow(C.ten,.017)), sb=pts.map(()=>k.arrow(C.ten,.017));
    const l1=k.lab('N',V(),{c:'s',dy:-22}), l2=k.lab('N',V(),{c:'s',dy:-22}), lS=k.lab('S',V(0,1,0),{c:'s'}), lA=k.lab('A=\\dfrac{\\pi d^2}{4}=78{,}54\\ \\mathrm{mm^2}',V(),{dx:-40,dy:86}),
      ls=k.lab('\\sigma',V(),{c:'s',dy:-26}), lv=k.lab('',V(),{c:'v',dx:60,dy:-92}), lr=k.lab('\\sigma A',V(),{c:'s',dy:26});
    return ()=>{ const N=k.p, s=N*1000/A, f=s/330*ez(k.ph(0)), gap=1.2*ez(k.ph(1)), q=ez(k.ph(2)), iso=ez(k.ph(3)), al=(.4+N/24)*ez(k.ph(0)), xb=gap/2+iso*1.1;
      a.position.x=-L/2-gap/2; b.position.x=L/2+xb; mb.opacity=1-iso*.82; ma.color.copy(sig(col,f*.75)); mb.color.copy(ma.color);
      nA.set(V(-L-gap/2,0,0),V(-L-gap/2-al,0,0)); nB.set(V(L+xb,0,0),V(L+xb+al,0,0),1-iso*.8);
      pl.material.opacity=.24*ez(k.u*4); pl.visible=k.s===1;
      pts.forEach((p,i)=>{ const n=al*.5*q; sa[i].set(V(-gap/2,p[0],p[1]),V(-gap/2+n,p[0],p[1]),q*(1-iso*.75)); sb[i].set(V(xb,p[0],p[1]),V(xb-n,p[0],p[1]),q*(1-iso)); });
      res.set(V(-gap/2,0,0),V(-gap/2+al,0,0),iso);
      l1.pos.set(-L-gap/2-al,0,0); l2.pos.set(L+xb+al,0,0); l2.a=1-iso; lS.a=k.s===1?1:0; lA.pos.set(-gap/2,0,0); lA.a=k.ph(1)*(1-iso);
      ls.pos.set(-gap/2+al*.3,r*.84,0); ls.a=q*(1-iso); lr.pos.set(-gap/2+al,0,0); lr.a=iso; lv.pos.set(-gap/2,r,0); lv.a=q;
      lv.set(`\\sigma=\\dfrac{N}{A}=\\dfrac{${fmt(N*1000,0)}}{78{,}54}=${fmt(s,1)}\\ \\mathrm{MPa}`);
      k.F(k.s<2?'N\\ \\text{passa per il baricentro della sezione}':'\\sigma\\,A=N\\quad\\Longrightarrow\\quad\\sigma=\\dfrac{N}{A}\\qquad[\\mathrm{N/mm^2=MPa}]'); }; } };

const cubetto={ name:'Stato tensionale in un punto', ref:'fig. 2.2', cam:{dir:[1,.62,1.15],t:[.15,.15,.15],w:1.7,h:1.6}, floor:-1.3,
  steps:['Tre facce, tre tensioni normali|Attorno a un punto si ritaglia un cubetto piccolissimo. Su ogni faccia può agire una tensione σ perpendicolare alla faccia: tira se è positiva, comprime se è negativa.',
    'Sei tensioni tangenziali|Le τ giacciono invece nel piano della faccia. Hanno due pedici: il primo dice su quale faccia agiscono, il secondo in quale direzione.',
    'La reciprocità|Se τxy e τyx fossero diverse il cubetto si metterebbe a girare. L’equilibrio alla rotazione le vuole uguali: da nove componenti si scende a sei. Le τ compaiono sempre a coppie, su facce perpendicolari.'],
  make(k){ const h=.65, ax=[V(1,0,0),V(0,1,0),V(0,0,1)], nm='xyz';
    sh(k.add(new THREE.Mesh(bx(2*h,2*h,2*h),M.glass(C.alu,.55)))); k.add(ghost(bx(2*h,2*h,2*h),.9));
    const S=[],Tt=[];
    ax.forEach((e,i)=>{ const c=e.clone().multiplyScalar(h); S.push({a:k.arrow(C.ten,.035),c,e,l:k.lab(`\\sigma_${nm[i]}`,c.clone().addScaledVector(e,1.02),{c:'s'})});
      for(const j of[0,1,2]) if(j!==i){ const d=ax[j]; Tt.push({a:k.arrow(C.tau,.028),c:c.clone().addScaledVector(e,.012),d,i,j,l:k.lab(`\\tau_{${nm[i]}${nm[j]}}`,c.clone().addScaledVector(d,.34).addScaledVector(ax[3-i-j],.15).addScaledVector(e,.02),{c:'s'})}); } });
    return ()=>{ const q0=ez(k.ph(0)), q1=ez(k.ph(1)), q2=k.s===2?.5+.5*Math.sin(k.T*5):0;
      for(const s of S){ s.a.dir(s.c,s.e,.85*q0); s.l.a=q0; }
      for(const t of Tt){ const hi=(t.i+t.j===1)&&k.s===2; t.a.dir(t.c,t.d,.52*q1*(hi?1+.18*q2:1),k.s===2&&!hi?.35:1); t.l.a=q1*(k.s===2&&!hi?.3:1); }
      k.F(k.s<2?'\\sigma\\perp\\text{faccia},\\qquad \\tau\\parallel\\text{faccia}':['\\tau_{xy}=\\tau_{yx},\\quad \\tau_{yz}=\\tau_{zy},\\quad \\tau_{zx}=\\tau_{xz}','\\text{nelle travi: sulla sezione retta una sola }\\sigma\\text{ e una sola }\\tau']); }; } };

// ------------------------------------------------------------------ 2.1.2 caratteristiche della sollecitazione
const riduzione={ name:'Riduzione al baricentro', ref:'fig. 2.3', cam:{dir:[.75,.5,1],t:[-1.1,.25,0],w:2.9,h:1.7}, cams:{3:{dir:[-.3,.42,1],t:[-1.05,.15,0],w:2.9,h:1.25}},
  steps:['Due forze sul tronco|F₁ agisce lungo l’asse. F₂ è trasversale, dista a dalla sezione ed è spostata lateralmente di e. Quale effetto hanno sulla sezione?',
    'Trasportare una forza|Una forza si può spostare parallelamente a sé stessa solo aggiungendo la coppia che si perde: forza per braccio. Qui i bracci sono due, quindi le coppie sono F₂·a e F₂·e.',
    'Le quattro caratteristiche|Nel baricentro G restano due forze e due coppie: sforzo normale N, taglio T, momento flettente Mf, momento torcente Mt. Ogni sollecitazione di una trave è una combinazione di queste.',
    'Come in un’ala|La portanza di un tratto lontano arriva alla radice come taglio e come flessione. Se non passa per l’asse elastico arriva anche come torsione.'],
  make(k){ const L=3,h=.7,w=1, a=1.9, e=.36;
    const tr=[sh(k.add(new THREE.Mesh(bx(L,h,w,1,1,1,-L/2,0,0),M.alu({map:gridTex(12,3)})))),k.add(new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateY(PI/2).translate(.004,0,0),M.flat(C.cyan,.35)))];
    // ultimo passo: la stessa riduzione su un’ala
    const ala=wingDef(3.6,1.5,.75,.15), fus=k.add(fuselage(.72,2.5,.6,-.12)); ala.mesh.rotation.y=PI; k.add(ala.mesh); const lift=k.arrows(9,C.force,.024), Tw=k.arrow(C.force,.05), Mw=k.arc(C.force,.5,4,.028,true), Mz=k.arc(C.force,.62,4.4,.028,true); Mw.o.position.set(-.35,.1,.95); Mz.o.rotation.y=PI/2; Mz.o.position.set(-.5,.03,0);
    const wT=k.lab('T',V(-.3,1,.0),{c:'s',dx:16}), wM=k.lab('M_f',V(-.35,.66,.95),{c:'s',dx:-34}), wZ=k.lab('M_t',V(-.5,-.6,0),{c:'s',dy:20}), wL=k.lab('~portanza',V(-2.6,.9,0),{c:'n',dy:-20});
    const G=k.add(new THREE.Mesh(new THREE.SphereGeometry(.05),M.flat(C.g)));
    const f1=k.arrow(C.force,.045), f2=k.arrow(C.force,.045), tg=k.arrow(C.force,.045), mf=k.arc(C.force,.62,4.2), mt=k.arc(C.force,.5,4.4);
    mf.o.position.set(.02,0,w/2+.06); mt.o.rotation.y=PI/2; mt.o.position.set(.3,0,0);
    const da=k.add(line([V(-a,h/2+.02,e),V(0,h/2+.02,e)],C.tau,.9)), de=k.add(line([V(-a,h/2+.02,0),V(-a,h/2+.02,e)],C.tau,.9)), axl=k.add(line([V(-L-.4,0,0),V(.9,0,0)],C.aid,.5,.08));
    const lf1=k.lab('F_1',V(-L-.75,0,0),{c:'s',dy:-20}), lf2=k.lab('F_2',V(),{c:'s',dx:22}), la=k.lab('a',V(-a/2,h/2,e),{c:'s',dy:-16}), le=k.lab('e',V(-a,h/2,e/2),{c:'s',dx:-16}),
      lG=k.lab('G',V(0,0,0),{c:'s',dx:14,dy:14}), lN=k.lab('N=F_1',V(-L-.75,0,0),{c:'v',dy:30}), lT=k.lab('T=F_2',V(0,-.9,0),{c:'v',dx:50}),
      lM=k.lab('M_f=F_2\\,a',V(.02,.62,w/2),{c:'v',dx:66,dy:-30}), lMt=k.lab('M_t=F_2\\,e',V(.3,.5,0),{c:'v',dx:76,dy:-6});
    return ()=>{ const m=ez(k.ph(1)), r=ez(k.ph(2)), x=lerp(-a,0,m), z=lerp(e,0,m), top=h/2+1, wg=k.s===3, b=ez(k.u*1.8), q=ez(sub(k.u,.4,.75)); tr.forEach(o=>o.visible=!wg); G.visible=axl.visible=!wg; ala.mesh.visible=fus.visible=wg;
      if(wg) ala.warp((p,o,c)=>{ const t=p.x/3.6, tw=.12*b*t, cs=Math.cos(tw), sn=Math.sin(tw); o.set(p.x,p.y*cs-p.z*sn+.55*b*t*t,p.y*sn+p.z*cs); const cx=lerp(1.5,.75,t); sig(c,-(p.y/cx-.02)/.075*b*(1-t)*(1-t)*.8); });
      lift.forEach((l,i)=>{ const t=(i+.6)/9.4, x=-3.6*t, y0=.55*b*t*t+.16*(1-t*.5), H=.8*b*Math.sqrt(Math.max(0,1-t*t)); l.set(V(x,y0,.1),V(x,y0+H,.1),wg?1:0); }); Tw.set(V(-.3,.18,0),V(-.3,1.1,0),wg?q:0); Mw.a(wg?q:0); Mz.a(wg?q:0); wT.pos.set(-.3,1.15,0); wT.a=wM.a=wZ.a=wg?q:0; wL.a=wg?b:0;
      f1.set(V(-L,0,0),V(-L-.75,0,0)); f2.set(V(x,top,z),V(x,h/2+.02,z),wg?0:1); if(wg) f1.set(V(-L,0,0),V(-L-.75,0,0),0); tg.o.visible=false;
      mf.a(wg?0:m); mt.a(wg?0:m); mf.o.rotation.z=-.4; lf2.pos.set(x,top,z); lf2.a=1-r; lf1.a=1-r; la.a=le.a=wg?0:1-r*.3; da.visible=de.visible=!wg;
      const n=wg?0:r; lN.a=lT.a=lM.a=lMt.a=n; lT.pos.set(x,top,z); lG.a=wg?0:1;
      k.F(k.s<1?'\\text{forze esterne sul tronco di sinistra}':k.s<2?'\\text{trasporto di una forza}=\\text{forza}+\\text{coppia (forza}\\times\\text{braccio)}':wg?'\\text{portanza}\\ \\rightarrow\\ T,\\quad M_f,\\quad M_t\\ \\text{ alla radice}':'N=F_1,\\qquad T=F_2,\\qquad M_f=F_2\\,a,\\qquad M_t=F_2\\,e'); }; } };

const effetti={ name:'Effetti di N, T, Mf, Mt', ref:'fig. 2.4 · tab. 2.1', mag:'(molto)', cam:{dir:[.5,.34,1],t:[0,0,0],w:3.3,h:1.5},
  steps:['Sforzo normale N|Tira o comprime lungo l’asse. Le sezioni si allontanano restando parallele e ogni fibra si allunga allo stesso modo: la σ è uniforme.',
    'Taglio T|Fa scorrere le sezioni l’una sull’altra, come le carte di un mazzo spinto di lato. Nascono tensioni τ parallele alla forza.',
    'Momento flettente Mf|Incurva l’asse. Le sezioni ruotano e restano piane: un lato si allunga, l’altro si accorcia. La σ varia linearmente e cambia segno a metà altezza.',
    'Momento torcente Mt|Fa ruotare le sezioni attorno all’asse, ciascuna un po’ più della precedente. Le τ girano attorno al centro e crescono verso il bordo.'],
  make(k){ const L=4,h=.75, geo=bx(L,h,h,48,6,6), d=new Def(geo,M.str({map:gridTex(16,3)})); k.add(d.mesh); k.add(ghost(bx(L,h,h),.45));
    let am=[0,0,0,0];
    const D=(p,o,c)=>{ const [a0,a1,a2,a3]=am; let x=p.x,y=p.y,z=p.z; c&&c.copy(col.set(C.alu));
      if(a0>0){ x*=1+.16*a0; y*=1-.07*a0; z*=1-.07*a0; c&&sig(c,.85*a0); }
      if(a1>0){ const s=ez((p.x+.45)/.9); y-=a1*.55*s; c&&tauC(c,a1*4*s*(1-s)); }
      if(a2>0){ const R=1/(.42*a2), f=x/R; x=(R-y)*Math.sin(f); y=R-(R-y)*Math.cos(f); c&&sig(c,-a2*p.y/(h/2)*.95); }
      if(a3>0){ const t=a3*.5*p.x, cs=Math.cos(t), sn=Math.sin(t), y0=y; y=y0*cs-z*sn; z=y0*sn+z*cs; c&&tauC(c,a3*Math.hypot(p.y,p.z)/(h*.6)); }
      o.set(x,y,z); };
    const fa=[k.arrow(C.force,.05),k.arrow(C.force,.05)], ma=[k.arc(C.force,.55,3.6),k.arc(C.force,.55,3.6,.028,true)], ta=[k.arc(C.force,.62,4.4),k.arc(C.force,.62,4.4,.028,true)];
    ta.forEach(t=>t.o.rotation.y=PI/2);
    const P=[]; for(const y of[-.27,0,.27]) for(const z of[-.27,0,.27]) P.push({y,z,a:k.arrow(C.ten,.02)});
    const a=V(),b=V(),n=V(), lab=k.lab('',V(),{c:'v',dx:80,dy:-70});
    return ()=>{ const s=k.s; am=[0,1,2,3].map(i=>s===i?ez(sub(k.u,.12,.75)):0); d.warp(D);
      const end=x=>{ D(V(x,0,0),a); return a.clone(); }, eR=end(L/2), eL=end(-L/2);
      fa[0].set(eR,eR.clone().add(V(.8*am[0],0,0)),am[0]); fa[1].set(eL,eL.clone().add(V(-.8*am[0],0,0)),am[0]);
      if(s===1){ fa[0].set(V(.5,h/2+1-am[1]*.55,0),V(.5,h/2+.03-am[1]*.55,0),am[1]); fa[1].set(V(-.5,-h/2-1,0),V(-.5,-h/2-.03,0),am[1]); }
      ma[0].a(am[2]); ma[1].a(am[2]); ma[0].o.position.copy(eR); ma[1].o.position.copy(eL); ma[0].o.rotation.z=-1.8+.84*am[2]; ma[1].o.rotation.z=PI-1.8-.84*am[2];
      ta[0].a(am[3]); ta[1].a(am[3]); ta[0].o.position.set(L/2+.25,0,0); ta[1].o.position.set(-L/2-.25,0,0);
      for(const q of P){ D(V(L/2,q.y,q.z),a); D(V(L/2-.05,q.y,q.z),b); n.subVectors(a,b).normalize(); let v=0, dv=n, c2=C.ten;
        if(s===0) v=.5*am[0]; else if(s===1){ v=.4*am[1]; dv=V(0,-1,0); c2=C.tau; } else if(s===2){ v=-.62*am[2]*q.y/.27; c2=v>0?C.ten:C.com; }
        else { const r=Math.hypot(q.y,q.z); v=.5*am[3]*r/.38; dv=r?V(0,-q.z,q.y).applyAxisAngle(V(1,0,0),am[3]*1).normalize():n; c2=C.tau; }
        q.a.m.color.set(c2); q.a.m.emissive.set(c2); if(v>=0) q.a.dir(a,dv,v,1); else q.a.set(a.clone().addScaledVector(dv,-v),a.clone(),1); }
      lab.pos.copy(eR); lab.set(['\\sigma\\ \\text{uniforme}','\\tau\\ \\text{parallele a }T','\\sigma\\ \\text{lineare}','\\tau\\ \\text{crescenti verso il bordo}'][s]); lab.a=am[s];
      k.F(['N\\ \\rightarrow\\ \\text{allunga o accorcia l’asse}\\ \\rightarrow\\ \\sigma\\ \\text{uniforme}','T\\ \\rightarrow\\ \\text{fa scorrere le sezioni}\\ \\rightarrow\\ \\tau','M_f\\ \\rightarrow\\ \\text{incurva l’asse}\\ \\rightarrow\\ \\sigma\\ \\text{lineare}','M_t\\ \\rightarrow\\ \\text{fa ruotare le sezioni}\\ \\rightarrow\\ \\tau'][s]); }; } };

// ------------------------------------------------------------------ 2.1.3 deformazioni e legge di Hooke
const E24=73100, G24=27481;
const hooke={ name:'Allungamento e contrazione', ref:'fig. 2.5a · eq. (2.2)–(2.4)', mag:'×100', cam:{dir:[.3,.28,1],t:[.45,-.1,0],w:3.7,h:1.4},
  steps:['L’allungamento relativo|Un tirante in lega 2024, lungo 200 mm e di diametro 10 mm, si allunga di Δℓ. Diviso per la lunghezza iniziale dà la deformazione ε: un numero puro, che non dipende da quanto è lunga la barra.',
    'La legge di Hooke|In campo elastico σ ed ε sono proporzionali. Il fattore E, modulo di Young, misura quanto il materiale è rigido. Il prodotto E·A è la rigidezza assiale: più è grande, meno la barra si allunga.',
    'La contrazione trasversale|Allungandosi la barra si assottiglia. Il rapporto fra le due deformazioni è il coefficiente di Poisson ν: per i metalli circa 0,3, qui 0,33.'],
  slider:{lab:'\\sigma',min:0,max:220,val:146,step:2,unit:'MPa'},
  make(k){ const L=4,r=.3, g0=new THREE.CylinderGeometry(r,r,L,48,1).rotateZ(PI/2).translate(L/2,0,0), mat=M.alu({map:gridTex(20,10)});
    const bar=sh(k.add(new THREE.Mesh(g0,mat))); bar.position.x=-2; const gh=k.add(ghost(g0,.6)); gh.position.x=-2; k.add(wall(-2.2,1.6,1.4));
    const n=k.arrow(C.force,.05), dl=k.add(line([V(),V()],C.tau,1)), d0=k.add(line([V(-2,-.75,0),V(2,-.75,0)],C.aid,.8));
    const l0=k.lab('\\ell_0=200\\ \\mathrm{mm}',V(0,-.75,0),{c:'n',dy:16,line:false}), lD=k.lab('',V(),{c:'v',dy:44,dx:20}), lN=k.lab('N',V(),{c:'s',dy:-20}), lT=k.lab('',V(0,r,0),{c:'v',dy:-52});
    return ()=>{ const s=k.p*ez(k.ph(0)), e=s/E24, m=100, et=-.33*e; bar.scale.set(1+e*m,1+et*m,1+et*m); mat.color.copy(sig(col,s/330)); const xe=-2+L*(1+e*m);
      n.set(V(xe,0,0),V(xe+.3+s/220*.8,0,0)); setLine(dl,[V(2,-.6,0),V(xe,-.6,0)]); lN.pos.set(xe+.3+s/220*.8,0,0);
      lD.pos.set((2+xe)/2,-.6,0); lD.set(`\\varepsilon=\\dfrac{\\sigma}{E}=${fmt(e*1000,2)}\\cdot10^{-3}\\quad\\Delta\\ell=\\varepsilon\\,\\ell_0=${fmt(e*200,2)}\\ \\mathrm{mm}`);
      lT.a=ez(k.ph(2)); lT.set(`\\varepsilon_t=-\\nu\\,\\varepsilon\\quad\\Delta d=\\varepsilon_t\\,d=${fmt(et*10,4)}\\ \\mathrm{mm}`);
      k.F(k.s===0?'\\varepsilon=\\dfrac{\\ell-\\ell_0}{\\ell_0}=\\dfrac{\\Delta\\ell}{\\ell_0}':k.s===1?'\\sigma=E\\,\\varepsilon\\quad\\Longrightarrow\\quad\\Delta\\ell=\\dfrac{N\\,\\ell_0}{E\\,A}\\qquad E_{2024}=73\\,100\\ \\mathrm{MPa}':'\\nu=-\\dfrac{\\varepsilon_t}{\\varepsilon}\\approx0{,}3\\ \\text{per i metalli}'); }; } };

const scorr={ name:'Scorrimento γ', ref:'fig. 2.5b–c · eq. (2.5)', mag:'×100', cam:{dir:[.25,.2,1],t:[.1,0,0],w:1.9,h:1.5},
  steps:['L’angolo che cambia|Un pannello d’anima alto 200 mm è soggetto a sole τ. I lati non si allungano: è l’angolo retto a chiudersi di γ. Lo scorrimento γ si misura in radianti.',
    'La stessa legge, un altro modulo|Come σ = E·ε, così τ = G·γ. G è il modulo di elasticità tangenziale e non è indipendente: si ricava da E e da ν.',
    'Quanto vale G|A pari deformazione, 0,002, servono 146 MPa per allungare il materiale e 55 per farlo scorrere: G è circa 0,38 volte E. Per questo un’anima si deforma facilmente a taglio.'],
  slider:{lab:'\\tau',min:0,max:80,val:55,step:1,unit:'MPa'},
  make(k){ const h=2, geo=bx(h,h,.12,12,12,1), d=new Def(geo,M.str({map:gridTex(8,8)})); k.add(d.mesh); k.add(ghost(bx(h,h,.12),.6));
    const A=[0,1,2,3].map(()=>k.arrow(C.tau,.035)), ds=k.add(line([V(),V()],C.tau,1));
    const lg=k.lab('\\gamma',V(-1,-.4,.07),{c:'s',dx:12}), ls=k.lab('',V(),{c:'v',dy:52}), lh=k.lab('h',V(-1.25,0,0),{c:'s',line:false});
    const G=k.plot({x:[0,.003],y:[0,220],xl:'ε, γ',yl:'σ, τ [MPa]'});
    return ()=>{ const t=k.p*ez(k.ph(0)), g=t/G24, m=100, sx=g*m; d.warp((p,o,c)=>{ o.x=p.x+sx*(p.y+1); tauC(c,t/90); });
      const q=.25+t/80*.7, y1=1.16; A[0].set(V(-q/2+sx*2,y1,0),V(q/2+sx*2,y1,0)); A[1].set(V(q/2,-y1,0),V(-q/2,-y1,0));
      A[2].set(V(1.16+sx*(1-q/2),-q/2,0),V(1.16+sx*(1+q/2),q/2,0)); A[3].set(V(-1.16+sx*(1+q/2),q/2,0),V(-1.16+sx*(1-q/2),-q/2,0));
      setLine(ds,[V(-1,1.02,.08),V(-1+sx*2,1.02,.08)]); ls.pos.set(0,-1.16,.08); ls.set(`\\gamma=\\dfrac{\\tau}{G}=${fmt(g*1000,2)}\\cdot10^{-3}\\ \\mathrm{rad}\\quad\\Delta s=\\gamma\\,h=${fmt(g*200,2)}\\ \\mathrm{mm}`);
      k.F(k.s===0?'\\gamma\\approx\\tan\\gamma=\\dfrac{\\Delta s}{h}':'\\tau=G\\,\\gamma,\\qquad G=\\dfrac{E}{2\\,(1+\\nu)}=\\dfrac{73\\,100}{2{,}66}=27\\,481\\ \\mathrm{MPa}');
      G.clear().axes([.001,.002,.003],[50,100,150,200],v=>txt(v,3)).f(x=>E24*x,0,.003,C.ten,2).f(x=>G24*x,0,.003,C.tau,2).t(.0022,E24*.0022,'σ = E ε',C.ten,'right',-8).t(.0022,G24*.0022,'τ = G γ',C.tau,'left',6,14)
        .vl(.002,C.aid).dot(.002,146.2,C.ten).dot(g,t,C.tau).t(.002,146.2,'146',C.ten,'left').t(.002,55,'55',C.tau,'left',6,14); }; } };

// ------------------------------------------------------------------ 2.1.4–2.1.5 prova di trazione
const Re=355,Rm=510, sigma=e=>e<.04?Re*e/.04:e<.14?Re+6*Math.sin((e-.04)*220):e<.62?Rm-(Rm-Re)*Math.pow(1-(e-.14)/.48,2):Rm-.2*Rm*Math.pow((e-.62)/.28,2);
const alu=e=>469*(1-Math.exp(-e/.045))*(1-.1*Math.exp(-e*4))+ (e<.02?-20*(1-e/.02):0);     // lega leggera: nessuno snervamento netto
const prova={ name:'Diagramma σ–ε', ref:'fig. 2.6 · eq. (2.6)–(2.7)', cam:{dir:[.35,.12,1],t:[0,.6,0],w:1.9,h:2.65}, cams:{3:{dir:[.35,.12,1],t:[0,1,0],w:1.9,h:3.05},4:{dir:[.35,.12,1],t:[0,1,0],w:1.9,h:3.05},5:{dir:[.35,.12,1],t:[0,1,0],w:1.9,h:3.05}}, floor:-2,
  steps:['Fase elastica|Il provino si allunga in proporzione al carico: il diagramma è una retta di pendenza E. Se si scarica prima di σp, torna esattamente alla lunghezza iniziale.',
    'Snervamento|Raggiunta Re il provino si allunga molto mentre il carico quasi non cresce. Da qui in poi le deformazioni sono permanenti: scaricandolo resta più lungo.',
    'Incrudimento|Il materiale deformato si rinforza e per allungarlo ancora serve più carico. Il massimo del diagramma definisce la tensione di rottura Rm.',
    'Strizione e rottura|Dopo il massimo l’allungamento si concentra in una sola sezione, che si restringe a vista d’occhio. Lì la tensione vera sale, il carico scende e il provino si rompe.',
    'Leghe leggere: Rp0,2|Le leghe di alluminio non hanno uno snervamento netto. Si traccia allora una parallela al tratto elastico partendo da ε = 0,2 %: dove taglia la curva si legge Rp0,2.',
    'La tensione ammissibile|La struttura deve restare lontana dal limite del materiale: il limite si divide per un coefficiente k maggiore di 1. Il margine di sicurezza MS dice quanta riserva rimane.'],
  make(k){ const prof=[]; for(let i=0;i<=80;i++){ const y=-1.5+3*i/80, a=Math.abs(y), r=a>1.05?.3:a<.8?.16:.16+.14*ez((a-.8)/.25); prof.push(new THREE.Vector2(r,y)); }
    const d=new Def(new THREE.LatheGeometry(prof,40),M.str({metalness:.75,roughness:.3})); k.add(d.mesh); d.mesh.position.y=.2;
    const st=M.steel(), base=sh(k.add(new THREE.Mesh(bx(2.2,.35,1.2,1,1,1,0,-1.82,0),st))), top=sh(k.add(new THREE.Mesh(bx(2.2,.3,.9),st)));
    for(const x of[-.9,.9]) sh(k.add(new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,4.3,20).translate(x,.3,0),M.alu())));
    const gl=sh(k.add(new THREE.Mesh(bx(.8,.55,.7,1,1,1,0,-1.4,0),M.dark()))), gu=sh(k.add(new THREE.Mesh(bx(.8,.55,.7),M.dark())));
    const n=k.arrow(C.force,.05), lN=k.lab('N',V(),{c:'s',dx:18}), lS=k.lab('\\sigma=\\dfrac{N}{A_0}',V(.16,.2,0),{dx:74,dy:10}), lE=k.lab('\\varepsilon=\\dfrac{\\Delta\\ell}{\\ell_0}',V(.3,1.4,0),{dx:74,dy:-8});
    const G=k.plot({x:[0,1],y:[0,640],xl:'ε',yl:'σ [MPa]'});
    return ()=>{ const s=k.s,u=k.u, e=s===0?.04*u:s===1?.04+.1*u:s===2?.14+.48*u:s===3?.62+.28*Math.min(1,u/.85):.9, br=s>3?1:s===3?ez(sub(u,.85,1)):0;
      const st=e*.75, nk=e>.62?(e-.62)/.28:0, gp=br*.28;
      d.warp((p,o,c)=>{ const y=clamp(p.y,-.8,.8), f=1-.12*e/.9-.5*nk*Math.exp(-Math.pow(p.y/.16,2))-(br>0?Math.exp(-Math.pow(p.y/.035,2)):0);
        const g=Math.abs(p.y)<.82?Math.max(f,.02):1; o.set(p.x*g,p.y+st*(y/.8+1)/2*1+ (p.y>0?gp:0),p.z*g); sig(c,br?0:sigma(e)/Rm*.9*(Math.abs(p.y)<.9?1:.4)); });
      const up=st+gp; gu.position.set(0,1.6+up,0); top.position.set(0,2.05+up,0); n.set(V(0,2.2+up,0),V(0,2.2+up+.35+.6*sigma(e)/Rm*(1-br),0)); lN.pos.set(0,2.6+up,0);
      const pts=[]; for(let x=0;x<=e;x+=.004) pts.push([x,sigma(x)]); const tv=[]; for(let x=.14;x<=Math.min(e,.9);x+=.02) tv.push([x,sigma(x)*(1+.55*Math.pow((x-.14)/.76,1.6))]);
      G.clear().axes([],[Re,Rm]).hl(Re,C.aid,'Re').hl(Rm,C.aid,'Rm');
      if(s<4){ G.path(pts,C.cyan,2.5).path(tv,C.cyan,1,[4,3]).dot(e,sigma(e),br?C.ten:C.tau); if(e>.2) G.t(.5,620,'tensione vera',C.aid,'left',0,0); G.t(.005,60,'E',C.cyan,'left',10,0);
        G.t([.0,.045,.3,.66][s],40,['elastico','snervamento','incrudimento','strizione'][s],'#dce8f4','left',8,0); if(br) G.t(.9,sigma(.9),'× frattura',C.ten,'right',-8,4); }
      else if(s===4){ G.f(sigma,0,.9,C.aid,1.2).f(alu,0,.3*u+.02,C.cyan,2.5).path([[.012,0],[.012+.05*324/469,324*1.02]],C.tau,1.2,[3,3]).hl(324,C.tau,'Rp0,2 = 324 (2024-T4)').t(.012,0,'0,2 %',C.tau,'left',6,-6); }
      else { G.f(sigma,0,.9,C.cyan,2).fill([[0,0],[1,0],[1,Re/1.5],[0,Re/1.5]],C.ok,.18).hl(Re/1.5,C.ok,'σamm = Re / k = 237').dot(.04*200/Re,200,C.tau).t(.04*200/Re,200,'σ = 200 → MS = 0,18',C.tau,'left',10,4); }
      lS.a=lE.a=s<4?1:.3; k.F(s<3?'\\sigma=\\dfrac{N}{A_0},\\qquad \\sigma=E\\,\\varepsilon\\ \\text{ finché }\\ \\sigma\\le\\sigma_p':s===3?'R_m=\\dfrac{N_R}{A_0}':s===4?'R_{p0,2}:\\ \\text{retta parallela al tratto elastico, spostata di }\\varepsilon=0{,}002'
        :'\\sigma_{amm}=\\dfrac{R_e}{k},\\qquad MS=\\dfrac{\\sigma_{amm}}{\\sigma}-1\\ge0',{sub:s===5?'k>1;\\ \\text{ al posto di }R_e\\text{ anche }R_{p0,2}\\text{ o }R_m;\\quad \\tau_{amm}\\approx0{,}58\\,\\sigma_{amm}':''}); }; } };

// ------------------------------------------------------------------ 2.2–2.3 trazione e compressione
const tirante={ name:'Verifica, progetto, carico ammissibile', ref:'eq. (2.14)–(2.15) · esercizio 2.1', cam:{dir:[.4,.3,1],t:[0,.1,0],w:3.85,h:1.5},
  steps:['Verifica|Si conoscono carico e sezione e ci si chiede se il pezzo regge. Tirante in acciaio legato (Re = 460 MPa, k = 1,5): la tensione deve restare sotto 306,7 MPa. Cambia il diametro e guarda la barra.',
    'Progetto|Si conosce il carico, 18 kN, e si cerca la sezione. La formula si rovescia: l’area minima dà il diametro minimo, 8,65 mm. Si prende il tondo commerciale subito superiore, da 10 mm.',
    'Carico ammissibile|Si conosce la sezione e si cerca quanto può portare: lo sforzo massimo è σamm·A.',
    'Quanto si allunga|Resistere non basta, occorre anche non deformarsi troppo. Con ℓ₀ = 1,6 m ed E = 206 000 MPa si calcola Δℓ e lo si confronta con quanto è tollerabile.'],
  slider:{lab:'d',min:6,max:14,val:10,step:.5,unit:'mm',d:1},
  make(k){ const L=4.4, mat=M.steel({color:0xaab4be,roughness:.3}), rod=sh(k.add(new THREE.Mesh(new THREE.CylinderGeometry(1,1,L,40).rotateZ(PI/2),mat)));
    const ring=k.add(new THREE.Mesh(new THREE.TorusGeometry(8.65*.03,.012,8,48).rotateY(PI/2),M.flat(C.tau))); const fk=M.dark();
    for(const s of[-1,1]){ sh(k.add(new THREE.Mesh(bx(.5,.7,.5,1,1,1,s*(L/2+.2),0,0),fk))); }
    const n1=k.arrow(C.force,.05), n2=k.arrow(C.force,.05);
    const lv=k.lab('',V(0,.3,0),{c:'v',dy:-64}), lm=k.lab('',V(-1.2,-.3,0),{c:'ok',dy:70}), ld=k.lab('d_{min}=8{,}65',V(1.2,-.3,0),{c:'n',dy:34});
    return ()=>{ const d=k.p, A=PI*d*d/4, s=18000/A, ms=306.7/s-1, r=d*.03; rod.scale.set(1,r,r); ring.position.x=1.2; ring.visible=k.s===1; ld.a=k.s===1?1:0;
      mat.color.copy(sig(col,s/306.7*.8)); if(ms<0) mat.color.lerp(col.set(0xff2040),.4+.3*Math.sin(k.T*8));
      n1.set(V(L/2+.45,0,0),V(L/2+1.3,0,0)); n2.set(V(-L/2-.45,0,0),V(-L/2-1.3,0,0));
      lv.set(k.s<2?`A=\\dfrac{\\pi d^2}{4}=${fmt(A,1)}\\ \\mathrm{mm^2}\\quad\\sigma=\\dfrac{N}{A}=${fmt(s,1)}\\ \\mathrm{MPa}`:k.s===2?`N_{max}=\\sigma_{amm}A=${fmt(306.7*A/1000,1)}\\ \\mathrm{kN}`:`\\Delta\\ell=\\dfrac{N\\ell_0}{EA}=${fmt(18000*1600/(206000*A),2)}\\ \\mathrm{mm}`);
      lm.set(`MS=\\dfrac{\\sigma_{amm}}{\\sigma}-1=${fmt(ms,2)}`); lm.el.className='lb '+(ms<0?'r':'ok');
      k.F(['\\text{verifica:}\\quad\\sigma=\\dfrac{N}{A}\\le\\sigma_{amm}','\\text{progetto:}\\quad A\\ge\\dfrac{N}{\\sigma_{amm}}=\\dfrac{18\\,000}{306{,}7}=58{,}7\\ \\mathrm{mm^2}\\ \\Rightarrow\\ d_{min}=\\sqrt{\\dfrac{4A}{\\pi}}=8{,}65\\ \\mathrm{mm}',
        '\\text{carico ammissibile:}\\quad N_{max}=\\sigma_{amm}\\,A','\\varepsilon=\\dfrac{\\sigma}{E},\\qquad \\Delta\\ell=\\varepsilon\\,\\ell_0=\\dfrac{N\\,\\ell_0}{E\\,A}'][k.s],{gauge:k.s<3?{v:s,max:306.7,d:1,lab:'\\sigma'}:null}); }; } };

const compr={ name:'Compressione: tozza o snella', ref:'eq. (2.20)–(2.21)', cam:{dir:[.4,.18,1],t:[0,.15,0],w:2.3,h:2.2}, floor:-1.75,
  steps:['Bielletta tozza|Lunga cinque volte il diametro: si accorcia senza inflettersi. Vale la stessa formula della trazione, con verso opposto, e il limite è quello del materiale.',
    'Asta snella|Stesso tondo, lunghezza 33 volte il diametro. Molto prima di σamm l’asta scappa di lato e cede: non è il materiale a mancare, è la forma a diventare instabile.',
    'La regola pratica|Fino a ℓ/d = 10 basta la verifica a compressione. Oltre occorre quella a carico di punta, nella § 2.8.'],
  make(k){ const dS=new Def(new THREE.CylinderGeometry(.13,.13,.65,32,8).translate(-1.1,-1.42+.325,0)), dL=new Def(new THREE.CylinderGeometry(.065,.065,3.2,24,60).translate(1.1,-1.42+1.6,0)); k.add(dS.mesh,dL.mesh);
    const pm=M.dark(), pS=sh(k.add(new THREE.Mesh(bx(.9,.18,.9),pm))), pL=sh(k.add(new THREE.Mesh(bx(.9,.18,.9),pm))); sh(k.add(new THREE.Mesh(bx(3.6,.16,1.2,1,1,1,0,-1.5,0),pm)));
    const nS=k.arrow(C.force,.05), nL=k.arrow(C.force,.05);
    const lS=k.lab('',V(-1.1,-.6,0),{c:'ok',dx:-30,dy:-70}), lL=k.lab('',V(1.1,1.9,0),{c:'r',dx:40,dy:-40}), r1=k.lab('\\ell/d=5',V(-1.1,-1.1,0),{c:'n',dx:-70}), r2=k.lab('\\ell/d=33',V(1.1,0,0),{c:'n',dx:74});
    return ()=>{ const a=ez(k.ph(0)), b=ez(k.ph(1)), bow=.55*b, sq=.05*a;
      dS.warp((p,o,c)=>{ const t=(p.y+1.42)/.65, g=1+.1*a*Math.sin(PI*t); o.set(-1.1+(p.x+1.1)*g,-1.42+.65*t*(1-sq),p.z*g); sig(c,-.85*a); });
      dL.warp((p,o,c)=>{ const t=(p.y+1.42)/3.2, w=Math.sin(PI*t); o.x=p.x+bow*w; o.y=p.y-.25*b*b*t; const fl=(p.x-1.1)/.065; sig(c,-.25*b-.7*b*w*fl); });
      const yS=-1.42+.65*(1-sq)+.09, yL=-1.42+3.2-.25*b*b+.09; pS.position.set(-1.1,yS,0); pL.position.set(1.1,yL,0);
      nS.set(V(-1.1,yS+.2+.85*a,0),V(-1.1,yS+.1,0),a); nL.set(V(1.1,yL+.2+.45*b,0),V(1.1,yL+.1,0),b);
      lS.a=a; lS.set('N_{max}=\\sigma_{amm}A=210\\cdot78{,}54=16{,}5\\ \\mathrm{kN}'); lL.a=b; lL.set('P_{cr}=\\dfrac{\\pi^2EI}{\\ell^2}=9{,}2\\ \\mathrm{kN}<16{,}5\\ \\mathrm{kN}');
      k.F(k.s===0?'\\sigma=\\dfrac{N}{A}\\le\\sigma_{amm},\\qquad \\Delta\\ell=\\dfrac{N\\,\\ell_0}{E\\,A}':k.s===1?'\\text{asta snella: la crisi è di forma, non di resistenza}':'\\dfrac{\\ell}{d}\\le10\\ \\Rightarrow\\ \\text{compressione semplice};\\qquad \\dfrac{\\ell}{d}>10\\ \\Rightarrow\\ \\text{carico di punta}'); }; } };

export const A=[
  {id:'tensioni',lvl:0,sec:'2.1.1',name:'Tensioni interne',short:'Tensioni',views:[tensione,cubetto]},
  {id:'sollecitazioni',lvl:0,sec:'2.1.2',name:'Caratteristiche della sollecitazione',short:'N, T, Mf, Mt',views:[effetti,riduzione]},
  {id:'hooke',lvl:0,sec:'2.1.3',name:'Deformazione e legge di Hooke',short:'Hooke',views:[hooke,scorr]},
  {id:'prova',lvl:0,sec:'2.1.4',name:'Prova di trazione e tensione ammissibile',short:'Prova di trazione',views:[prova]},
  {id:'trazione',lvl:0,sec:'2.2',name:'Trazione e compressione',short:'Trazione e compressione',views:[tirante,compr]},
];
