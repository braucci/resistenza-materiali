// taglio.js — § 2.4 rifatto: che cos'è il taglio, taglio singolo e doppio, come cedono i bulloni e i rivetti.
// I modi di cedimento seguono le figure 2.18, 5.24 e 5.25 del testo.
import { THREE, C, V, M, Def, Flow, Dim, clamp, ez, sub, lerp, nz, fmt, txt, sig, tauC, bx, merge, prof, prism, line, setLine, sh, fade } from './core.js';
import { slab, halfHole, halfRing, cutPlate, rivetGeo, rivetProfile, rivMat, hexGeo, threadGeo, bolt } from './parts.js';
const R=String.raw, PI=Math.PI, H=PI/2, col=new THREE.Color(), red=new THREE.Color(0xff2a2a);
const disc=(r,c=C.area,op=.95)=>new THREE.Mesh(new THREE.CircleGeometry(r,40).rotateX(-H),M.flat(c,op));

// ------------------------------------------------------------------ che cos'è il taglio
const cesoia={ name:'La cesoia', ref:'fig. 2.14 · eq. (2.5), (2.22)', mag:'(molto)', floor:-1.75, cam:{dir:[.5,.28,1],t:[0,.05,0],w:2.7,h:2.05},
  cams:{1:{dir:[.75,.3,1],t:[.4,.05,0],w:3,h:2.05},2:{dir:[.22,.14,1],t:[0,.0,1],w:1.7,h:1.25},3:{dir:[.3,.2,1],t:[0,-.02,0],w:2.7,h:2.05}},
  steps:['Due forze quasi affacciate|Le lame di una cesoia spingono la barra con due forze T uguali e opposte, contenute nel piano della sezione e vicinissime fra loro. Una parte tende a scorrere sull’altra.',
    'La sezione che resiste|Separiamo i due tronchi fra le lame. Ciascuno resta in equilibrio solo se la sezione gli trasmette tutta la T: lo fa con tensioni tangenziali τ, parallele alla forza e distribuite sull’area A.',
    'Lo scorrimento|Un cubetto a cavallo della sezione non si allunga: diventa un rombo. L’angolo retto varia di γ, proporzionale alla τ finché il materiale resta elastico. Le τ agiscono sempre a coppie, su facce fra loro perpendicolari.',
    'Il braccio e|Allontaniamo le lame: le due forze formano una coppia T·e che flette la barra, e alle τ si aggiungono le σ. Il taglio è «semplice» solo se e è piccolo rispetto alla sezione, come in un rivetto fra lamiere sottili.',
    'La rottura|Quando la τ media raggiunge la τR del materiale i due tronchi si separano di netto, lungo una superficie piana e parallela alla forza, lucidata dallo strisciamento.'],
  slider:{lab:'e/h',min:.04,max:1.2,val:.04,step:.02,d:2},
  make(k){ const h=.8, mk=x=>{ const d=new Def(bx(2,h,h,26,6,4,x,0,0,.006),M.str({roughness:.5})); k.add(d.mesh); return d; }, A=mk(-1), B=mk(1);
    const bl=new THREE.Shape(); bl.moveTo(0,0); bl.lineTo(.95,.24); bl.lineTo(.95,.95); bl.lineTo(0,.95); bl.closePath(); const bg=new THREE.ExtrudeGeometry(bl,{depth:1.5,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:1}).translate(0,0,-.75);
    const up=k.mesh(bg,M.steel({color:0x9aa6b1})), dn=k.mesh(bg.clone().rotateZ(PI),M.steel({color:0x9aa6b1}));
    const tu=k.arrow(C.force,.055), td=k.arrow(C.force,.055), lu=k.lab('T',V(),{c:'s',dx:20}), ld=k.lab('T',V(),{c:'s',dx:20});
    const fa=k.add(new THREE.Mesh(new THREE.PlaneGeometry(h*.98,h*.98).rotateY(H),M.flat(C.area,.8))), ta=k.arrows(9,C.tau,.026), tb=k.arrows(9,C.tau,.026), lA=k.lab('A',V(),{c:'s',dx:-4,dy:-30});
    const cb=new Def(bx(1,1,.45,8,8,1,0,0,0,.01),M.str({roughness:.5})), cg=k.add(new THREE.Group()); cg.add(cb.mesh); const ct=k.arrows(4,C.tau,.05), gl=k.add(line([V(),V()],C.def,1)), gh=k.add(line([V(),V()],C.aid,.9,.05)), lg=k.lab(R`\gamma`,V(),{c:'s',dx:22,dy:4});
    const de=new Dim(k,'e',{dy:-16}); let ls=-1; const o=V();
    return ()=>{ if(ls!==k.s){ ls=k.s; k.setP(.04); } if(k.s===3&&k.u<.8) k.setP(+(.04+.96*ez(k.u/.8)).toFixed(2));
      const e=k.p*h, E=.1+e, on=ez(k.ph(0)*1.6), gap=k.s===1?.95*ez(k.u*2):0, br=k.s===4?ez(sub(k.u,.45,.62)):0, D=(k.s===4?.12+.3*ez(sub(k.u,0,.45)):.12)*on, fall=br*sub(k.u,.5,1), lv=on*(k.s===4?1:.75), bm=clamp(k.p*1.1);
      const w=(p,q,c)=>{ const x=p.x, t=clamp((x+E/2)/E), s=ez(t), sl=6*t*(1-t)/E*D; q.set(x+p.y*sl*.55*Math.min(1,e*2.5),p.y-D*s,p.z); tauC(c,lv*Math.min(1,4.4*s*(1-s)+.001)*(t>0&&t<1?1:0)); const m=Math.abs(x)<E*1.1?(-x/(E*.55))*Math.exp(-Math.pow(x/(E*.9),4)):0, sg=m*p.y/(h/2)*bm*on; if(Math.abs(sg)>.12){ c.lerp(col.set(sg>0?C.ten:C.com),clamp(Math.abs(sg)*1.1)); } };
      A.warp(w); B.warp((p,q,c)=>{ w(p,q,c); q.x+=gap+br*.03; q.y-=fall*fall*1.05; if(br){ c.copy(col.set(C.alu)); } }); if(br) A.warp((p,q,c)=>{ w(p,q,c); c.copy(col.set(C.alu)); });
      B.mesh.rotation.z=-fall*.18; up.position.set(e/2+.02+gap,h/2-D-(br?.55*br:0),0); dn.position.set(-e/2-.02,-h/2,0);
      const L=.95; tu.set(V(e/2+.45+gap,h/2+.95+L-D-.5*br,0),V(e/2+.45+gap,h/2+.97-D-.5*br,0),on); td.set(V(-e/2-.45,-h/2-.95-L*.45,.1),V(-e/2-.45,-h/2-.5,.78),0); td.set(V(-e/2-.45,-h/2-1.3,.8),V(-e/2-.45,-h/2-.05,.8),on); lu.pos.copy(tu.A); ld.pos.copy(td.A);
      const q=k.s===1?ez(sub(k.u,.25,.6)):0; fa.visible=k.s===1; fa.material.opacity=.75*q; fa.position.set(.012,-D/2,0); lA.pos.set(0,h/2-D/2,-.3); lA.a=q;
      [-1,0,1].forEach((i)=>[-1,0,1].forEach((j)=>{ const n=(i+1)*3+j+1, y=i*.25-D/2, z=j*.25; ta[n].set(V(.03,y+.1,z),V(.03,y-.13,z),q); tb[n].set(V(gap-.03,y-.1,z),V(gap-.03,y+.13,z),q); }));
      const c=k.s===2?ez(k.u*2.2):0, g=.3*(k.s===2?ez(sub(k.u,.3,.75)):0); cg.visible=c>.02; cg.scale.setScalar(.2+.8*c); cg.position.set(0,.05,lerp(.3,1.35,c)); cb.warp((p,q2,cc)=>{ q2.y=p.y-g*p.x; tauC(cc,.25+g*2.4); });
      const P=(x,y,z=.26)=>V(x,.05+y-g*x,1.35+z), al=c>.95?1:0; ct[0].set(P(.62,.34),P(.62,-.38),al); ct[1].set(P(-.62,-.34),P(-.62,.38),al); ct[2].set(P(.36,.62),P(-.38,.62),al); ct[3].set(P(-.36,-.62),P(.38,-.62),al);
      setLine(gh,[V(-.5,-.45,1.61),V(.62,-.45,1.61)]); setLine(gl,[P(-.5,-.5),P(.62,-.5)]); gh.visible=gl.visible=al>0&&g>.02; lg.pos.copy(P(.7,-.45)); lg.a=al*clamp(g*6);
      for(const m of[A.mesh,B.mesh,up,dn]){ m.material.transparent=c>.02; m.material.opacity=1-.72*c; } const da=k.s===3?1:0; de.set(V(-e/2,-h/2-.0,.82),V(e/2,-h/2,.82),da*clamp(e*6));
      k.F([R`T\ \text{e}\ T\ \text{: uguali, opposte, quasi affacciate}`,R`\tau=\dfrac{T}{A}\le\tau_{amm}`,R`\tau=G\,\gamma`,R`M=T\,e\qquad\text{trascurabile solo se }e\ll h`,R`T_R=\tau_R\,A`][k.s],
        {links:[{T:tu.A},{T:tu.A,A:V(.02,h/2-.1,.3),tau:V(.03,-.1,.25)},{gamma:P(.72,-.4),tau:P(.62,.2)},{M:V(0,h/2-.1,.4),e:V(0,-h/2,.82)},{TR:tu.A,A:V(0,-.05,.4)}][k.s]}); }; } };

