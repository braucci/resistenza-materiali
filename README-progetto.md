# Note di progetto

## Struttura

| File | Contenuto |
|---|---|
| `index.html` | interfaccia, stili, import map |
| `js/core.js` | motore: scena, materiali, vettori 2D, formule e fili, grafici, passi |
| `js/parts.js` | pezzi ricorrenti: rivetti, bulloni, lamiere forate, ala, fusoliera |
| `js/base-a.js`, `js/base-b.js` | concetti di base, § 2.1–2.3 e 2.5–2.10 |
| `js/taglio.js`, `js/rivetti.js` | taglio, bulloni e perni, giunzioni rivettate |
| `js/filosofie.js` | filosofie di progetto a fatica, § 2.10.5 |
| `js/adv.js`, `js/extra.js` | approfondimenti |
| `js/app.js` | elenco degli argomenti |

Non serve compilare. three.js 0.169.0 e KaTeX 0.16.9 si caricano da jsDelivr, quindi occorre la connessione. In locale i moduli richiedono un server, ad esempio `python3 -m http.server`.

## Colori

Bianco: forze e coppie. Rosso: trazione. Azzurro: compressione. Giallo: τ e flusso di taglio. Rosa: area che resiste. Viola: lunghezze. Verde acqua: deformazioni.

## Limiti di validità

- Le deformazioni sono ingrandite; il fattore è indicato sotto il titolo.
- I dati numerici sono quelli degli esercizi del testo, salvo i casi seguenti.
- Tranciamento al bordo della lamiera: τ = (T/n)/(2at) è ricavata per analogia con la (5.38).
- Diametro di equilibrio della giunzione rivettata (circa 4,9 mm): calcolato per la webapp.
- De Saint-Venant: i picchi 2,6, 1,4 e 1,03 volte la media non vengono dal testo.
- Sono qualitative: la curva attrito–scorrimento–contatto del bullone serrato, le linee di forza attorno al foro, i profili delle tensioni residue di pallinatura.
