// adv.js — secondo livello: gli undici approfondimenti del capitolo 2.
import { THREE, C, V, M, Def, Flow, clamp, ez, sub, lerp, fmt, txt, sig, tauC, bx, merge, iGeo, line, setLine, ghost, wall, gridTex, nz } from './core.js';
import { wingGeo, wingDef, fuselage, splitPlane, rivetGeo, rivMat } from './parts.js';
const tx=String.raw, PI=Math.PI, col=new THREE.Color(), rad=PI/180;
const sh=m=>{ m.castShadow=m.receiveShadow=true; return m; };
const dot=(k,c=C.g,r=.06)=>k.add(new THREE.Mesh(new THREE.SphereGeometry(r,20,12),M.flat(c)));

// ------------------------------------------------------------------ 2.1 cerchio di Mohr
const mohr={ name:'Tensioni su un piano qualsiasi', ref:'fig. 2.8–2.9 · eq. (2.8), (2.11)–(2.13)', cam:{dir:[.2,.25,1],t:[0,0,0],w:2.1,h:1.9}, floor:-2,
  steps:['Lo stato di tensione|Nel punto in cui l’anima di un longherone si attacca alla soletta ci sono insieme σx = 180 MPa, dalla flessione, e τxy = 60 MPa, dal taglio. Sono i valori su un piano verticale: e sugli altri?',
    'Ruotare il piano|Girando l’elemento di θ le due tensioni cambiano, anche se il carico è lo stesso. Nel piano (σ, τ) il punto percorre un cerchio, spostandosi di 2θ. Muovi il cursore.',
    'I piani principali|A 16,8° la τ si annulla e la σ è massima: 198,2 MPa, il 10 % più di σx. Nella direzione ortogonale c’è una compressione di 18,2 MPa.',
    'La τ massima|A 45° dai piani principali la τ raggiunge il valore più alto, uguale al raggio del cerchio: 108,2 MPa. È la grandezza su cui si basa il criterio di Tresca.',
    'La tensione ideale|Riduce tutto a un solo numero da confrontare con σamm = 216 MPa. Per von Mises il punto è verificato; Tresca, sempre più prudente, lo boccia per un soffio.'],
  slider:{lab:'\\theta',min:-90,max:90,val:0,step:.2,unit:'°',d:1},
  make(k){ const sx=180,txy=60, a=1.3; sh(k.add(new THREE.Mesh(bx(2*a,2*a,.14),M.alu({map:gridTex(6,6),metalness:.5})))); const g=k.add(new THREE.Group());
    g.add(new THREE.Mesh(bx(1.1,1.1,.18),M.glass(C.cyan,.35)),ghost(bx(1.1,1.1,.18),1)); const S=[k.arrow(C.ten,.035),k.arrow(C.ten,.035)], Tt=[0,1,2,3].map(()=>k.arrow(C.tau,.03)), sn=k.arrow(C.ten,.04), tn=k.arrow(C.tau,.035), nl=k.add(line([V(),V()],C.aid,.9,.06));
    const lx=k.lab('\\sigma_x',V(a+.75,0,0),{c:'s',dy:-18}), lt=k.lab('\\tau_{xy}',V(a+.08,.5,0),{c:'s',dx:22}), lv=k.lab('',V(0,-a-.1,0),{c:'v',dy:44}), G=k.plot({x:[-70,250],y:[-130,130],xl:'σ [MPa]',yl:'τ [MPa]'}); let ls=-1;
    return ()=>{ if(ls!==k.s){ ls=k.s; k.setP([0,40,16.8,-28.2,0][k.s]); } const th=k.p*rad, c2=Math.cos(2*th), s2=Math.sin(2*th), st=90+90*c2+txy*s2, tt=-90*s2+txy*c2, n=V(Math.cos(th),Math.sin(th),0), t=V(-Math.sin(th),Math.cos(th),0);
      S[0].dir(V(a,0,.08),V(1,0,0),.75); S[1].dir(V(-a,0,.08),V(-1,0,0),.75); Tt[0].set(V(a+.08,-.3,.08),V(a+.08,.3,.08)); Tt[1].set(V(-a-.08,.3,.08),V(-a-.08,-.3,.08)); Tt[2].set(V(-.3,a+.08,.08),V(.3,a+.08,.08)); Tt[3].set(V(.3,-a-.08,.08),V(-.3,-a-.08,.08));
      g.rotation.z=th; const f=n.clone().multiplyScalar(.55).setZ(.12); st>=0?sn.dir(f,n,st/240):sn.set(f.clone().addScaledVector(n,-st/240+.15),f); tn.dir(f,t,tt/240); setLine(nl,[V(0,0,.12),n.clone().multiplyScalar(1.2).setZ(.12)]);
      lv.set(`\\sigma_\\theta=${fmt(st,1)}\\qquad \\tau_\\theta=${fmt(tt,1)}\\ \\mathrm{MPa}`);
      const cir=[]; for(let i=0;i<=72;i++) cir.push([90+108.2*Math.cos(i/36*PI),108.2*Math.sin(i/36*PI)]);
      G.clear().axes([0,90,180],[-100,0,100]).hl(0,C.aid,'',[1,0]).path(cir,C.cyan,2).path([[180,60],[0,-60]],C.aid,1,[3,3]).dot(180,60,C.aid,3.5).t(180,60,'X',C.aid).dot(0,-60,C.aid,3.5).t(0,-60,'Y',C.aid,'right',-6,14)
        .path([[90,0],[st,tt]],C.tau,1.5).dot(st,tt,C.tau); if(k.s>=2) G.dot(198.2,0,C.ten,3.5).t(198.2,0,'σ₁',C.ten,'left',4,14).dot(-18.2,0,C.com,3.5).t(-18.2,0,'σ₂',C.com,'right',-4,14); if(k.s>=3) G.dot(90,108.2,C.tau,3.5).t(90,108.2,'τmax',C.tau);
      k.F([['\\sigma_x=180,\\quad \\sigma_y=0,\\quad \\tau_{xy}=60\\ \\mathrm{MPa}'],['\\sigma_\\theta=\\dfrac{\\sigma_x+\\sigma_y}{2}+\\dfrac{\\sigma_x-\\sigma_y}{2}\\cos2\\theta+\\tau_{xy}\\sin2\\theta'],
        ['\\sigma_{1,2}=\\dfrac{\\sigma_x+\\sigma_y}{2}\\pm\\sqrt{\\Big(\\dfrac{\\sigma_x-\\sigma_y}{2}\\Big)^2+\\tau_{xy}^2}'],['\\tau_{max}=\\sqrt{\\Big(\\dfrac{\\sigma_x-\\sigma_y}{2}\\Big)^2+\\tau_{xy}^2}=\\dfrac{\\sigma_1-\\sigma_2}{2}'],
        ['\\sigma_{id}=\\sqrt{\\sigma^2+3\\tau^2}=\\sqrt{180^2+3\\cdot60^2}=207{,}8\\ \\mathrm{MPa}\\quad(\\text{von Mises})']][k.s],{sub:['','\\tau_\\theta=-\\dfrac{\\sigma_x-\\sigma_y}{2}\\sin2\\theta+\\tau_{xy}\\cos2\\theta','=90\\pm108{,}2\\ \\mathrm{MPa}\\qquad \\tan2\\theta_p=\\dfrac{2\\,\\tau_{xy}}{\\sigma_x-\\sigma_y}','','\\text{Tresca: }\\sigma_{id}=\\sqrt{\\sigma^2+4\\tau^2}=216{,}3\\ \\mathrm{MPa}'][k.s],gauge:k.s===4?[{v:207.8,max:216,d:1,lab:'\\text{Mises}'},{v:216.3,max:216,d:1,lab:'\\text{Tresca}'}]:null}); }; } };