// gambo di un bullone diviso in tronchi nei piani di taglio: ys = quote dall'alto (sotto testa) al basso (sopra dado)
function shank(k,cx,d,ys,thr=true){ const b=bolt(d,ys[0]-ys[ys.length-1]), pc=[], mt=M.cad(); b.g.position.y=ys[0];
  for(let i=0;i<ys.length-1;i++){ const g=k.add(new THREE.Group()); g.position.x=cx; const n=new Def(new THREE.CylinderGeometry(d/2,d/2,ys[i]-ys[i+1],40,14).translate(0,(ys[i]+ys[i+1])/2,0),M.str({metalness:.75,roughness:.4})); g.add(n.mesh);
    const ft=disc(d/2*.99), fb=disc(d/2*.99); ft.position.y=ys[i]+.004; fb.position.y=ys[i+1]-.004; ft.visible=fb.visible=false; g.add(ft,fb); pc.push({g,n,ft,fb,y0:ys[i],y1:ys[i+1]}); }
  const top=new THREE.Group(), bot=new THREE.Group(); top.add(b.head,b.w1); bot.add(b.w2,b.nut); if(thr) bot.add(b.thr); top.position.y=bot.position.y=ys[0]; b.thr.scale.set(.995,1,.995); pc[0].g.add(top); pc[pc.length-1].g.add(bot); return pc; }

