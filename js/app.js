// app.js — elenco degli argomenti: prima il livello base (§ 2.1–2.10), poi gli approfondimenti.
import { start } from './core.js';
import { A } from './base-a.js';
import { B } from './base-b.js';
import { X } from './adv.js';
import { T_base, T_bulloni } from './taglio.js';
import { T_rivetti } from './rivetti.js';
import { T_filosofie } from './filosofie.js';
import { saint, rettang, forma, combin, pallin, gesso, ellisse, cassW, squadra, serrato } from './extra.js';
// nuove animazioni inserite negli argomenti a cui appartengono
const add=(L,id,...v)=>L.find(t=>t.id===id).views.push(...v), after=(L,id,i,v)=>L.find(t=>t.id===id).views.splice(i,0,v);
add(A,'trazione',saint); after(B,'torsione',1,rettang); add(B,'torsione',forma); add(B,'flessionetaglio',combin); add(B,'fatica',pallin);
add(X,'mohr',gesso); add(X,'ingobbamento',cassW); after(X,'paris',0,ellisse);
const giunti=[{id:'bulloneserrato',lvl:1,sec:'5.6',tag:'§ 5.6.1',name:'Il bullone serrato: dall’attrito alla rottura',short:'Bullone serrato',views:[serrato]},{id:'eccentrico',lvl:1,sec:'5.6',tag:'App. 5.8',name:'Quando il carico non passa per il baricentro dei rivetti',short:'Rivetti fuori centro',views:[squadra]}];
X.splice(X.findIndex(t=>t.id==='elastica'),0,...giunti);
const taglio=[{id:'taglio',lvl:0,sec:'2.4',name:'Taglio',short:'Taglio',views:T_base},{id:'bulloni',lvl:0,sec:'2.4.1',name:'Bulloni e perni: come cedono',short:'Bulloni',views:T_bulloni},{id:'rivetti',lvl:0,sec:'2.4.2',name:'Giunzioni rivettate: come cedono',short:'Rivetti',views:T_rivetti}];
start([...A, ...taglio, ...B, {id:'filosofie',lvl:0,sec:'2.10.5',name:'Filosofie di progetto a fatica',short:'Safe-life, fail-safe, damage tolerance',views:T_filosofie}, ...X]);