// ------------------------------------------------------------------ 2.2 legame elastico ed estensimetri
const gmod={ name:'Perché G = E / [2 (1 + ν)]', ref:'fig. 2.12 · eq. (2.16)', mag:'(molto)', cam:{dir:[.15,.15,1],t:[0,0,0],w:2.2,h:2}, floor:-2.2,
  steps:['Taglio puro|Un elemento quadrato è soggetto soltanto a tensioni tangenziali. Diventa un rombo.',
    'Che cosa vede la diagonale|Tagliando l’elemento lungo una diagonale si trova una trazione uguale a τ, sull’altra una compressione. Il taglio puro è trazione e compressione a 45°.',
    'La legge del materiale|La diagonale AC si allunga per la trazione che la tira e, per effetto Poisson, anche per la compressione che agisce di traverso.',
    'La geometria|Nel rombo la stessa diagonale si allunga di γ/2. Le due espressioni devono coincidere: da qui G, che non è una costante indipendente.'],
  make(k){ const a=1.2, d=new Def(bx(2*a,2*a,.14,12,12,1),M.str({map:gridTex(6,6)})); k.add(d.mesh); k.add(ghost(bx(2*a,2*a,.14),.5));
    const T=[0,1,2,3].map(()=>k.arrow(C.tau,.035)), ac=k.add(line([V(),V()],C.ten,1)), bd=k.add(line([V(),V()],C.com,1)), P=[0,1].map(()=>k.arrow(C.ten,.035)), Q=[0,1].map(()=>k.arrow(C.com,.035));
    const L=['A','B','C','D'].map((s,i)=>k.lab(s,V(),{c:'s',dx:i%3?16:-16,dy:i<2?18:-18})), le=k.lab('',V(.5,.5,.08),{c:'v',dx:110,dy:-30});
    return ()=>{ const g=.28*ez(k.ph(0)), q=ez(k.ph(1)), sh2=(x,y)=>V(x+g/2*y,y+g/2*x,.08); d.warp((p,o,c)=>{ o.set(p.x+g/2*p.y,p.y+g/2*p.x,p.z); tauC(c,.7*ez(k.ph(0))); });
      const A=sh2(-a,-a),B=sh2(a,-a),Cc=sh2(a,a),D=sh2(-a,a); [A,B,Cc,D].forEach((p,i)=>L[i].pos.copy(p)); setLine(ac,[A,Cc]); setLine(bd,[B,D]); ac.material.opacity=bd.material.opacity=q;
      T[0].set(sh2(-.4,a+.1),sh2(.4,a+.1)); T[1].set(sh2(.4,-a-.1),sh2(-.4,-a-.1)); T[2].set(sh2(a+.1,-.4),sh2(a+.1,.4)); T[3].set(sh2(-a-.1,.4),sh2(-a-.1,-.4));
      const u=V(1,1,0).normalize(), w=V(-1,1,0).normalize(); P[0].dir(Cc,u,.6*q,q); P[1].dir(A,u,-.0001-0*q,0); P[1].set(A,A.clone().addScaledVector(u,-.6*q),q); Q[0].set(D.clone().addScaledVector(w,.6),D,q); Q[1].set(B.clone().addScaledVector(w,-.6),B,q);
      le.a=k.ph(2); le.set(k.s<3?tx`\varepsilon_{AC}`:tx`\varepsilon_{AC}=\gamma/2`);
      k.F([tx`\tau=G\,\gamma`,tx`\sigma\,\sqrt2\,a\,t=\sqrt2\,\tau\,a\,t\ \Rightarrow\ \sigma=\tau`,tx`\varepsilon_{AC}=\dfrac{\tau+\nu\,\tau}{E}`,tx`\dfrac{\gamma}{2}=\dfrac{(1+\nu)\,\tau}{E}\ \Rightarrow\ G=\dfrac{E}{2\,(1+\nu)}`][k.s],{sub:['',tx`\text{equilibrio di mezzo elemento}`,tx`\varepsilon_x=\dfrac{\sigma_x-\nu\,\sigma_y}{E},\quad \varepsilon_y=\dfrac{\sigma_y-\nu\,\sigma_x}{E},\quad \gamma_{xy}=\dfrac{\tau_{xy}}{G}`,tx`G=\dfrac{\tau}{\gamma}`][k.s]}); }; } };

const rosetta={ name:'Rosetta estensimetrica', ref:'fig. 2.13 · eq. (2.17)–(2.19)', cam:{dir:[.25,.15,1],t:[0,0,0],w:1.9,h:1.2}, cams:{0:{dir:[.2,.15,1],t:[0,0,0],w:.62,h:.4},1:{dir:[.25,.15,1],t:[0,0,0],w:1,h:.6}},
  steps:['Misurare la deformazione|Le tensioni non si possono misurare direttamente. L’estensimetro è un filo a serpentina incollato sul pezzo: si allunga con esso e la sua resistenza elettrica cresce.',
    'Tre direzioni|Le incognite sono tre: due allungamenti e uno scorrimento. Servono tre letture, a 0°, 45° e 90°. Qui la rosetta è a metà altezza dell’anima di un longherone in 2024.',
    'Dalle letture alle tensioni|Si ricava lo scorrimento e, con la legge di Hooke, le tensioni. A metà altezza l’anima lavora quasi soltanto a taglio, come prevede la teoria.'],
  make(k){ sh(k.add(new THREE.Mesh(iGeo(3.6,1,2,.14,.07,2),M.alu({map:gridTex(10,2),metalness:.4,roughness:.55})))); const gm=[C.tau,C.ten,C.com].map(c=>M.flat(c,.95)), g=[0,45,90].map((an,i)=>{ const o=new THREE.Group(); for(let j=-3;j<=3;j++) o.add(new THREE.Mesh(bx(.52,.022,.01,1,1,1,0,j*.034,0),gm[i])); for(let j=-3;j<3;j++) o.add(new THREE.Mesh(bx(.022,.056,.01,1,1,1,(j%2?1:-1)*.25,(j+.5)*.034,0),gm[i])); for(const q of[-1,1]) o.add(new THREE.Mesh(bx(.1,.05,.01,1,1,1,-.31,q*.1,0),gm[i])); if(i===0) o.add(new THREE.Mesh(bx(.8,.34,.004,1,1,1,-.03,0,-.008),new THREE.MeshStandardMaterial({color:0xd9a441,transparent:true,opacity:.4,roughness:.3}))); o.rotation.z=an*rad; o.position.set(0,0,.045+i*.012); k.add(o); return o; });
    const E=[120,680,-40], L=[k.lab('',V(.3,0,.06),{c:'v',dx:110,dy:30}),k.lab('',V(.2,.2,.06),{c:'v',dx:110,dy:-40}),k.lab('',V(0,.28,.06),{c:'v',dx:-90,dy:-50})], lr=k.lab('',V(0,-.3,.06),{c:'ok',dy:90});
    return ()=>{ const a=ez(k.ph(1)); L.forEach((l,i)=>{ l.a=k.ph(1); l.set(`\\varepsilon_${'abc'[i]}=${fmt(E[i]*a,0)}\\cdot10^{-6}`); }); g.forEach((o,i)=>{ o.visible=k.s>0||i===0; o.scale.x=1+(k.s===0?.1+.1*Math.sin(k.T*2.5):E[i]*a/680*.12); });
      lr.a=k.ph(2); lr.set(tx`\tau_{xy}=35{,}2\ \mathrm{MPa}`);
      k.F([tx`\dfrac{\Delta R}{R}=k_e\,\varepsilon`,tx`\gamma_{xy}=2\,\varepsilon_b-\varepsilon_a-\varepsilon_c`,tx`\tau_{xy}=G\,\gamma_{xy}`][k.s],{sub:[tx`k_e\approx2`,tx`\varepsilon_x=\varepsilon_a,\quad \varepsilon_y=\varepsilon_c,\quad \gamma_{xy}=1280\cdot10^{-6}`,tx`\sigma_x=\dfrac{E}{1-\nu^2}\,(\varepsilon_x+\nu\,\varepsilon_y)=8{,}8\ \mathrm{MPa},\quad \sigma_y\approx0`][k.s]}); }; } };