const singdop={ name:'Taglio singolo e doppio', ref:'fig. 2.15–2.16 · eq. (2.23)', mag:'(molto)', floor:-2, cam:{dir:[.25,.3,1],t:[-3.4,0,0],w:3.3,h:1.45},
  cams:{1:{dir:[.3,.34,1],t:[-3.4,0,0],w:2.6,h:1.75},2:{dir:[.25,.3,1],t:[3.4,0,0],w:3.3,h:1.6},3:{dir:[.3,.3,1],t:[3.4,0,0],w:2.8,h:2.15},4:{dir:[.1,.3,1],t:[0,-.05,0],w:7,h:1.9}},
  steps:['Taglio singolo: una sola strada|Due lamiere sovrapposte, viste in spaccato. Il carico T arriva dalla lamiera di sotto, sale lungo il gambo e passa a quella di sopra: attraversa una sola sezione, S, nel piano di contatto.',
    'Il gambo separato in S|Mezzo bullone riceve T dalla sua lamiera; per restare in equilibrio la sezione S deve restituirgli T. L’area che resiste è una volta A₁.',
    'Taglio doppio: la strada si divide|Nella forcella la lamiera centrale è stretta fra due bracci. Metà del carico passa sopra e metà sotto: le sezioni attraversate sono due, S₁ e S₂.',
    'Il gambo separato in S₁ e S₂|Il tronco centrale riceve T dalla lamiera e la scarica in due metà, T/2 per sezione; ogni tronco esterno riceve T/2 dal suo braccio. L’area che resiste è due volte A₁.',
    'Stesso bullone, capacità doppia|Con d = 10 mm e T = 10 kN il collegamento singolo supera i 100 MPa ammissibili, la forcella no; al singolo servirebbe d = 12 mm (88,4 MPa). Per questo attacchi ala–fusoliera, cerniere e carrello sono quasi sempre a forcella.'],
  slider:{lab:'T',min:2,max:18,val:10,step:.5,unit:'kN',d:1},
  make(k){ const d=.667, r=d/2, X1=-3.4, X2=3.4, t=.4, ta=.3, tl=.46, hole=[{x:0,r:r*1.01}];
    const s1=k.add(cutPlate(-1,2.3,1.1,t,hole)), s2=k.add(cutPlate(-2.3,1,1.1,t,hole,M.alu({color:0xa9b6c2}))); const lug=k.add(cutPlate(-1,2.3,1.1,tl,hole)), a1=k.add(cutPlate(-2.3,1,1.1,ta,hole,M.primer())), a2=k.add(cutPlate(-2.3,1,1.1,ta,hole,M.primer()));
    const S=shank(k,X1,d,[t,0,-t]), y1=tl/2, y2=tl/2+ta, D=shank(k,X2,d,[y2,y1,-y1,-y2]);
    const A=k.arrows(5,C.force,.055), fs=new Flow([V(X1-2.5,-t/2,.04),V(X1-.1,-t/2,.36),V(X1,0,.36),V(X1+.1,t/2,.36),V(X1+2.5,t/2,.04)],15,C.cyan,.05,false), f1=new Flow([V(X2-2.5,y1+ta/2,.04),V(X2-.1,y1+ta/2,.36),V(X2,y1,.36),V(X2+.1,.06,.36),V(X2+2.5,.06,.04)],15,C.cyan,.036,false), f2=new Flow([V(X2-2.5,-y1-ta/2,.04),V(X2-.1,-y1-ta/2,.36),V(X2,-y1,.36),V(X2+.1,-.06,.36),V(X2+2.5,-.06,.04)],15,C.cyan,.036,false); k.add(fs.o,f1.o,f2.o);
    const tt=k.arrows(30,C.tau,.024), pu=k.arrows(5,C.force,.045), LT=[0,1,2,3,4].map(()=>k.lab('T',V(),{c:'s',dy:-20})), LP=[0,1,2,3,4].map(()=>k.lab('T',V(),{c:'s',dy:-20})), LS=['S','S_1','S_2'].map(s=>k.lab(s,V(),{c:'n',dx:-96}));
    const v1=k.lab('',V(X1,-t-.75,0),{c:'v',dy:50,line:false}), v2=k.lab('',V(X2,-y2-.75,0),{c:'v',dy:50,line:false}), pts=[]; for(const [n,q] of[[1,0],[6,.6]]) for(let i=0;i<n;i++) pts.push([q*r*Math.cos(i*PI/3),q*r*Math.sin(i*PI/3)]);
    // τ su una faccia: gruppo di 7 frecce alla quota y, verso dx=±1
    const face=(j,x,y,dx,al)=>pts.forEach((p,i)=>tt[(j*7+i)%30]&&j*7+i<30&&tt[j*7+i].set(V(x+p[0]-.11*dx,y,p[1]),V(x+p[0]+.12*dx,y,p[1]),al));
    return ()=>{ const T=k.p*1000, tS=T/78.54, tD=tS/2, e1=k.s===1?ez(k.u*1.8):0, e3=k.s===3?ez(k.u*1.8):0, L=.3+T/18000*.75, sh1=.05*Math.min(1.6,tS/100), sh2=.05*tD/100;
      const vis1=k.s<2||k.s===4, vis2=k.s>=2; for(const o of[s1,s2,...S.map(q=>q.g)]) o.visible=vis1; for(const o of[lug,a1,a2,...D.map(q=>q.g)]) o.visible=vis2;
      s1.position.set(X1+sh1/2,t/2,0); s2.position.set(X1-sh1/2,-t/2,0); if(vis1) [s1,s2].forEach(o=>fade(o,1-.86*e1)); lug.position.set(X2+sh2/2,0,0); a1.position.set(X2-sh2/2,y1+ta/2,0); a2.position.set(X2-sh2/2,-y1-ta/2,0); if(vis2) [lug,a1,a2].forEach(o=>fade(o,1-.86*e3));
      S.forEach((q,i)=>{ q.g.position.y=(i?-1:1)*.42*e1; q.n.warp((p,o,c)=>{ o.x=p.x+sh1/2*Math.tanh(p.y/.05); tauC(c,Math.min(1,tS/110)*Math.exp(-Math.pow(p.y/.09,2))); }); q.fb.visible=i===0&&e1>.3; q.ft.visible=i===1&&e1>.3; q.fb.position.x=q.ft.position.x=0; });
      D.forEach((q,i)=>{ q.g.position.y=[1,0,-1][i]*.55*e3; q.n.warp((p,o,c)=>{ const w=Math.tanh((Math.abs(p.y)-y1)/.05); o.x=p.x-sh2/2*w; tauC(c,Math.min(1,tD/110)*Math.exp(-Math.pow((Math.abs(p.y)-y1)/.09,2))); }); q.fb.visible=i<2&&e3>.3; q.ft.visible=i>0&&e3>.3; });
      const a=vis1?1-e1:0, b=vis2?1-e3:0; A[0].set(V(X1+2.35,t/2,0),V(X1+2.35+L,t/2,0),a); A[1].set(V(X1-2.35,-t/2,0),V(X1-2.35-L,-t/2,0),a); A[2].set(V(X2+2.35,0,0),V(X2+2.35+L,0,0),b); A[3].set(V(X2-2.35,y1+ta/2,0),V(X2-2.35-L*.6,y1+ta/2,0),b); A[4].set(V(X2-2.35,-y1-ta/2,0),V(X2-2.35-L*.6,-y1-ta/2,0),b);
      A.forEach((q,i)=>{ LT[i].pos.copy(q.B); LT[i].a=q.o.visible?q.o.material.opacity:0; LT[i].set(i<3?'T':'T/2'); });
      fs.step(k.T*.9,1,k.s===0||k.s===4?.95:0); f1.step(k.T*.9,1,k.s===2||k.s===4?.95:0); f2.step(k.T*.9,1,k.s===2||k.s===4?.95:0);
      tt.forEach(q=>q.o.visible=false); pu.forEach(q=>q.o.visible=false); LP.forEach(l=>l.a=0); const P=(i,x,y,dir,s,al)=>{ const x0=x-dir*(r+.05), x1=x0-dir*(s==='T'?.85:.55); pu[i].set(V(x1,y,0),V(x0,y,0),al); LP[i].pos.set(x1,y,0); LP[i].set(s); LP[i].a=al; };
      if(e1>.4){ const y=.42*e1; face(0,X1,y-.02,-1,e1); face(1,X1,-y+.02,1,e1); P(0,X1,t/2+y,1,'T',e1); P(1,X1,-t/2-y,-1,'T',e1); }
      if(e3>.4){ const y=.55*e3; face(0,X2,y1+y-.02,1,e3); face(1,X2,y1+.02,-1,e3); face(2,X2,-y1-.02,-1,e3); face(3,X2,-y1-y+.02,1,e3); P(0,X2,y1+ta/2+y,-1,'T/2',e3); P(1,X2,0,1,'T',e3); P(2,X2,-y1-ta/2-y,-1,'T/2',e3); }
      LS[0].pos.set(X1-r,.0,.1); LS[0].a=k.s===0?1:0; LS[1].pos.set(X2-r,y1,.1); LS[2].pos.set(X2-r,-y1,.1); LS[1].a=LS[2].a=k.s===2?1:0;
      v1.a=v2.a=k.s===4?1:0; v1.set(R`\tau=\dfrac{T}{A_1}=${fmt(tS,1)}\ \mathrm{MPa}`); v2.set(R`\tau=\dfrac{T}{2A_1}=${fmt(tD,1)}\ \mathrm{MPa}`); v1.el.className='lb '+(tS>100?'r':'ok'); v2.el.className='lb '+(tD>100?'r':'ok');
      const g1={v:tS,max:100,d:1,lab:R`\tau_{\text{singolo}}`}, g2={v:tD,max:100,d:1,lab:R`\tau_{\text{doppio}}`};
      k.F([R`T_S=T`,R`\tau=\dfrac{T}{A_1}\qquad A_1=\dfrac{\pi\,d^2}{4}`,R`T_{S_1}=T_{S_2}=\dfrac{T}{2}`,R`\tau=\dfrac{T/2}{A_1}=\dfrac{T}{2\,A_1}`,R`\tau_{\text{doppio}}=\dfrac12\,\tau_{\text{singolo}}`][k.s],
        {sub:k.s===1?R`d=10\ \mathrm{mm}\ \Rightarrow\ A_1=78{,}54\ \mathrm{mm^2},\quad \tau=${fmt(tS,1)}\ \mathrm{MPa}`:k.s===3?R`\tau=\dfrac{${fmt(T,0)}}{2\cdot78{,}54}=${fmt(tD,1)}\ \mathrm{MPa}`:'',gauge:k.s===1?g1:k.s===3?g2:k.s===4?[g1,g2]:null,
         links:k.s===1?{T:()=>pu[0].A,A1:V(X1,-.42*e1,.2),tau:V(X1+.1,.4*e1,0)}:k.s===3?{T:()=>pu[1].A,A1:V(X2,-y1-.55*e3,.2),tau:V(X2,y1+.02,.1)}:null}); }; } };

// ================================================================== BULLONI: forcella da 40 kN del § 5.6.1 (1 unità = 15 mm)
const bTranc={ name:'Tranciamento del bullone', ref:'§ 5.6.1 · fig. 5.23 · eq. (5.35)–(5.37)', mag:'(molto)', floor:-2.1, cam:{dir:[.3,.3,1],t:[.05,0,0],w:3.6,h:1.65},
  cams:{2:{dir:[.15,.75,1],t:[0,.1,.15],w:2.5,h:1.25},3:{dir:[.3,.22,1],t:[.3,-.25,0],w:3.2,h:1.9}},
  steps:['Le due sezioni di taglio|Forcella in acciaio con perno d = 15 mm e F = 40 kN. La lamiera centrale tira a destra, i due bracci trattengono: il gambo lavora a taglio nei due piani di separazione.',
    'Come cede|Il gambo si deforma a gradini, poi si recide in tutte e due le sezioni: il tronco centrale se ne va con la lamiera, testa e dado restano nei bracci. Bracci e occhiello sono intatti: è il bullone il punto debole.',
    'τ uniforme o massima?|La teoria della trave (Jourawski) dà sul diametro una τ massima pari a 4/3 della media. In un gambo corto il materiale si plasticizza e la τ si uniforma: si usa la media. Con il 4/3 il diametro viene più grande del 15 %, ed è la scelta prudente per i perni.',
    'Il filetto fuori dal piano di taglio|Il piano di taglio deve cadere sul gambo liscio. Se cade sul filetto l’area è quella del nocciolo, più piccola, e i fondi dei filetti concentrano la tensione: la lunghezza del bullone si sceglie perché non accada.'],
  dur:[9,10,14,11], slider:{lab:'F',min:10,max:110,val:40,step:1,unit:'kN'},
  make(k){ const d=1,r=.5,ta=.333,tl=.667,y1=tl/2,y2=y1+ta,hole=[{x:0,r:r*1.01}], lug=k.add(cutPlate(-1,2.7,1.1,tl,hole,M.steel())), a1=k.add(cutPlate(-2.7,1,1.1,ta,hole,M.steel({color:0x707b86}))), a2=k.add(cutPlate(-2.7,1,1.1,ta,hole,M.steel({color:0x707b86})));
    const P=shank(k,0,d,[y2,y1,-y1,-y2]), A=k.arrows(3,C.force,.055), L=[k.lab('F',V(),{c:'s',dy:-20}),k.lab('F/2',V(),{c:'s',dy:-20}),k.lab('F/2',V(),{c:'s',dy:20})], ls=[k.lab('S_1',V(-r,y1,.15),{c:'n',dx:-120}),k.lab('S_2',V(-r,-y1,.15),{c:'n',dx:-120})];
    // due sezioni circolari ingrandite: a sinistra la τ della trave, a destra quella uniforme
    const DS=[-1.15,1.15].map(x=>{ const m=disc(.85,C.area,.35); m.position.set(x,0,0); k.add(m); const rg=k.add(line(Array.from({length:49},(_,i)=>V(x+.85*Math.cos(i/24*PI),0,.85*Math.sin(i/24*PI))),C.area,1)); const ar=k.arrows(11,C.tau,.026); return {m,rg,ar,x}; }), l4=[k.lab(R`\tau_{max}=\tfrac43\,\tau_m`,V(-1.15,0,.9),{c:'v',dy:44,line:false}),k.lab(R`\tau_m=\dfrac{F}{2A_1}`,V(1.15,0,.9),{c:'v',dy:44,line:false})];
    const tg=k.add(new THREE.Group()), tb=bolt(d,y2*2-.55); tb.g.position.y=y2; tb.thr.scale.y=2.4; tb.thr.position.y=.1; tb.w2.visible=false; tb.nut.position.y=-.55; const body=new THREE.Mesh(new THREE.CylinderGeometry(r,r,ta+.28,40).translate(0,-(ta+.28)/2,0),M.cad()); tb.g.add(body); tg.add(tb.g); const nl=[k.lab('~piano di taglio sul gambo liscio: A₁ piena',V(r,y1,0),{c:'ok',dx:190,dy:-34}),k.lab('~piano di taglio sul filetto: area del nocciolo',V(r,-y1,0),{c:'r',dx:190,dy:34})];
    let l0=-1; return ()=>{ if(l0!==k.s){ l0=k.s; k.setP(40); } if(k.s===1&&k.u<.5) k.setP(Math.round(lerp(40,95,ez(k.u/.5)))); const F=k.p*1000, tau=F/(2*176.71), br=k.s===1?ez(sub(k.u,.5,.6)):0, sl=k.s===1?ez(sub(k.u,.52,.95)):0, D=.03+.11*clamp((tau-90)/180), al=.3+k.p/110*.8;
      const asm=k.s<2, t3=k.s===3; [lug,a1,a2].forEach(o=>{ o.visible=k.s!==2; }); P.forEach(q=>q.g.visible=asm); tg.visible=t3; lug.position.set(D/2+sl*1.6,0,0); a1.position.set(-D/2,y1+ta/2,0); a2.position.set(-D/2,-y1-ta/2,0);
      P.forEach((q,i)=>{ q.g.position.x=i===1?sl*1.6:0; q.n.warp((p,o,c)=>{ const w=Math.tanh((Math.abs(p.y)-y1)/.06); o.x=p.x-D/2*w+(br?.0:0); tauC(c,br?0:Math.min(1,tau/190)*Math.exp(-Math.pow((Math.abs(p.y)-y1)/.12,2))); if(br&&Math.abs(Math.abs(p.y)-y1)<.004) o.y=p.y+.025*nz(p.x*4+p.z*3); }); });
      A[0].set(V(2.75+D/2+sl*1.6,0,0),V(2.75+D/2+sl*1.6+al,0,0),asm?1:0); A[1].set(V(-2.75,y1+ta/2,0),V(-2.75-al*.6,y1+ta/2,0),asm?1:0); A[2].set(V(-2.75,-y1-ta/2,0),V(-2.75-al*.6,-y1-ta/2,0),asm?1:0); L.forEach((l,i)=>{ l.pos.copy(A[i].B); l.a=asm?1:0; }); ls.forEach(l=>l.a=k.s===0?1:0);
      const q=k.s===2?ez(k.u*2):0, un=k.s===2?ez(sub(k.u,.45,.8)):0; DS.forEach((s,j)=>{ s.m.visible=s.rg.visible=k.s===2; s.ar.forEach((a,i)=>{ const z=-.75+i*.15, v=j?1:4/3*(1-z*z/.7225); a.set(V(s.x-.3*v*.9,.02,z),V(s.x+.3*v*.9,.02,z),q*(j?un:1)); }); l4[j].a=k.s===2?(j?un:q):0; });
      nl.forEach((l,i)=>l.a=t3?ez(k.u*2.2-.4*i):0);
      k.F([R`\tau=\dfrac{F}{2\,A_1}\le\tau_{amm}`,R`F_R=2\,\dfrac{\pi\,d^2}{4}\,\tau_R`,[R`d=\sqrt{\dfrac{2\,F}{\pi\,\tau_{amm}}}=12{,}1\ \mathrm{mm}\quad(\tau_m)`,R`d=\sqrt{\dfrac{8\,F}{3\pi\,\tau_{amm}}}=14{,}0\ \mathrm{mm}\quad(\tfrac43\tau_m)`],R`A_{\text{nocciolo}}<A_1=\dfrac{\pi\,d^2}{4}`][k.s],
        {sub:k.s===0?R`\tau=\dfrac{${fmt(F,0)}}{2\cdot176{,}7}=${fmt(tau,1)}\ \mathrm{MPa}`:k.s===2?R`F=40\ \mathrm{kN},\quad \tau_{amm}=0{,}58\cdot300=174\ \mathrm{MPa}`:'',gauge:k.s<2?{v:tau,max:174,lab:R`\tau`,d:0}:null,links:k.s===0?{F:()=>A[0].B,A1:V(0,y1,.45),tau:V(.2,-y1,.45)}:k.s===1?{FR:()=>A[0].B,d:V(0,y1,.5)}:null}); }; } };