// ------------------------------------------------------------------ 2.3 linea elastica
// contorno di una centina: profilo simmetrico di corda c e spessore relativo th, con il naso verso −z
const naca=(c,th)=>{ const s=new THREE.Shape(), yt=x=>5*th*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4), P=[]; for(let i=0;i<=24;i++){ const x=.5*(1+Math.cos(PI*i/24)); P.push([x,yt(x)]); } for(let i=1;i<24;i++){ const x=.5*(1-Math.cos(PI*i/24)); P.push([x,-yt(x)]); } P.forEach(([x,y],i)=>{ const X=-(x-.35)*c, Y=y*c; i?s.lineTo(X,Y):s.moveTo(X,Y); }); s.closePath(); return s; };
const elastica={ name:'Di quanto si inflette una trave', ref:'fig. 2.26 · eq. (2.27)–(2.28)', mag:'×3', cam:{dir:[.3,.3,1],t:[.05,.25,0],w:2.7,h:1.15},
  steps:['Dalla curvatura alla freccia|La formula di Navier dice anche quanto la trave s’incurva in ogni sezione: 1/R = Mf/(EI). Sommando le curvature dall’incastro all’estremità si ottiene la linea elastica v(x).',
    'Una semiala di 4 metri|Portanza uniforme sul longherone dell’esercizio 2.3. Con 12 kN·m all’incastro l’estremità si alza di 170 mm, il 4,3 % della semiapertura. Il materiale lavora in campo elastico: tolto il carico, torna giù.',
    'Conta come è distribuito|Lo stesso momento all’incastro, prodotto da una forza concentrata in punta, inflette di più: 227 mm. Il momento resta alto lungo tutta la trave.',
    'Perché le ali lunghe si piegano|La freccia relativa è il prodotto fra la deformazione σ/E e il rapporto lunghezza/altezza. Le ali allungate e sottili si inflettono vistosamente anche a tensioni normali.'],
  slider:{lab:'p',min:0,max:2,val:1.5,step:.05,unit:'N/mm',d:2},
  make(k){ const L=4, d=new Def(iGeo(L,.24,.3,.04,.025,60),M.str({map:gridTex(24,2)})); k.add(d.mesh); const pelle=new Def(wingGeo(L-.04,1.75,1.45,.21,44,26).translate(-1.98,-.03,0),new THREE.MeshPhysicalMaterial({color:0xd3e2ec,metalness:.1,roughness:.12,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false,vertexColors:false})); pelle.mesh.castShadow=false; k.add(pelle.mesh); const cent=[0,1,2,3,4,5].map(i=>{ const c=lerp(1.75,1.45,(i+.4)/6)*.98, g=new THREE.Group(); const m=new THREE.Mesh(new THREE.ExtrudeGeometry(naca(c,.2),{depth:.03,bevelEnabled:false}).rotateY(PI/2),new THREE.MeshStandardMaterial({color:C.primer??0x9fb04a,metalness:.2,roughness:.6,transparent:true,opacity:.55})); m.castShadow=true; g.add(m); g.userData.x=-2+4*(i+.4)/6; k.add(g); return g; }); k.add(wall(-2.2,1.6,1.4));
    const A=[...Array(11)].map(()=>k.arrow(C.force,.022)), Pa=k.arrow(C.force,.045), gl=k.add(line([V(),V()],C.tau,.9,.07)), z0=k.add(line([V(-2,0,.3),V(2.2,0,.3)],C.aid,.6,.06)), dv=k.add(line([V(),V()],C.tau,1));
    const lv=k.lab('',V(2,0,0),{c:'v',dx:-30,dy:78}), lp=k.lab('',V(2,0,0),{c:'n',dx:40,dy:-124});
    const vu=(t,f)=>f*(t*t*(6-4*t+t*t))/3, vp=(t,f)=>f*(4/3)*(3*t*t-t*t*t)/2;
    return ()=>{ const p=k.p*(k.s===0?ez(k.u):k.s===1?ez(k.u*1.8):1), mm=113.3*p, f=mm/1000*3, c=ez(k.ph(2));
      d.warp((q,o,cc)=>{ const t=(q.x+2)/4, e=1e-3, v=vu(t,f), s=(vu(t+e,f)-v)/(e*4); o.set(q.x-q.y*s,q.y+v,q.z); sig(cc,-q.y/.15*(1-t)*(1-t)*p/1.5*.92); }); const E=(x)=>{ const t=(x+2)/4, e=1e-3, v=vu(t,f); return [v,(vu(t+e,f)-v)/(e*4)]; }; pelle.warp((q,o)=>{ const [v,s]=E(q.x); o.set(q.x-q.y*s,q.y+v,q.z); }); cent.forEach(g=>{ const [v,s]=E(g.userData.x); g.position.set(g.userData.x,v-.03,0); g.rotation.z=Math.atan(s); });
      A.forEach((r,i)=>{ const x=-1.8+i*.38, t=(x+2)/4, y=vu(t,f)-.17; r.set(V(x,y-.3-.4*p/2,0),V(x,y,0),p>0.02?1:0); });
      const pts=[]; for(let i=0;i<=40;i++){ const t=i/40; pts.push(V(-2+4*t,vp(t,f),.3)); } setLine(gl,pts); gl.material.opacity=c; Pa.set(V(2,vp(1,f)-.9,.3),V(2,vp(1,f)-.25,.3),c);
      setLine(dv,[V(2.1,0,.3),V(2.1,vu(1,f),.3)]); lv.pos.set(2.1,vu(1,f)/2,.3); lv.set(`v(\\ell)=${fmt(mm,0)}\\ \\mathrm{mm}\\quad v'=${fmt(mm/1000/4*4/3,3)}\\ \\mathrm{rad}`);
      lp.a=c; lp.pos.set(2,vp(1,f),.3); lp.set(`\\text{forza in punta: }v(\\ell)=${fmt(mm*4/3,0)}\\ \\mathrm{mm}`);
      k.F([tx`E\,I\,v''(x)=M_f(x)`,tx`v(\ell)=\dfrac{p\,\ell^4}{8\,E\,I}`,tx`v(\ell)=\dfrac{P\,\ell^3}{3\,E\,I}`,tx`\dfrac{v(\ell)}{\ell}=\dfrac{\sigma}{E}\cdot\dfrac{\ell}{4\,y_{max}}`][k.s],{sub:[tx`\dfrac1R\approx v''\qquad \text{all’incastro }v=0,\ v'=0`,tx`v(x)=\dfrac{p}{24\,E\,I}\,x^2\,(6\ell^2-4\ell x+x^2)\qquad v'(\ell)=\dfrac{p\,\ell^3}{6\,E\,I}`,tx`P=\dfrac{p\,\ell}{2}\ \text{: stesso momento all’incastro, freccia maggiore di un terzo}`,''][k.s]}); }; } };

// ------------------------------------------------------------------ 2.4 membrana di Prandtl
const membrana={ name:'La membrana di Prandtl', ref:'fig. 2.39 · eq. (2.38)–(2.39)', cam:{dir:[.3,.6,1],t:[0,.25,0],w:2.3,h:1.4}, floor:-.6,
  steps:['Una bolla che risolve la torsione|Una membrana tesa su un foro con la forma della sezione, e gonfiata, obbedisce alla stessa equazione della torsione. La pendenza è la τ; il doppio del volume è il momento torcente.',
    'Dove è ripida|Nel rettangolo la membrana scende in fretta a metà dei lati lunghi, dove il bordo è vicino: lì la τ è massima. Negli spigoli resta piatta: τ = 0.',
    'Sezione sottile aperta|La membrana può alzarsi soltanto sopra la parete, e poco: l’altezza cresce con t². Il volume cresce con t³: ecco perché le sezioni aperte sottili sono così cedevoli.',
    'Sezione chiusa|Una piastra rigida copre la cavità e si solleva. Il volume è quello di un altopiano, circa h·Am: è la prima formula di Bredt, ottenuta guardando una bolla.'],
  make(k){ const a=3.6,b=1.8,nx=108,nz=54,t=.26, g=new THREE.PlaneGeometry(a,b,nx,nz).rotateX(-PI/2), d=new Def(g,M.str({metalness:.2,roughness:.35})); k.add(d.mesh);
    const fr=new THREE.Shape(); fr.moveTo(-2.4,-1.5); fr.lineTo(2.4,-1.5); fr.lineTo(2.4,1.5); fr.lineTo(-2.4,1.5); const ho=new THREE.Path(); ho.moveTo(-a/2,-b/2); ho.lineTo(-a/2,b/2); ho.lineTo(a/2,b/2); ho.lineTo(a/2,-b/2); fr.holes.push(ho);
    sh(k.add(new THREE.Mesh(new THREE.ExtrudeGeometry(fr,{depth:.12,bevelEnabled:false}).rotateX(PI/2),M.dark())));
    const cav=k.add(new THREE.Mesh(bx(a-2*t,.1,b-2*t,1,1,1,0,-.06,0),M.dark({color:0x0b1219})));
    // tre superfici sulla stessa griglia: sezione piena (serie di Fourier), parete aperta, parete chiusa con altopiano
    const n=(nx+1)*(nz+1), H=[new Float32Array(n),new Float32Array(n),new Float32Array(n)], S=[new Float32Array(n),new Float32Array(n),new Float32Array(n)], IN=new Uint8Array(n), B=d.base, dk=new THREE.Color(0x0b1219);
    for(let i=0;i<n;i++){ const x=B[3*i], z=B[3*i+2]; let f=b*b/4-z*z; for(const m of[1,3,5,7]) f-=8*b*b/(PI**3)*(((m-1)/2)%2?-1:1)/m**3*Math.cosh(m*PI*x/b)/Math.cosh(m*PI*a/(2*b))*Math.cos(m*PI*z/b);
      const dd=Math.min(a/2-Math.abs(x),b/2-Math.abs(z)); H[0][i]=Math.max(0,f)*1.1; H[1][i]=dd<t?dd*(t-dd)*5:0; H[2][i]=.85*clamp(dd/t); IN[i]=dd>t?1:0; }
    for(let m=0;m<3;m++) for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){ const q=j*(nx+1)+i, hx=(H[m][j*(nx+1)+Math.min(nx,i+1)]-H[m][j*(nx+1)+Math.max(0,i-1)])/(2*a/nx), hz=(H[m][Math.min(nz,j+1)*(nx+1)+i]-H[m][Math.max(0,j-1)*(nx+1)+i])/(2*b/nz); S[m][q]=Math.hypot(hx,hz); }
    const lm=k.lab('\\tau_{max}',V(0,.2,b/2),{c:'v',dy:40}), l0=k.lab('\\tau=0',V(a/2,0,b/2),{c:'n',dx:50,dy:20}), lh=k.lab('h',V(0,.85,0),{c:'s',dy:-18}), lq=k.lab('\\tau\\,t=q\\ \\text{costante}',V(a/2-t/2,.4,0),{c:'v',dx:90});
    return ()=>{ const inf=ez(k.ph(0)), w1=ez(k.ph(2)), w2=ez(k.ph(3)), m0=1-w1, m1=w1*(1-w2), m2=w2; let i=0;
      d.warp((p,o,c)=>{ o.y=inf*(m0*H[0][i]+m1*H[1][i]+m2*H[2][i]); tauC(c,ez(k.ph(1))*(m0*S[0][i]/1.9+m1*S[1][i]/1.5+m2*S[2][i]/3.4)); if(IN[i]) c.lerp(dk,m1*.9); i++; });   // sezione aperta: sopra la cavità non c’è membrana
      cav.visible=k.s>=2; lm.a=k.s===1?1:0; l0.a=k.s===1?1:0; lh.a=w2; lq.a=w2;
      k.F([tx`\nabla^2\varphi=-2\,G\,\theta`,tx`\tau=|\nabla\varphi|`,tx`M_t=\dfrac{G\,\theta\,b\,t^3}{3}`,tx`M_t\approx2\,h\,A_m=2\,q\,A_m`][k.s],{sub:[tx`\varphi=0\text{ sul bordo},\qquad M_t=2\int_A\varphi\,dA`,tx`\text{la τ è la pendenza, diretta lungo le curve di livello}`,tx`\varphi=G\,\theta\,\Big(\dfrac{t^2}{4}-z^2\Big),\qquad I_t=\dfrac{b\,t^3}{3}`,tx`\text{volume}\approx h\,A_m,\qquad h=\tau\,t=q`][k.s]}); }; } };

// ------------------------------------------------------------------ 2.5 ingobbamento impedito
const ingobb={ name:'Il doppio T incastrato', ref:'eq. (2.40) · esempio sul longherone dell’esercizio 2.3', mag:'(molto)', cam:{dir:[.7,.35,1],t:[0,0,0],w:2.9,h:1.6},
  steps:['Libero di ingobbarsi|Un doppio T torto: ogni soletta trasla di lato e resta diritta. Vista dall’alto la sezione si svergola, i punti delle solette vanno avanti e indietro.',
    'L’incastro lo impedisce|Alla parete le solette non possono spostarsi. Per un tratto lungo circa 304 mm devono flettersi nel proprio piano, come due travi distinte.',
    'Nascono tensioni normali|In quel tratto la torsione è portata dalla coppia dei tagli nelle solette. Ne derivano σ di 71 MPa al bordo della soletta, contro i 41 MPa di τ lontano dall’incastro.'],
  make(k){ const L=4,h=1.5,b=1,mu=3.289,K=.85/L, d=new Def(iGeo(L,b,h,.12,.06,70),M.str({map:gridTex(20,2)})); k.add(d.mesh); k.add(wall(-2.2,2.4,2));
    const mt=k.arc(C.force,.95,4.6); mt.o.rotation.y=PI/2; mt.o.position.x=2.25; const mk=k.add(line([V(-2+4*.304,-1,0),V(-2+4*.304,1,0)],C.tau,.9,.07)), lm=k.lab('1/\\mu=304\\ \\mathrm{mm}',V(-2+4*.304,1,0),{c:'v',dy:-26});
    const ls=k.lab('\\sigma=71{,}3\\ \\mathrm{MPa}',V(-1.9,h/2,b/2),{c:'r',dy:-110,dx:150}), lt=k.lab('\\tau=40{,}8\\ \\mathrm{MPa}',V(1.2,0,.03),{c:'v',dy:80});
    return ()=>{ const a=ez(k.ph(0)), w=ez(k.ph(1)), ch=Math.cosh(mu), th=s=>K*L*(s-w*(Math.sinh(mu)-Math.sinh(mu*(1-s)))/(mu*ch)), t2=s=>w*K*mu*Math.sinh(mu*(1-s))/ch, t1=s=>K*(1-w*Math.cosh(mu*(1-s))/ch);
      d.warp((p,o,c)=>{ const s=(p.x+2)/4, f=a*th(s), cs=Math.cos(f), sn=Math.sin(f); o.set(p.x,p.y*cs-p.z*sn,p.y*sn+p.z*cs);
        if(Math.abs(p.y)>h/2-.13) sig(c,a*Math.sign(p.y)*p.z/(b/2)*t2(s)/(K*mu)*.95); else tauC(c,a*t1(s)/K*.5); });
      mt.a(a); mk.visible=k.s>=1; lm.a=k.s>=1?1:0; ls.a=k.ph(2); lt.a=k.ph(2);
      k.F([tx`M_{SV}=G\,I_t\,\theta'`,tx`G\,I_t\,\theta'-E\,\Gamma\,\theta'''=M_t`,tx`M_f(0)=\dfrac{M_t\tanh\mu\ell}{\mu\,h}`][k.s],{sub:[tx`I_t=\sum\dfrac{b\,t^3}{3}`,tx`\Gamma=\dfrac{I_f\,h^2}{2},\qquad \mu^2=\dfrac{G\,I_t}{E\,\Gamma}`,tx`\theta(\ell)=\dfrac{M_t}{G\,I_t}\Big[\ell-\dfrac{\tanh\mu\ell}{\mu}\Big]`][k.s]}); }; } };