const occhiello={ name:'Come cede l’occhiello', ref:'§ 5.6.1 · fig. 5.24 · eq. (5.38)–(5.39)', mag:'(molto)', floor:-1.6, cam:{dir:[.35,.75,1],t:[-.1,0,0],w:3.5,h:1.5},
  cams:{2:{dir:[.55,.7,1],t:[.1,0,0],w:3.6,h:1.6},3:{dir:[.55,.8,1],t:[.15,0,0],w:3.6,h:1.65}},
  steps:['L’occhiello e il perno|I due bracci della forcella finiscono con un occhiello: foro di raggio r, bordo tondo di raggio R, spessore t. Il perno, tirato a destra dalla lamiera centrale, preme contro la parete del foro. Può cedere in tre modi, e decide il più debole.',
    'Rifollamento|Il perno schiaccia la parete del foro. Si confronta la pressione sull’area proiettata d·2t (due bracci) con circa 1,5 volte la σ ammissibile: qui il foro si ovalizza se la pressione è eccessiva.',
    'Strappo nella sezione netta|Ai fianchi del foro restano quattro strisce larghe R − r, due per braccio. Lavorano a trazione: se cedono, l’occhiello si apre e la testa parte con il perno.',
    'Tranciamento davanti al perno|Il materiale davanti al foro può sfilarsi lungo due superfici parallele al carico per ogni braccio, lunghe √(R² − r²). Lavorano a taglio: il perno espelle un tassello.',
    'Decide il più debole|Con F = 40 kN lo strappo è il modo più vicino al limite (MS = 0,12), poi il tranciamento (0,13), infine il rifollamento. Un occhiello ben disegnato ha margini simili nei modi diversi: nessuna parte pesa più del necessario.'],
  dur:[9,10,11,11,10], slider:{lab:'F',min:10,max:80,val:40,step:1,unit:'kN'},
  make(k){ const r=.5,Ro=1,t=.333,ys=[.5,-.5], G=f=>merge(ys.map(f)), mk=g=>{ const d=new Def(g,M.str({metalness:.6})); k.add(d.mesh); return d; };
    const lf=mk(G(y=>halfHole(-1,r,2.6,Ro,t,44,22,0,y))), ring=mk(G(y=>halfRing(r,Ro,t,48,14,y))), plug=mk(G(y=>slab((u,v)=>{ const z=(2*v-1)*r; return [lerp(Math.sqrt(Math.max(0,r*r-z*z)),Math.sqrt(Ro*Ro-z*z),u),z]; },14,24,t,y))), horn=mk(merge(ys.flatMap(y=>[1,-1].map(s=>slab((u,v)=>{ const z=lerp(r,Ro,v); return [u*Math.sqrt(Math.max(0,Ro*Ro-z*z)),s*z]; },12,12,t,y)))));
    const lug=k.add(new THREE.Group()), lm=M.glass(0xaebbc6,.42); lug.add(new THREE.Mesh(new THREE.ExtrudeGeometry((()=>{ const s=new THREE.Shape(); s.absarc(0,0,.95,H,-H,false); s.lineTo(2.9,-.95); s.lineTo(2.9,.95); s.closePath(); const o=new THREE.Path(); o.absarc(0,0,r,0,2*PI,true); const q=new THREE.Shape(); q.moveTo(2.9,-.95); q.lineTo(0,-.95); q.absarc(0,0,.95,-H,H,true); q.lineTo(2.9,.95); q.closePath(); q.holes.push(o); return q; })(),{depth:.6,bevelEnabled:false,curveSegments:32}).rotateX(H).translate(0,.3,0),lm));
    const pin=k.add(new THREE.Group()), pm=M.cad(); pin.add(new THREE.Mesh(new THREE.CylinderGeometry(r*.99,r*.99,1.46,44),pm)); const pt=new THREE.Mesh(new THREE.CylinderGeometry(r*.8,r*.99,.08,44).translate(0,.77,0),pm); pin.add(pt); sh(pin);
    const root=k.mesh(bx(.5,1.34,2.06,1,1,1,-2.85,0,0,.05),M.steel({color:0x707b86}));
    const fw=k.arrows(2,C.force,.06), lF=k.lab('F',V(),{c:'s',dy:-20}), lF2=k.lab('F',V(),{c:'s',dy:-20}), net=[1,-1].map(s=>k.add(new THREE.Mesh(merge(ys.map(y=>new THREE.PlaneGeometry(Ro-r,t).rotateY(H).translate(.004,y,s*(r+Ro)/2))),M.flat(C.area,.95)))), shp=[1,-1].map(s=>k.add(new THREE.Mesh(merge(ys.map(y=>new THREE.PlaneGeometry(Math.sqrt(Ro*Ro-r*r),t).translate(Math.sqrt(Ro*Ro-r*r)/2,y,s*(r+.004)))),M.flat(C.area,.95)))), prj=k.add(new THREE.Mesh(merge(ys.map(y=>new THREE.PlaneGeometry(2*r,t).rotateY(H).translate(0,y,0))),M.flat(C.area,.9)));
    const pr=k.arrows(7,C.com,.03), st=k.arrows(6,C.ten,.034), ta=k.arrows(6,C.tau,.032), dR=new Dim(k,'R-r',{dy:-16}), df=new Dim(k,R`\sqrt{R^2-r^2}`,{dy:-20}), dd=new Dim(k,'d',{dx:16}); let l0=-1;
    return ()=>{ if(l0!==k.s){ l0=k.s; k.setP(40); } const s=k.s; if(s>0&&s<4&&k.u>.5&&k.u<.72) k.setP(Math.round(lerp(40,[0,72,56,58][s],sub(k.u,.5,.72)))); if(s>0&&s<4&&k.u<.02) k.setP(40);
      const F=k.p, f=F/40, fail=s>0&&s<4?ez(sub(k.u,.72,.92)):0, look=s>0&&s<4?ez(sub(k.u,.08,.3))*(1-ez(sub(k.u,.45,.55))):0, ov=(s===1?.02*f+.2*fail:.012*f), go=s===2||s===3?fail*.75:0, ex=(s===2||s===3)?look*.6:0, bx0=ov+go+ex;
      const field=(x,z,th,q)=>{ const rho=Math.hypot(x,z), a=Math.atan2(z,x), n=Math.exp(-(rho-r)/.22); let v=-Math.max(0,Math.cos(a))*n*f*.9; const lat=Math.exp(-Math.pow((Math.abs(a)-H)/.5,2))*Math.exp(-(rho-r)/.35); v+=lat*f*.75; if(x<0) v+=.28*f*(1-n)*clamp(-x); return v; };
      const oval=(p,o)=>{ const rho=Math.hypot(p.x,p.z), a=Math.atan2(p.z,p.x), n=Math.exp(-(rho-r)/.3); o.x=p.x+ov*Math.max(0,Math.cos(a))*n; if(s===1&&p.x>0) o.y=p.y+Math.sign(p.y-(p.y>0?.5:-.5))*.35*ov*n*Math.max(0,Math.cos(a)); };
      const jag=(p)=>s===2&&fail>0&&Math.abs(p.x)<.12?.05*nz(p.z*5)*(1-Math.abs(p.x)/.12):0;
      lf.warp((p,o,c)=>{ oval(p,o); o.x+=jag(p); sig(c,field(p.x,p.z)*(1-go)); });
      ring.mesh.visible=s!==3; ring.warp((p,o,c)=>{ oval(p,o); o.x+=jag(p)+(s===2?go+ex:0); sig(c,field(p.x,p.z)*(1-go)); });
      plug.mesh.visible=horn.mesh.visible=s===3; const tq=(z)=>Math.exp(-Math.pow((Math.abs(z)-r)/.12,2))*f*.95; plug.warp((p,o,c)=>{ o.x=p.x+ov+ex+go; tauC(c,tq(p.z)*(1-go)); }); horn.warp((p,o,c)=>{ tauC(c,tq(p.z)*(1-go)); });
      pin.position.x=lug.position.x=bx0; lm.opacity=.42*(1-.8*look)*(s===1?.5:1); fw[0].set(V(2.95+bx0,0,0),V(2.95+bx0+.35+f*.4,0,0)); fw[1].set(V(-3.12,0,0),V(-3.12-.35-f*.4,0,0)); lF.pos.copy(fw[0].B); lF2.pos.copy(fw[1].B);
      net.forEach(m=>{ m.visible=s===2; m.material.transparent=true; m.material.opacity=look; }); shp.forEach(m=>{ m.visible=s===3; m.material.transparent=true; m.material.opacity=look; }); prj.visible=s===1; prj.material.transparent=true; prj.material.opacity=look*.95; prj.position.x=1.75*look+.5; pin.children.forEach(m=>{ m.material.transparent=s===1; m.material.opacity=s===1?1-.55*look:1; });
      pr.forEach((a,i)=>{ const an=(i-3)*.42, q=(s===1||s===0)?Math.cos(an):0; const e=V(Math.cos(an),0,Math.sin(an)).multiplyScalar(r).add(V(ov,.68,0)); a.set(e.clone().add(V(-Math.cos(an),0,-Math.sin(an)).multiplyScalar(.42*q*Math.sqrt(f))),e,(s===1?1-fail:.8)*(s<2?1:0)); });
      st.forEach((a,i)=>{ const z=(i%2?-1:1)*(.6+.15*(i>>1)); a.set(V(.02,.68,z),V(.02+.5,.68,z),s===2?look:0); }); ta.forEach((a,i)=>{ const z=i%2?-r:r, x=.12+.27*(i>>1); a.set(V(x+.25,.69,z*1.05),V(x,.69,z*1.05),s===3?look:0); });
      dR.set(V(-.02,.7,r),V(-.02,.7,Ro),s===2?look:s===0?1:0); df.set(V(0,.7,r+.02),V(Math.sqrt(Ro*Ro-r*r),.7,r+.02),s===3?look:0); dd.set(V(1.75*look+.52,.72,-r),V(1.75*look+.52,.72,r),s===1?look:0);
      const rif=F*1000/150, stp=F*1000/150, trc=F*1000/259.8, g=[{v:rif,max:450,lab:R`\sigma_{rif}`},{v:stp,max:300,lab:R`\sigma`},{v:trc,max:174,lab:R`\tau`}];
      k.F([R`F\ \text{passa dal perno alla parete del foro}`,R`\sigma_{rif}=\dfrac{F}{d\cdot2t}\le1{,}5\,\sigma_{amm}`,R`\sigma=\dfrac{F}{4\,(R-r)\,t}\le\sigma_{amm}`,R`\tau=\dfrac{F}{4\,t\,\sqrt{R^2-r^2}}\le\tau_{amm}`,R`F_{max}=\min\,(\text{rifollamento},\ \text{strappo},\ \text{tranciamento})`][s],
        {sub:[R`d=15,\quad 2R=30,\quad t=5\ \mathrm{mm},\quad \sigma_{amm}=300\ \mathrm{MPa}`,R`${fmt(F*1000,0)}\,/\,(15\cdot10)=${fmt(rif,1)}\ \mathrm{MPa}`,R`${fmt(F*1000,0)}\,/\,150=${fmt(stp,1)}\ \mathrm{MPa}`,R`${fmt(F*1000,0)}\,/\,259{,}8=${fmt(trc,1)}\ \mathrm{MPa}`,''][s],gauge:s===0?null:s===4?g:g[s-1],
         links:s===1?{F:()=>fw[0].B,d:()=>V(1.75*look+.52,.6,0),sigmarif:V(r+.05,.68,.1)}:s===2?{F:()=>fw[0].B,sigma:V(.4,.68,.75),r:V(0,.68,-.75)}:s===3?{F:()=>fw[0].B,tau:V(.3,.69,-.52),t:V(.5,.33,.52)}:null}); }; } };

export const T_base=[cesoia,singdop];
export const T_bulloni=[bTranc,occhiello];