// ------------------------------------------------------------------ 2.6 flusso di taglio e centro di taglio
const ctaglio={ name:'Il profilo a C e il centro di taglio', ref:'fig. 2.51 · eq. (2.45)–(2.46)', mag:'(molto)', cam:{dir:[1,.3,.55],t:[.2,-.05,.1],w:2.3,h:2.05},
  steps:['Spinto in basso, si torce|Longherone a C, anima 120 mm, ali 40 mm, spessore 2 mm. Il carico passa per l’anima, eppure la trave ruota.',
    'Da dove viene la torsione|Il flusso di taglio percorre le due solette in versi opposti. Le risultanti Ff, distanti h, formano una coppia che nessuno ha applicato: è nella forma della sezione.',
    'Il centro di taglio|Se la retta d’azione di T passa a distanza e dall’anima, dalla parte opposta alle solette, la sua coppia annulla quella delle Ff: la trave si inflette e basta. Muovi d.',
    'Quanto costa ignorarlo|Con T = 2 kN nell’anima la torsione vale solo 26,7 N·m, ma su una sezione aperta produce 100 MPa: dieci volte la τ del taglio.'],
  slider:{lab:'d',min:-30,max:40,val:0,step:.5,unit:'mm',d:1},
  make(k){ const L=3.6,h=1.8,b=.6,t=.06,sc=.015, geo=merge([bx(L,h,t,36,8,1,0,0,0),bx(L,t,b,36,1,4,0,h/2-t/2,b/2),bx(L,t,b,36,1,4,0,-h/2+t/2,b/2)]), d=new Def(geo,M.str({map:gridTex(18,2)})); k.add(d.mesh); k.add(wall(-L/2-.2,2.6,2));
    const g=k.add(new THREE.Group()), x=.02, fl=new Flow([V(x,h/2,b),V(x,h/2,0),V(x,-h/2,0),V(x,-h/2,b)],16,C.tau,.045,false); g.add(fl.o);
    const arm=new THREE.Mesh(bx(.08,.08,1),M.dark()); g.add(arm); const ct=new THREE.Mesh(new THREE.SphereGeometry(.07,20,12),M.flat(C.g)); ct.position.set(x,0,-13.33*sc); g.add(ct);
    const T=k.arrow(C.force,.05), F1=k.arrow(C.tau,.035), F2=k.arrow(C.tau,.035), lc=k.lab('CT',V(),{c:'s',dx:-20,dy:16}), le=k.lab('e=13{,}33\\ \\mathrm{mm}',V(),{c:'v',dx:-110,dy:70}), lM=k.lab('',V(),{c:'v',dy:-64}), lf=k.lab('F_f',V(),{c:'s',dy:-18}); let ls=-1; const p=V();
    return ()=>{ if(ls!==k.s){ ls=k.s; k.setP([0,0,-13.3,0][k.s]); } const a=ez(k.ph(0)), dd=k.p, tw=a*(dd+13.33)/40*.75, dn=.35*a, q=ez(k.ph(1));
      d.warp((v,o,c)=>{ const s=(v.x+L/2)/L, f=tw*s, cs=Math.cos(f), sn=Math.sin(f), z=v.z+13.33*sc; o.set(v.x-v.y*(-dn/L)*(2*s-s*s)*1.5*0,v.y*cs-z*sn-dn*(3*s*s-s*s*s)/2,v.y*sn+z*cs-13.33*sc); tauC(c,a*Math.min(1,Math.abs(dd+13.33)/26.6)*.9+.08*a); });
      g.position.set(L/2,-dn,-13.33*sc); g.rotation.x=tw; fl.o.position.z=13.33*sc; arm.position.set(x,0,13.33*sc+dd*sc/2); arm.scale.z=Math.max(.02,Math.abs(dd*sc)); ct.position.z=0; fl.step(k.T*.6,1,q);
      const W=l=>g.localToWorld(p.copy(l)).clone(), tp=W(V(x,0,13.33*sc+dd*sc)); T.set(tp.clone().add(V(0,1,0)),tp,a); lc.pos.copy(W(V(x,0,0))); le.pos.copy(lc.pos); le.a=k.s>=2?1:0;
      F1.set(W(V(x,h/2+.12,13.33*sc+b)),W(V(x,h/2+.12,13.33*sc+.05)),q*(k.s===1?1:0)); F2.set(W(V(x,-h/2-.12,13.33*sc+.05)),W(V(x,-h/2-.12,13.33*sc+b)),q*(k.s===1?1:0)); lf.pos.copy(W(V(x,h/2+.12,13.33*sc+b/2))); lf.a=k.s===1?q:0;
      lM.pos.copy(tp).add(V(0,1,0)); lM.set(`M_t=T\\,(d+e)=${fmt(2*(dd+13.33),1)}\\ \\mathrm{N\\,m}`); lM.el.className='lb '+(Math.abs(dd+13.33)<.6?'ok':'v');
      k.F(k.s<1?'q(s)=\\dfrac{T}{I}\\int_0^s t\\,y\\,ds=\\dfrac{T\\,S(s)}{I}':k.s===1?'q_1=\\dfrac{T\\,b\\,t\\,h}{2\\,I},\\qquad F_f=\\dfrac{q_1\\,b}{2}':k.s===2?'T\\,e=F_f\\,h\\ \\Rightarrow\\ e=\\dfrac{b^2\\,t\\,h^2}{4\\,I}=\\dfrac{3\\,b^2}{h+6\\,b}'
        :'\\tau_{taglio}=\\dfrac{T\\,S}{I\\,t}=9{,}7\\ \\mathrm{MPa},\\qquad \\tau_{torsione}=\\dfrac{M_t\\,t}{I_t}=100\\ \\mathrm{MPa}'); }; } };

// ------------------------------------------------------------------ 2.7 imperfezioni e Southwell
const southwell={ name:'L’asta reale non è mai diritta', ref:'fig. 2.59 · eq. (2.52)–(2.53)', mag:'×40', cam:{dir:[.3,.1,1],t:[.2,.1,0],w:1.5,h:2.6}, floor:-2.3,
  steps:['Una curvatura che c’è già|L’asta di Eulero è un’idea: quella reale ha sempre una piccola curvatura, qui 1,2 mm su 1200. Si inflette fin dal primo newton.',
    'La freccia si amplifica|Il fattore 1/(1 − P/Pcr) vale 1,25 a un quinto del carico critico, 2 a metà, 10 al 90 %. Il carico critico resta il limite, ma ci si arriva gradualmente.',
    'La tensione aggiunta|Il puntone dell’esercizio 2.7 a 12 kN ha una freccia di 3,2 mm. La flessione aggiunge quasi il 50 % alla compressione.',
    'Misurare Pcr senza rompere|Southwell riporta Δ/P in funzione di Δ: i punti si allineano su una retta di pendenza 1/Pcr. Bastano carichi molto inferiori al critico.'],
  slider:{lab:'P/P_{cr}',min:0,max:.96,val:.3,step:.005,d:3},
  make(k){ const L=4, d=new Def(new THREE.CylinderGeometry(.06,.06,L,20,60),M.str({metalness:.8})); k.add(d.mesh); const pm=M.dark(); sh(k.add(new THREE.Mesh(bx(1,.25,.9,1,1,1,0,-2.2,0),pm))); const top=sh(k.add(new THREE.Mesh(bx(.9,.2,.8),pm)));
    for(const y of[-2,2]) k.add(new THREE.Mesh(new THREE.SphereGeometry(.1,20,12).translate(0,y,0),M.steel())); const P=k.arrow(C.force,.05), ax=k.add(line([V(0,-2,.1),V(0,2,.1)],C.aid,.7,.06)), dl=k.add(line([V(),V()],C.tau,1));
    const lv=k.lab('',V(),{c:'v',dx:110,dy:-10}), lsg=k.lab('',V(0,-1.2,0),{c:'v',dx:130,dy:20}), G=k.plot({x:[0,1],y:[0,12],xl:'P / Pcr',yl:'δ / δ₀'}); let ls=-1;
    const D=[[.18,1.8],[.29,1.93],[.5,2.5],[.8,3.2],[1.47,4.9]];
    return ()=>{ if(ls!==k.s){ ls=k.s; k.setP([.1,.5,.625,.75][k.s]); } const r=k.p, am=1/(1-r), dm=1.2*am, y=dm/1000*40, Pn=r*19213, sm=Pn/134.3+Pn*dm*15/13674;
      d.warp((p,o,c)=>{ const t=(p.y+2)/4, w=Math.sin(PI*t); o.x=p.x+y*w; sig(c,-(Pn/134.3+Pn*dm*15/13674*w*p.x/.06)/435); }); top.position.set(0,2.2,0); P.set(V(0,2.6+.8*r,0),V(0,2.32,0));
      setLine(dl,[V(0,0,.1),V(y,0,.1)]); lv.pos.set(y,0,.1); lv.set(`\\delta=${fmt(dm,2)}\\ \\mathrm{mm}`);
      lsg.a=0; lsg.set(`\\sigma_{max}=\\dfrac{P}{A}+\\dfrac{P\\,\\delta\\,y_{max}}{I}=${fmt(Pn/134.3,1)}+${fmt(Pn*dm*15/13674,1)}=${fmt(sm,1)}\\ \\mathrm{MPa}`); lsg.el.className='lb '+(sm>435?'r':'v');
      if(k.s<3){ G.o.x=[0,1]; G.o.y=[0,12]; G.o.xl='P / Pcr'; G.o.yl='δ / δ₀'; G.clear().axes([.2,.5,.9],[1,2,5,10],v=>txt(v,1)).f(x=>1/(1-x),0,.93,C.cyan,2.5).vl(1,C.ten,'').t(.98,11,'Pcr',C.ten,'right',-4,0).dot(r,Math.min(12,am),C.tau); }
      else { G.o.x=[0,1.6]; G.o.y=[0,5.5]; G.o.xl='Δ [mm]'; G.o.yl='Δ/P [mm/kN]'; G.clear().axes([.4,.8,1.2,1.6],[1,2,3,4,5],v=>txt(v,1)).path([[0,1.283],[1.6,1.283+2.444*1.6]],C.cyan,2); D.forEach(p=>G.dot(p[0],p[1],C.tau,4)); G.t(.75,3.2,'pendenza 1/Pcr → Pcr = 409 N',C.cyan,'left',8,14).t(0,1.283,'δ₀/Pcr',C.aid,'left',6,-8); }
      k.F(k.s<3?tx`\delta=\dfrac{\delta_0}{1-P/P_{cr}}`:tx`\dfrac{\Delta}{P}=\dfrac{1}{P_{cr}}\,\Delta+\dfrac{\delta_0}{P_{cr}}`,{sub:[tx`E\,I\,(y-y_0)''=-P\,y`,`\\text{fattore }\\dfrac{1}{1-P/P_{cr}}=${fmt(am,2)}`,`\\sigma_{max}=\\dfrac{P}{A}+\\dfrac{P\\,\\delta\\,y_{max}}{I}=${fmt(Pn/134.3,1)}+${fmt(Pn*dm*15/13674,1)}=${fmt(sm,1)}\\ \\mathrm{MPa}`,tx`\Delta=\delta-\delta_0:\ \text{la parte che si misura}`][k.s],gauge:k.s===2?{v:sm,max:435,d:1,lab:tx`\sigma_{max}`}:null}); }; } };

// ------------------------------------------------------------------ 2.8 modulo tangente
const tangente={ name:'Da dove viene la parabola di Johnson', ref:'fig. 2.60 · eq. (2.54)–(2.55)', cam:{dir:[.25,.1,1],t:[.9,.2,0],w:2.3,h:2.2}, floor:-2.1,
  steps:['La pendenza locale|Oltre il limite di proporzionalità il materiale si oppone meno a un piccolo incremento. La pendenza della curva in quel punto è il modulo tangente Et, minore di E.',
    'L’idea di Engesser|Nel 1889 propone di usare la formula di Eulero con Et al posto di E, calcolato proprio alla tensione critica che si sta cercando.',
    'Nasce la parabola|Se Et vale E fino a Re/2 e poi cala fino ad annullarsi a Re, si ottiene esattamente la parabola di Johnson: non è una curva di comodo.',
    'Un esempio|Asta in 2024-T4 con snellezza 50: σcr = 233 MPa. Eulero darebbe 289 MPa, il 24 % in più, dalla parte non cautelativa.'],
  slider:{lab:'\\lambda',min:15,max:100,val:50,step:1},
  make(k){ const E=73100,Re=324,l0=PI*Math.sqrt(2*E/Re), d=new Def(new THREE.CylinderGeometry(.16,.16,1,28,40),M.str({metalness:.8})); k.add(d.mesh); const pm=M.dark(); sh(k.add(new THREE.Mesh(bx(1,.2,.9,1,1,1,-.6,-2,0),pm))); const top=sh(k.add(new THREE.Mesh(bx(.8,.18,.7),pm))), P=k.arrow(C.force,.05);
    // curva σ–ε del materiale ideale di Johnson, disegnata nella scena accanto all’asta
    const X0=.9,Y0=-1.6,sx=2.2/.012,sy=3/Re, eps=s=>s<=.5?s*Re/E:Re/(2*E)+Re/(4*E)*Math.log(s/(1-s)), cp=[]; for(let i=0;i<=120;i++){ const s=.985*i/120; cp.push(V(X0+eps(s)*sx,Y0+s*Re*sy,0)); }
    k.add(line(cp,C.cyan,1)); k.add(line([V(X0,Y0+3.2,0),V(X0,Y0,0),V(X0+2.5,Y0,0)],C.aid,.8)); const tg=k.add(line([V(),V()],C.tau,1)), el=k.add(line([V(X0,Y0,0),V(X0+Re/E*.75*sx,Y0+Re*.75*sy,0)],C.aid,.7,.07)), pt=dot(k,C.tau,.06);
    const lt=k.lab('',V(),{c:'v',dx:90,dy:30}), l1=k.lab('\\sigma',V(X0,Y0+3.2,0),{c:'s',dx:-14}), l2=k.lab('\\varepsilon',V(X0+2.5,Y0,0),{c:'s',dy:16}), l3=k.lab('E',V(X0+Re/E*.6*sx,Y0+Re*.6*sy,0),{c:'s',dx:-16});
    const sc=x=>x<=l0?Re*(1-Re*x*x/(4*PI*PI*E)):PI*PI*E/(x*x), G=k.plot({x:[0,100],y:[0,350],xl:'snellezza λ',yl:'σcr [MPa]'});
    return ()=>{ const lam=k.p, s=sc(lam), r=s/Re, et=r>.5?4*r*(1-r):1, H=lam/100*3.6; d.warp((p,o,c)=>{ o.set(p.x-.6,-1.9+H*(p.y+.5),p.z); sig(c,-r*.9); }); top.position.set(-.6,-1.9+H+.09,0); P.set(V(-.6,-1.9+H+.9,0),V(-.6,-1.9+H+.2,0));
      const px=X0+eps(Math.min(r,.985))*sx, py=Y0+s*sy, m=E*et*sy/sx, dx=.5/Math.hypot(1,m); pt.position.set(px,py,0); setLine(tg,[V(px-dx,py-dx*m,0),V(px+dx,py+dx*m,0)]);
      lt.pos.set(px,py,0); lt.set(`\\sigma_{cr}=${fmt(s,1)}\\ \\mathrm{MPa}\\qquad \\dfrac{E_t}{E}=${fmt(et,2)}`);
      const red=[]; for(let i=1;i<60;i++){ const q=.5+.49*i/60, e2=4*q*(1-q), er=4*e2/Math.pow(1+Math.sqrt(e2),2); red.push([PI*Math.sqrt(er*E/(q*Re)),q*Re]); }
      G.clear().axes([20,40,60,80,100],[100,200,300]).f(x=>PI*PI*E/(x*x),l0,100,C.cyan,2.2).f(x=>PI*PI*E/(x*x),46,l0,C.cyan,1,[3,3]).f(x=>Re*(1-Re*x*x/(4*PI*PI*E)),0,l0,C.tau,2.4).path(red,C.aid,1.2,[5,3]).hl(Re/2,C.aid,'Rp0,2 / 2')
        .t(88,PI*PI*E/7744,'Eulero (E)',C.cyan,'right',0,-12).t(8,300,'modulo tangente = Johnson',C.tau,'left',0,26).dot(lam,s,C.tau); if(lam<l0&&lam>46) G.dot(lam,PI*PI*E/(lam*lam),C.cyan,3.5);
      k.F([tx`E_t=\dfrac{d\sigma}{d\varepsilon}`,tx`\sigma_{cr}=\dfrac{\pi^2\,E_t(\sigma_{cr})}{\lambda^2}`,tx`E_t=4\,E\,\dfrac{\sigma_{cr}}{R_e}\Big(1-\dfrac{\sigma_{cr}}{R_e}\Big)`,tx`\sigma_{cr}=R_e\Big[1-\dfrac{R_e\,\lambda^2}{4\pi^2E}\Big]`][k.s],{sub:['','',tx`\text{per }R_e/2\le\sigma_{cr}\le R_e`,tx`=324\,\Big[1-\dfrac{324\cdot50^2}{4\pi^2\cdot73\,100}\Big]=233{,}1\ \mathrm{MPa}`][k.s]}); }; } };

// ------------------------------------------------------------------ 2.9 flessione deviata
const deviata={ name:'Il corrente a Z', ref:'fig. 2.66 · eq. (2.63)', mag:'(molto)', cam:{dir:[1,.35,.6],t:[.3,-.1,.1],w:2.3,h:1.6},
  steps:['Una sezione senza simmetria|Corrente a Z, anima 40 mm, ali 20 mm, spessore 2 mm. Non ha assi di simmetria: il prodotto d’inerzia Ixy non è nullo.',
    'Spinto in basso, va anche di lato|Il momento agisce attorno a x, ma l’asse neutro non è orizzontale: è inclinato di 56,3°. La sezione ruota attorno a quello e il corrente scappa di fianco.',
    'Le tensioni vere|161 MPa all’attacco dell’ala superiore, −80 alla sua estremità. La formula di Navier semplice avrebbe dato 70 MPa su tutta l’ala: 2,3 volte meno.',
    'Il rivestimento lo trattiene|Nel semiguscio il corrente è rivettato alla pelle, che gli impedisce di spostarsi di lato. L’asse neutro torna orizzontale e Navier vale di nuovo.'],
  make(k){ const L=3.6,sc=.04,h=1.6,b=.8,t=.08, geo=merge([bx(L,h,t,36,8,1),bx(L,t,b,36,1,4,0,h/2,b/2),bx(L,t,b,36,1,4,0,-h/2,-b/2)]), d=new Def(geo,M.str({map:gridTex(18,2)})); k.add(d.mesh); k.add(wall(-L/2-.2,2.6,2.6));
    const skin=new Def(bx(L,.04,2.6,36,1,1,0,h/2+t/2+.02,.3),M.str({metalness:.35,roughness:.45,transparent:true,opacity:.5})), hd=new THREE.InstancedMesh(rivetGeo({r:.03,grip:.05,head:'tonda',f:1}),rivMat(),18), m4=new THREE.Matrix4(), na=k.add(line([V(),V()],0xffffff,1,.07)), P=k.arrow(C.force,.05); k.add(skin.mesh,hd); hd.frustumCulled=false;
    const l1=k.lab('+161',V(),{c:'r',dx:-60,dy:-30}), l2=k.lab('-80',V(),{c:'v',dx:90,dy:-40}), ln=k.lab('',V(),{c:'n',dx:70,dy:40});
    return ()=>{ const a=ez(k.ph(1)), c=ez(k.ph(3)), dn=.35*a, lat=.52*a*(1-c), q=ez(k.ph(2));
      d.warp((p,o,cc)=>{ const s=(p.x+L/2)/L, f=(3*s*s-s*s*s)/2, x=p.z/sc, y=p.y/sc; o.set(p.x,p.y-dn*f,p.z+lat*f); sig(cc,a*(1-s)*lerp((-12.054*x+8.036*y)/161,70.3*y/20/161,c)); });
      const sk=k.s===3&&c>.02, ff=x=>{ const s=(x+L/2)/L; return dn*(3*s*s-s*s*s)/2; }; skin.mesh.visible=hd.visible=sk; if(sk){ skin.mesh.material.opacity=.5*c; skin.warp((p,o,cc)=>{ o.y=p.y-ff(p.x)+(1-c)*.6; cc.set(C.alu); }); for(let i=0;i<18;i++){ const x=-L/2+.12+i*(L-.24)/17; hd.setMatrixAt(i,m4.makeTranslation(x,h/2+t/2+.045-ff(x)+(1-c)*.6,b*.5)); } hd.instanceMatrix.needsUpdate=true; } const an=lerp(56.3,0,c)*rad, tip=V(L/2+.02,-dn,lat); setLine(na,[tip.clone().add(V(0,-Math.sin(an),-Math.cos(an)).multiplyScalar(1.1)),tip.clone().add(V(0,Math.sin(an),Math.cos(an)).multiplyScalar(1.1))]); na.visible=k.s>=1;
      P.set(tip.clone().add(V(0,h/2+1,0)),tip.clone().add(V(0,h/2+.1,0)),a); l1.pos.set(-L/2,h/2,0); l2.pos.set(-L/2,h/2,b); l1.a=l2.a=q*(1-c); ln.pos.copy(tip).add(V(0,-.9*Math.sin(an),-.9*Math.cos(an))); ln.a=k.s>=1?1:0; ln.set(`\\alpha=${fmt(lerp(56.3,0,c),1)}^\\circ`);
      k.F([tx`I_{xy}=\int_A x\,y\,dA\ne0`,tx`\tan\alpha=\dfrac{I_{xy}}{I_{yy}}`,tx`\sigma=\dfrac{M_x\,(I_{yy}\,y-I_{xy}\,x)}{I_{xx}\,I_{yy}-I_{xy}^2}`,tx`\sigma=\dfrac{M_x\,y}{I_{xx}}=70{,}3\ \mathrm{MPa}`][k.s],{sub:[tx`I_{xx}=42\,667,\quad I_{yy}=10\,667,\quad I_{xy}=16\,000\ \mathrm{mm^4}`,tx`=\dfrac{16\,000}{10\,667}\ \Rightarrow\ \alpha=56{,}3^\circ`,tx`=-12{,}054\,x+8{,}036\,y\quad(x,y\text{ in mm})`,tx`\text{il rivestimento fornisce }M_y=\dfrac{M_x\,I_{xy}}{I_{xx}}`][k.s]}); }; } };

// ------------------------------------------------------------------ 2.10 Goodman e Miner
const miner={ name:'Quanti voli dura un’ala', ref:'fig. 2.73 · eq. (2.65)–(2.66)', mag:'(molto)', cam:{dir:[.45,.3,1],t:[2.2,.3,0],w:3.9,h:1.75},
  steps:['La tensione media conta|A pari ampiezza, un ciclo attorno a una media di trazione è più dannoso. Goodman lo traduce nel ciclo alternato equivalente, con ampiezza σa0 più grande.',
    'Ogni ciclo consuma vita|Palmgren e Miner: un ciclo di ampiezza σi consuma la frazione 1/Ni della vita. Le frazioni si sommano come in un serbatoio che si riempie: a D = 1 si rompe.',
    'Che cosa riempie il serbatoio|In un volo tipico il 94,5 % del danno viene dal ciclo terra–aria–terra, che è uno solo. Le trenta raffiche deboli pesano meno dello 0,5 %.',
    'Quanti voli|Il danno per volo è 3,29·10⁻⁶: vita media di circa 304 000 voli. I dati di fatica sono dispersi: con un fattore 3 la vita sicura scende a circa 100 000.'],
  make(k){ const L=5, d=wingDef(L,1.7,.8,.15); k.add(d.mesh); k.add(fuselage(.85,3.2,-.7,-.1));
    const fr=[.945,.022,.028,.005], cs=[C.ten,C.tau,C.cyan,C.aid], seg=fr.map((f,i)=>k.add(new THREE.Mesh(bx(.36,1,.36).translate(0,.5,0),M.flat(cs[i],.9)))); k.add(ghost(bx(.4,2.2,.4,1,1,1,4.6,-.25+1.1-1.1,1.6).translate(0,1.1-.25,0),.9));
    const lD=k.lab('',V(4.6,1.95,1.6),{c:'v',dy:-28}), lg=k.lab('~terra–aria–terra: 94,5 %',V(4.8,.4,1.6),{c:'n',dx:100}), G=k.plot({x:[0,500],y:[0,90],xl:'σm [MPa]',yl:'σa [MPa]'});
    return ()=>{ const n=1+.6*Math.sin(k.T*2.4)*(.5+.5*Math.sin(k.T*.5)); d.warp((p,o,c)=>{ const t=p.x/L, cx=lerp(1.7,.8,t); o.set(p.x,p.y+.3*n*t*t*1.6,p.z); sig(c,-(p.y/cx-.02)/.075*n*(1-t)*(1-t)*.8); });
      const voli=k.s<1?0:k.s===1?2e4*k.u:k.s===2?2e4+8e4*k.u:1e5+204000*ez(k.u), D=voli*3.29e-6; let y=-.25; seg.forEach((m,i)=>{ const hh=2.2*D*fr[i]; m.scale.y=Math.max(.0001,hh); m.position.set(4.6,y,1.6); y+=hh; m.visible=k.s>=1; });
      lD.a=k.s>=1?1:0; lD.set(`${fmt(voli,0)}\\ \\text{voli}`); lD.el.className='lb '+(D>=.999?'r':'v'); lg.a=k.s>=2?1:0;
      G.clear().axes([100,200,300,400,469],[20,40,60,80]).path([[0,70.8],[469,0]],C.ten,2).path([[0,49.4],[469,0]],C.tau,2).dot(48.5,63.5,C.ten).t(48.5,63.5,'terra–aria–terra',C.ten).dot(70,42,C.tau).t(70,42,'raffica ±0,6',C.tau).dot(0,70.8,C.ten,3.5).dot(0,49.4,C.tau,3.5).t(0,70.8,'70,8',C.ten,'left',6,-4).t(0,49.4,'49,4',C.tau,'left',6,12).t(469,0,'Rm',C.aid,'right',-4,-6);
      k.F([tx`\sigma_{a0}=\dfrac{\sigma_a}{1-\sigma_m/R_m}`,tx`D=\sum_i\dfrac{n_i}{N_i}=1`,tx`D_1=\sum_i\dfrac{n_i}{N_i}=3{,}29\cdot10^{-6}`,tx`N_{medio}=\dfrac{1}{D_1}\approx304\,000`][k.s],{sub:[tx`=\dfrac{63{,}5}{1-48{,}5/469}=70{,}8\ \mathrm{MPa}`,tx`\text{curva di progetto: }N=10^7\Big(\dfrac{30}{\sigma_{a0}}\Big)^4`,tx`\dfrac{1}{3{,}22\cdot10^5}+\dfrac{0{,}1}{1{,}36\cdot10^6}+\dfrac{2}{2{,}18\cdot10^7}+\dfrac{30}{1{,}77\cdot10^9}`,tx`\text{vita sicura}\approx\dfrac{304\,000}{3}\approx100\,000\text{ voli}`][k.s],gauge:k.s>=1?{v:D,max:1,d:2,lab:'D',u:' '}:null}); }; } };

// ------------------------------------------------------------------ 2.11 meccanica della frattura
const paris={ name:'Quando la cricca c’è già', ref:'fig. 2.74 · eq. (2.67)–(2.70)', mag:'!apertura della cricca ingrandita', cam:{dir:[.15,.9,1],t:[0,0,1.25],w:2.6,h:1.75}, floor:-1,
  steps:['La cricca più piccola visibile|Una cricca esce da un foro di rivetto nel rivestimento inferiore dell’ala. Con le correnti indotte si trova da a₀ = 1,27 mm in su: è da qui che parte il conto.',
    'La legge di Paris|A ogni ciclo la cricca avanza di una quantità che dipende solo da ΔK. Finché è piccola avanza pochissimo: passa così quasi tutta la vita.',
    'Quando si vede a occhio|A 10 mm sono passati 7032 voli su 7882: ne restano 850. La crescita accelera, perché K cresce con la lunghezza della cricca.',
    'La cricca critica|Quando K raggiunge la tenacità a frattura Kc la lamiera cede di schianto. Accade a 59 mm.'],
  slider:{lab:'N',min:0,max:7882,val:0,step:2,unit:'voli'},
  make(k){ const W=2.4,Z=3.35, d=new Def(splitPlane(W,Z,48,120,-.35),M.str({metalness:.5,roughness:.5})); k.add(d.mesh); sh(k.add(new THREE.Mesh(merge([bx(2*W,.05,.36,1,1,1,0,-.05,0,.01),bx(2*W,.36,.05,1,1,1,0,-.24,-.15,.01)]),M.primer())));
    const xs=[]; for(let i=-6;i<=6;i++) if(i) xs.push(i*.36); const hd=new THREE.InstancedMesh(rivetGeo({r:.05,grip:.1,head:'tonda',f:1}),rivMat(),xs.length), m4=new THREE.Matrix4(); xs.forEach((x,i)=>hd.setMatrixAt(i,m4.makeTranslation(x,0,0))); hd.castShadow=true; k.add(hd); const hole=k.add(new THREE.Mesh(new THREE.CircleGeometry(.062,32).rotateX(-PI/2).translate(0,.006,0),M.flat(0x0a0d10)));
    const A=[.4,1.5,2.6].flatMap(z=>[k.arrow(C.force,.035),k.arrow(C.force,.035)]), lv=k.lab('',V(),{c:'v',dx:30,dy:-56}), G=k.plot({x:[0,8000],y:[0,62],xl:'voli N',yl:'a [mm]'}); let ls=-1;
    const aN=N=>1/(1/1.27-9.775e-5*Math.min(N,7882)), sc=.05;
    return ()=>{ if(ls!==k.s){ ls=k.s; if(k.s!==1) k.setP([0,0,7032,7882][k.s]); } if(k.s===1&&k.u<1) k.setP(Math.round(4000*ez(k.u))); const N=k.p, a=Math.min(59,aN(N)), K=1.12*112*Math.sqrt(PI*a), tip=.05+a*sc, br=a>=58.9?ez(sub(k.s===3?k.u:1,.3,.8)):0, pul=.7+.3*Math.sin(k.T*5);
      d.warp((p,o,c)=>{ const rho=Math.hypot(p.x,p.z-tip); let s=.32+.62*Math.sqrt(tip/(rho+.05))*Math.exp(-rho/.55); if(p.z<tip&&p.z>-.05&&Math.abs(p.x)<.3) s*=clamp(Math.abs(p.x)/.3+.05); sig(c,br?0:s*pul); const op=p.z<tip&&p.z>0?.008+.05*Math.sqrt(Math.max(0,tip-p.z))*pul:0;
        o.x=p.x+Math.sign(p.x||1)*(op+br*.5)+(br?.05*nz(p.z*4)*Math.exp(-Math.abs(p.x)/.08):0); });
      hole.visible=!br; A.forEach((r,i)=>{ const z=[.4,1.5,2.6][i>>1], sg=i&1?1:-1, x=sg*(W+br*.5); r.set(V(x,0,z),V(x+sg*(.3+.3*pul*(1-br)),0,z)); });
      lv.pos.set(0,0,tip); lv.set(`a=${fmt(a,2)}\\ \\mathrm{mm}\\qquad \\dfrac{da}{dN}=${a>20?fmt(4e-14*K**4,3):fmt(4e-14*K**4*1000,2)+'\\cdot10^{-3}'}\\ \\mathrm{mm/volo}`); lv.el.className='lb '+(K>=1700?'r':'v');
      G.clear().axes([2000,4000,6000,8000],[10,20,40,59]).f(aN,0,7882,C.cyan,2.4,null,200).hl(59,C.ten,'cricca critica ac = 59 mm').hl(10,C.tau,'visibile a occhio (10 mm)').vl(7032,C.aid,'').t(7032,3,'7032',C.aid,'right',-4,0).dot(N,a,K>=1700?C.ten:C.tau);
      k.F(k.s===0?'K=\\alpha\\,\\sigma\\sqrt{\\pi\\,a}':k.s===1?'\\dfrac{da}{dN}=C\\,(\\Delta K)^n':k.s===2?'N=\\dfrac{1}{C\\,(\\alpha\\,\\Delta\\sigma)^4\\,\\pi^2}\\Big(\\dfrac{1}{a_0}-\\dfrac{1}{a_1}\\Big)'
        :'a_c=\\dfrac1\\pi\\Big(\\dfrac{K_c}{\\alpha\\,\\sigma_{max}}\\Big)^2=\\dfrac1\\pi\\Big(\\dfrac{1708}{1{,}12\\cdot112}\\Big)^2=59\\ \\mathrm{mm}',{sub:['\\alpha=1{,}12\\ \\text{per una cricca di bordo}','\\Delta K=\\alpha\\,\\Delta\\sigma\\sqrt{\\pi\\,a},\\quad n=4','n=4,\\quad a_0=1{,}27,\\ a_1=10\\ \\mathrm{mm}\\ \\Rightarrow\\ N=7032',''][k.s],gauge:{v:K,max:1708,d:0,lab:'K',u:'N/mm¹·⁵'}}); }; } };

export const X=[
  {id:'mohr',lvl:1,sec:'2.1',tag:'App. 2.1',name:'Tensioni su un piano qualsiasi e cerchio di Mohr',short:'Cerchio di Mohr',views:[mohr]},
  {id:'estensimetri',lvl:1,sec:'2.2',tag:'App. 2.2',name:'Deformazioni, legame elastico ed estensimetri',short:'Legame elastico',views:[gmod,rosetta]},
  {id:'elastica',lvl:1,sec:'2.5',tag:'App. 2.3',name:'La linea elastica',short:'Linea elastica',views:[elastica]},
  {id:'membrana',lvl:1,sec:'2.6',tag:'App. 2.4',name:'Perché la torsione «vede» lo spessore',short:'Membrana di Prandtl',views:[membrana]},
  {id:'ingobbamento',lvl:1,sec:'2.6',tag:'App. 2.5',name:'Ingobbamento impedito',short:'Ingobbamento impedito',views:[ingobb]},
  {id:'centrotaglio',lvl:1,sec:'2.7',tag:'App. 2.6',name:'Flusso di taglio e centro di taglio',short:'Centro di taglio',views:[ctaglio]},
  {id:'southwell',lvl:1,sec:'2.8',tag:'App. 2.7',name:'Amplificazione e metodo di Southwell',short:'Southwell',views:[southwell]},
  {id:'tangente',lvl:1,sec:'2.8',tag:'App. 2.8',name:'Il modulo tangente',short:'Modulo tangente',views:[tangente]},
  {id:'deviata',lvl:1,sec:'2.9',tag:'App. 2.9',name:'La flessione deviata',short:'Flessione deviata',views:[deviata]},
  {id:'miner',lvl:1,sec:'2.10',tag:'App. 2.10',name:'Tensione media e regola di Miner',short:'Goodman e Miner',views:[miner]},
  {id:'paris',lvl:1,sec:'2.10',tag:'App. 2.11',name:'Fattore di intensità e legge di Paris',short:'Legge di Paris',views:[paris]},
];
