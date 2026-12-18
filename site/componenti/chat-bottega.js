/* <chat-bottega servizio="https://…" servizio-prova="http://localhost:5195" whatsapp="39…">
 *
 * La chat che consiglia gli articoli del negozio. Risponde il servizio Gestionale.Consigli (cartella GESTIONALE),
 * che legge il catalogo vero: qui non c'è nessuna regola, si mostra e basta.
 *
 * Computer: nella testata ci sono il campo e gli esempi; alla prima domanda diventa un foglio con lo scorrimento suo (attributo "scorre" quando c'è da scorrere:
 *   la pagina lo guarda per non partire col viaggio).
 * Telefono: nella testata c'è solo il campo; al tocco si apre un riquadro in basso, appoggiato alla tastiera, alto quanto
 *   quello che contiene: la pagina resta visibile dietro, e toccandola si chiude. Manda gli eventi "chat-aperta" e
 *   "chat-chiusa", con cui la pagina ferma e riprende lo scorrimento.
 * Vito, la vite, è la mascotte: sta avvitato nel bordo del foglio, gira mentre si cerca, e il suo faccino apre le
 *   risposte. Negli avvisi seri (gas, corrente) non compare.
 * Fuori dalla testata Vito sta nell'angolo in basso a destra, come Clippy: la pagina scrive nell'attributo "sezione" dove ci
 *   si trova, e lui dice due parole adatte (CONSIGLI), una volta per sezione. Toccando lui o la nuvoletta si apre
 *   la stessa chat; con la X sta zitto fino alla prossima visita.
 * Se il servizio non risponde, quello che si è scritto si può mandare su WhatsApp.
 */
(() => {
  const ESEMPI = ['Perde il rubinetto', 'C’è muffa sul muro', 'Ridipingere una ringhiera', 'Montare una mensola'];
  /** Quello che Vito dice nell'angolo. Le sezioni che mancano (testata, contatti) non lo vogliono. */
  const CONSIGLI = {
    colorificio: 'Ti aiuto col colore?',
    pitture: 'Che cosa pitturi?',
    reparti: 'Cerchi un attrezzo?',
    storia: 'Ti serve una vite?'
  };
  /** Le domande pronte dove si parla di colori; altrove valgono gli ESEMPI. */
  const ESEMPI_COLORE = ['Pitturare una stanza', 'C’è muffa sul muro', 'Ridipingere una ringhiera'];
  const LETTERE = 300;
  const telefono = () => innerWidth <= 900;

  /** Il vetro: una lastra dietro al contenuto (::before) e la sua punta (::after), che non si sovrappongono. Nessun antenato deve
   *  avere opacity o filter, se no la lastra non vede più la pagina: per questo si entra crescendo e non in dissolvenza.
   *  --piega è la lente ai bordi, solo dove il browser la sa fare (vedi lente()). */
  const vetro = (chi, velo, sfoca, luce = .62) => `
${chi}::before,${chi}::after{content:"";position:absolute;z-index:-1;pointer-events:none;background:linear-gradient(155deg,rgba(255,255,255,.1),rgba(255,255,255,0) 30%),rgba(20,22,27,${velo});
  -webkit-backdrop-filter:blur(${sfoca}px) saturate(${luce > .62 ? 1.4 : 1.8}) brightness(${luce});backdrop-filter:var(--piega,) blur(${sfoca}px) saturate(${luce > .62 ? 1.4 : 1.8}) brightness(${luce})}
${chi}::before{inset:0;border-radius:inherit;box-shadow:inset .8px .8px .6px -.3px rgba(255,255,255,.42),inset -.8px -.8px .6px -.3px rgba(255,255,255,.2),inset 0 0 0 .5px rgba(255,255,255,.1)}
${chi}::after{top:calc(100% - .5px);width:20px;height:9px;clip-path:path("M0 0H20C14 0 13 9 10 9S6 0 0 0Z")}
@media (prefers-reduced-transparency:reduce){${chi}::before,${chi}::after{background:#232428;-webkit-backdrop-filter:none;backdrop-filter:none}}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){${chi}::before,${chi}::after{background:#232428}}`;

  const CSS = `
:host{display:block;width:100%;--carta:#F6F0E4;--inchiostro:#15171C;--grigio:#5A606C;--filo:rgba(21,23,28,.14);--rosso:#DF2F26;--wa:#1A7F45;
  color:var(--inchiostro);font-family:"Figtree",system-ui,-apple-system,"Segoe UI",sans-serif;font-size:16px;line-height:1.45;text-align:left}
*{box-sizing:border-box}
button,input{font:inherit;color:inherit}
button{cursor:pointer;touch-action:manipulation}
:focus-visible{outline:3px solid var(--rosso);outline-offset:2px}
[hidden]{display:none!important}
p{margin:0}
dialog{pointer-events:auto;color:inherit;padding:0;border:0;background:none;display:none;flex-direction:column;overflow:hidden}
dialog[open]{display:flex}
dialog:focus{outline:0}
dialog:not(:modal){position:relative;z-index:1;width:100%;margin:0;height:clamp(350px,calc(100svh - 370px),500px);border-radius:20px;}
/* --alta: quanto si vede sopra la tastiera; --fondo: dove finisce (li misura _misura) */
dialog:modal{position:fixed;inset:auto;left:50%;top:calc(var(--fondo,100dvh) - var(--stacco,12px));translate:-50% -100%;margin:0;width:min(100% - 24px,480px);max-width:none;height:auto;
  max-height:min(560px,max(var(--alta,100dvh) - 84px,min(240px,var(--alta,100dvh) - 24px)));border-radius:26px;background:none;box-shadow:0 26px 60px -18px rgba(15,17,22,.7);transform-origin:50% 100%;animation:sale .34s cubic-bezier(.3,1.35,.5,1)}${vetro('dialog', .36, 5)}
dialog:not(.angolo)::after{display:none}
dialog::backdrop{background:rgba(21,23,28,.3);touch-action:none;animation:vela .28s ease}
@keyframes sale{from{transform:translateY(24px) scale(.86)}}
@keyframes vela{from{opacity:0}}
.testa{display:none;flex:none;align-items:center;justify-content:space-between;gap:11px;padding:8px 8px 8px 16px;border-bottom:1px solid var(--filo)}
dialog:modal .testa{display:flex}
.testa b{font:400 23px/1 "DM Serif Display",Georgia,serif}
.testa b{flex:1}
/* Vito: la punta finisce dietro al foglio (o al campo, sul telefono), come se ci fosse avvitato */
.vito{overflow:hidden;display:flex;align-items:center;justify-content:center;gap:16px;height:clamp(84px,15svh,128px);margin-bottom:-10px}
.vito > svg{flex:none;height:100%;width:auto;transform-origin:50% 100%;animation:arriva .9s cubic-bezier(.3,1.4,.5,1) both}
.vito p{position:relative;z-index:0;max-width:250px;margin-bottom:18px;padding:11px 16px;border-radius:16px;background:var(--carta);color:var(--inchiostro);font-size:16px;line-height:1.35;font-weight:500;text-wrap:balance}
/* crema pieno, come «Scopri il colorificio»: di vetro e trasparente è stato provato e scartato da Davide */
.vito p::after{content:"";position:absolute;background:var(--carta);top:50%;left:-8.5px;width:9px;height:20px;margin-top:-10px;clip-path:path("M9 0V20C9 14 0 13 0 10S9 6 9 0Z")}   /* la punta guarda Vito */
.ciglia{transform-box:fill-box;transform-origin:center;animation:ciglia 5s infinite}
.triste,.giu .felice{display:none}.giu .triste{display:block}
.cerca .giri{animation:giri .34s linear infinite}.cerca .pupille{animation:guarda 1.1s ease-in-out infinite}.cerca .testolina{animation:trema .34s linear infinite}
.saluta{transform-box:fill-box;transform-origin:0% 100%;animation:saluta .5s ease-in-out .9s 4 alternate}
@keyframes arriva{from{transform:translateY(70%)}}
@keyframes ciglia{0%,95%,100%{transform:none}97.5%{transform:scaleY(.08)}}
@keyframes giri{to{transform:translateY(-16px)}}
@keyframes guarda{0%,100%{transform:translateX(-5px)}50%{transform:translateX(4px)}}
@keyframes trema{25%{transform:translateX(-1.5px)}75%{transform:translateX(1.5px)}}
@keyframes saluta{to{transform:rotate(16deg)}}
.faccia{flex:none;width:40px;height:40px;border-radius:50%;background:var(--rosso);overflow:hidden}
.faccia svg{display:block;width:100%;height:100%}
.dice{display:flex;align-items:center;gap:11px}
.dice p{font-weight:500;font-size:17px;text-wrap:pretty}
.tondo{flex:none;display:grid;place-items:center;width:46px;height:46px;border:0;border-radius:50%;background:none}
.tondo svg{width:22px;height:22px}
.filo{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:20px 20px 8px;display:flex;flex-direction:column;gap:14px;scrollbar-width:thin}
.inizio{display:grid;gap:2px;margin-block:auto}
.inizio p{color:var(--grigio);font-size:15px;padding-bottom:6px}
.inizio button{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:50px;padding:8px 2px;border:0;border-top:1px solid var(--filo);background:none;text-align:left;font-weight:500;font-size:17px}
.inizio svg{flex:none;width:18px;height:18px;color:var(--grigio);transition:transform .2s cubic-bezier(.23,1,.32,1)}
@media (hover:hover) and (pointer:fine){.inizio button:hover svg{transform:translateX(4px)}.scelte button:hover{background:var(--inchiostro);color:var(--carta)}}
/* la chat che si apre sopra la pagina (telefono, Vito nell'angolo) è di vetro scuro; etichetta gialla e titolo ci sono solo quando si apre: nella testata il titolo è già sopra */
dialog{--carta:#232428;--inchiostro:#F6F0E4;--grigio:#D3D6DC;--filo:rgba(255,255,255,.2);--wa:#7BE3A7;--tasto:rgba(255,255,255,.15);color:var(--inchiostro);color-scheme:dark}
dialog:modal .testa{padding:12px 8px 0 18px;border:0}
dialog:modal .testa b{font:600 16px/1 "Figtree",system-ui,sans-serif;color:#F2B630}
dialog:modal .testa .faccia{width:28px;height:28px}
dialog:modal .testa .tondo{color:var(--grigio)}dialog:modal .testa .tondo svg{width:19px;height:19px}
dialog .filo{flex:1 1 auto;margin-right:5px;padding:6px 13px 6px 18px;scrollbar-color:rgba(255,255,255,.4) transparent}
.titolo,.sotto{display:none}
dialog .inizio{display:flex;flex-wrap:wrap;gap:8px}
dialog:modal .inizio{margin:0}
dialog:modal .inizio p{display:none}
dialog .filo,dialog .testa{text-shadow:0 1px 3px rgba(15,17,22,.45)}
dialog .mio,dialog .serio > p{text-shadow:none}
dialog:modal .inizio .titolo{display:block;width:100%;padding:0;font-size:23px;line-height:1.2;color:var(--inchiostro)}
dialog:modal .inizio .sotto{display:block;width:100%;margin-top:-4px;padding:0 0 8px;font-size:15px;color:var(--grigio)}
dialog .inizio button,dialog .scelte button:not(.salta){width:auto;min-height:44px;padding:9px 15px;border:0;border-radius:14px;background:var(--tasto);box-shadow:inset .6px .6px .5px -.2px rgba(255,255,255,.22);font-size:15px;font-weight:500;line-height:1.2}
dialog .inizio svg{display:none}
dialog form{background:var(--tasto);box-shadow:inset .6px .6px .5px -.2px rgba(255,255,255,.2)}
dialog form:focus-within{box-shadow:inset 0 0 0 1.5px #F2B630}
dialog input::placeholder{color:var(--grigio)}
@media (hover:hover) and (pointer:fine){dialog .inizio button:hover,dialog .scelte button:not(.salta):hover{background:rgba(255,255,255,.18);color:var(--inchiostro)}}
/* nella testata del computer: a riposo non c'è nessun foglio, solo il campo (di vetro, chiesto da Davide) e gli esempi come sul telefono;
   alla prima domanda nasce il foglio, di vetro anche lui (crema pieno è stato provato e scartato da Davide) */
dialog:not(:modal){border-radius:24px;box-shadow:0 30px 60px -28px rgba(22,24,29,.7)}${vetro('dialog:not(:modal)', .2, 8, .52)}
dialog:not(:modal):has(.inizio)::before{display:none}
dialog:not(:modal) .filo{padding:20px 17px 8px 22px}
dialog:not(:modal) form{margin:10px 14px 14px}
dialog:not(:modal):has(.inizio){height:auto;overflow:visible;background:none;box-shadow:none;border-radius:0}
dialog:not(:modal):has(.inizio) form{position:relative;z-index:0;order:-1;margin:0;padding:7px 7px 7px 24px;background:none;color:#F6F0E4;color-scheme:dark;box-shadow:0 18px 34px -20px rgba(22,24,29,.6)}${vetro('dialog:not(:modal):has(.inizio) form', .04, 1.5, .7)}
dialog:not(:modal):has(.inizio) form::after{display:none}
dialog:not(:modal):has(.inizio) form input{text-shadow:0 1px 3px rgba(15,17,22,.5)}
dialog:not(:modal):has(.inizio) form input::placeholder{color:#F6F0E4}
dialog:not(:modal):has(.inizio) form:focus-within{outline:1.5px solid #F2B630;box-shadow:0 18px 34px -20px rgba(22,24,29,.6)}
dialog:not(:modal):has(.inizio) .filo{flex:none;margin:0;padding:14px 0 0;overflow:visible}
dialog:not(:modal) .inizio{flex-direction:row;margin:0}
dialog:not(:modal) .inizio p{display:none}
dialog:not(:modal) .inizio{gap:6px}
dialog:not(:modal) .inizio button{min-height:32px;padding:5px 12px;font-size:13px;border:1px solid rgba(246,240,228,.5);border-radius:999px;background:rgba(40,26,6,.55);box-shadow:none;color:#F6F0E4}
@media (hover:hover) and (pointer:fine){dialog:not(:modal) .inizio button:hover{background:#F6F0E4;border-color:#F6F0E4;color:#15171C}}
/* la riga in cima: corre mentre si cerca */
.barra{display:none;position:absolute;inset:0;z-index:2;border-radius:inherit;overflow:hidden;pointer-events:none}
.lavora .barra{display:block}
.barra::before{content:"";position:absolute;inset:0 0 auto;height:4px;background:rgba(255,255,255,.13)}
.barra::after{content:"";position:absolute;top:0;left:0;width:45%;height:4px;border-radius:4px;background:linear-gradient(90deg,transparent,#F2B630);animation:corre 1.1s ease-in-out infinite}
@keyframes corre{from{transform:translateX(-100%)}to{transform:translateX(225%)}}
.mio{align-self:flex-end;max-width:85%;padding:9px 15px;border-radius:18px 18px 4px 18px;background:var(--inchiostro);color:var(--carta);overflow-wrap:anywhere}
.suo{display:grid;gap:14px;overflow-wrap:anywhere}
.suo > p{font-weight:500;font-size:17px;text-wrap:pretty}
.suo.serio > p{padding:14px 16px;border-radius:14px;background:var(--rosso);color:#fff}
.attesa{display:flex;align-items:center;gap:5px}.attesa .faccia{margin-right:6px}
.attesa i{width:7px;height:7px;border-radius:50%;background:var(--grigio);animation:batte 1s ease-in-out infinite}
.attesa i:nth-child(2){animation-delay:.14s}.attesa i:nth-child(3){animation-delay:.28s}
@keyframes batte{0%,100%{opacity:.25}40%{opacity:1}}
ol,ul{list-style:none;margin:0;padding:0}
.gruppo{padding:12px 0;border-top:1px solid var(--filo);display:grid;gap:8px}
.gruppo:last-child{border-bottom:1px solid var(--filo)}
.perche{display:block;font-size:14px;line-height:1.35;color:var(--grigio)}
.gruppo h3{margin:0;font-size:16px;font-weight:600;line-height:1.3}
.articolo{display:flex;align-items:center;gap:12px}
.foto{flex:none;width:52px;height:52px;border-radius:10px;background:#fff;object-fit:contain;display:grid;place-items:center;color:#B7BCC6}
.foto svg{width:24px;height:24px}
.articolo span{font-size:15px;line-height:1.3}
.articolo .prezzo{margin-left:auto;flex:none;max-width:46%;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.articolo .prezzo small{font-weight:400}
.iva{font-size:14px;color:var(--grigio)}
.articolo small{display:block;font-size:14px;color:var(--grigio);margin-top:2px}
.domanda{display:grid;gap:9px}
.domanda b{font-weight:600}
.domanda b small{display:block;font-size:14px;font-weight:400;color:var(--grigio)}
.scelte{display:flex;flex-wrap:wrap;gap:8px}
.scelte button{min-height:42px;padding:8px 15px;border:1.5px solid var(--inchiostro);border-radius:999px;background:none;font-size:15px;font-weight:500;line-height:1.2}
.scelte button.salta{border-color:transparent;padding-inline:8px;color:var(--grigio);text-decoration:underline;text-underline-offset:3px;background:none}
.scelte button.salta:hover{color:var(--inchiostro)}
.wa{justify-self:start;display:inline-flex;align-items:center;gap:8px;min-height:42px;color:var(--wa);font-weight:600;font-size:15px;text-underline-offset:3px}
.wa svg{width:19px;height:19px;flex:none}
form{flex:none;display:flex;align-items:center;gap:8px;margin:12px;padding:5px 5px 5px 18px;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1.5px var(--filo)}
form:focus-within{box-shadow:inset 0 0 0 2px var(--inchiostro)}
input{flex:1;min-width:0;height:44px;border:0;background:none;outline:0;font-size:17px}
input:focus-visible{outline:0}   /* il bordo lo fa tutto il campo */
input::placeholder{color:#6A707C;opacity:1}
.manda{flex:none;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:var(--rosso);color:#fff;transition:transform .16s cubic-bezier(.23,1,.32,1)}
.manda:active{transform:scale(.95)}
.manda svg{width:20px;height:20px}
.lancio{display:none}
@media (max-width:900px){
  .lancio{display:grid;gap:10px;position:relative;z-index:1}
  .vito{height:104px;gap:14px}.vito p{font-size:15px;max-width:214px}
  .campo{display:flex;align-items:center;gap:8px;width:100%;padding:6px 6px 6px 20px;border:0;border-radius:999px;position:relative;z-index:0;background:none;text-align:left;font-size:17px;color:#F6F0E4;text-shadow:0 1px 3px rgba(15,17,22,.5);box-shadow:0 18px 34px -20px rgba(22,24,29,.6)}${vetro('.campo', .04, 1.5, .7)}
  .campo::after{display:none}
  .campo span:first-child{flex:1}
  .lancio .scelte button{min-height:36px;padding:6px 13px;font-size:14px;border:1px solid rgba(246,240,228,.5);color:#F6F0E4;background:rgba(40,26,6,.55)}
  .filo{padding-inline:18px}
}
/* aperta da Vito nell'angolo, sul computer: un fumetto sopra di lui */
@media (min-width:901px){
  dialog.angolo:modal{left:auto;right:56px;top:auto;bottom:126px;translate:none;width:420px;max-height:min(560px,100dvh - 212px);overflow:visible}
  dialog.angolo:modal .inizio{flex-direction:column;align-items:flex-start}
  dialog.angolo::backdrop{background:transparent}
  dialog.angolo:modal{transform-origin:calc(100% - 35px) 100%}
  dialog.angolo:modal::after{right:25px}
}
@media (prefers-reduced-motion:reduce){*,::backdrop{animation:none!important;transition:none!important}}`;

  const CSS_ANGOLO = `
:host{position:fixed;z-index:9;right:56px;bottom:8px;display:block;color:#15171C;font:500 16px/1.35 "Figtree",system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;pointer-events:none}
*{box-sizing:border-box}
button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
:focus-visible{outline:3px solid #DF2F26;outline-offset:2px}
.lui{display:block;margin-left:auto;padding:0;border:0;background:none;height:106px;transform:translateY(130%);visibility:hidden;transition:transform .45s cubic-bezier(.3,1.3,.5,1),visibility 0s .45s;filter:drop-shadow(0 0 1.5px #F6F0E4) drop-shadow(0 10px 12px rgba(15,17,22,.35))}
.qui .lui{transform:none;visibility:visible;transition-delay:0s;pointer-events:auto}
.lui svg{display:block;height:100%;width:auto;transform-origin:50% 100%;animation:ozio 11s ease-in-out 3s infinite}
.lui:active svg{scale:.95}
.fumetto{position:absolute;right:0;bottom:calc(100% + 9px);display:flex;align-items:center;z-index:0;border-radius:20px;color:#F6F0E4;white-space:nowrap;box-shadow:0 12px 24px -12px rgba(15,17,22,.7);visibility:hidden;transform:translateY(8px) scale(.2);transform-origin:calc(100% - 32px) 100%;transition:transform .22s ease-in,visibility 0s .2s}${vetro('.fumetto', .32, 1.5)}
.parla .fumetto{visibility:visible;transform:none;transition:transform .42s cubic-bezier(.3,1.45,.5,1),visibility 0s;pointer-events:auto}
.fumetto::after{right:22px}
.tempo{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none}
.tempo::before{content:"";position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#8F5600,#F2B630);transform-origin:0 0;transform:scaleX(0)}
.parla .tempo::before{animation:tempo 5s linear}
@keyframes tempo{from{transform:none}}
.detto,.zitto{position:relative;z-index:1;height:40px;border:0;background:none}
.detto{text-shadow:0 1px 3px rgba(15,17,22,.5);padding:0 0 0 12px;font-size:14px;font-weight:600}
.zitto{display:grid;place-items:center;width:34px;padding:0;color:#D3D6DC}
.zitto svg{width:13px;height:13px}
.ciglia{transform-box:fill-box;transform-origin:center;animation:ciglia 5s infinite}
.pupille{transition:transform .12s linear}
.triste,.giu .felice{display:none}.giu .triste{display:block}
.saluta{transform-box:fill-box;transform-origin:0% 100%}
.parla .saluta{animation:saluta .5s ease-in-out .4s 4 alternate}
.cerca .giri{animation:giri .34s linear infinite}
@keyframes ciglia{0%,95%,100%{transform:none}97.5%{transform:scaleY(.08)}}
@keyframes giri{to{transform:translateY(-16px)}}
@keyframes saluta{to{transform:rotate(16deg)}}
@keyframes ozio{0%,86%,100%{transform:none}88%{transform:rotate(-7deg)}91%{transform:rotate(7deg)}94%{transform:translateY(-7px) rotate(-3deg)}97%{transform:scaleY(.95)}}
@media (max-width:900px){
  :host{right:16px;bottom:calc(14px + env(safe-area-inset-bottom,0px))}
  .lui{height:92px}
  .pitture .lui{height:72px;margin-bottom:66px}   /* sopra la mazzetta delle tinte */
  .fumetto::after{right:16px}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;

  const svg = (d, piu = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${piu}>${d}</svg>`;
  const SU = svg('<path d="M12 19V5M5 12l7-7 7 7"/>'), DESTRA = svg('<path d="m9 6 6 6-6 6"/>'), X = svg('<path d="M18 6 6 18M6 6l12 12"/>');
  const SCATOLA = svg('<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>', 'style="stroke-width:1.5"');
  const FUMETTO = svg('<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5z"/>');

  /** Vito. `intero`: con corpo e braccia, altrimenti solo la testa per il tondino. `libero`: con la punta, quando non è avvitato a niente. */
  const vito = (intero, libero) => {
    const T = 'stroke="#15171C" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    const occhio = x => `<circle cx="${x}" cy="56" r="11.5" fill="#FFFDF8" ${T}/>`, pupilla = x => `<circle cx="${x + 1}" cy="57" r="5.6" fill="#15171C"/><circle cx="${x + 3}" cy="54.6" r="1.9" fill="#fff"/>`;
    const giro = y => `<path d="M75 ${y + 5}L125 ${y - 5}" stroke="#15171C" stroke-width="10" stroke-linecap="round"/><path d="M76 ${y + 4}L124 ${y - 5.6}" stroke="#E9ECF0" stroke-width="3.4" stroke-linecap="round"/>`;
    const corpo = `${libero ? `<clipPath id="gambo"><path d="M60 80h80v117H60z"/></clipPath><path d="M80 188h40l-20 40z" fill="#B4BAC4" ${T}/>` : ''}<path d="M80 80h40v112H80z" fill="#B4BAC4" ${T}/><path d="M112 84v106" stroke="#8D95A3" stroke-width="9"/>
      <g${libero ? ' clip-path="url(#gambo)"' : ''}><g class="giri">${[96, 112, 128, 144, 160, 176, 192, 208].map(giro).join('')}</g></g>
      <path d="M79 122C60 126 48 138 52 154" fill="none" stroke="#15171C" stroke-width="7" stroke-linecap="round"/><circle cx="53" cy="158" r="8" fill="#FFFDF8" ${T}/>
      <g class="saluta"><path d="M121 122c20 2 32-8 36-28" fill="none" stroke="#15171C" stroke-width="7" stroke-linecap="round"/><path d="M151 86l-5-9M158 83v-11M165 86l5-8" stroke="#15171C" stroke-width="9" stroke-linecap="round"/><path d="M151 86l-5-9M158 83v-11M165 86l5-8" stroke="#FFFDF8" stroke-width="3.4" stroke-linecap="round"/><circle cx="158" cy="91" r="9.5" fill="#FFFDF8" ${T}/></g>`;
    return `<svg viewBox="${libero ? '38 4 138 228' : intero ? '38 4 138 182' : '39 -4 122 122'}" aria-hidden="true">${intero ? corpo : ''}<g class="testolina">
      <path d="M48 78C46 32 68 10 100 10s54 22 52 68c0 13-104 13-104 0z" fill="#F2B630" ${T}/><path d="M139 45c4 10 6 20 6 32-6 4-14 5-24 6 12-9 18-22 18-38z" fill="#D18F14"/><path d="M60 46c4-11 10-18 19-22" stroke="#FFE7A3" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M86 24h28M100 17.5v13" stroke="#15171C" stroke-width="7" stroke-linecap="round"/>
      <g class="ciglia">${occhio(83)}${occhio(117)}<g class="pupille">${pupilla(83)}${pupilla(117)}</g></g>
      <g class="felice"><path d="M87 73c5 13 21 13 26 0-8 2.5-18 2.5-26 0z" fill="#15171C" ${T}/><path d="M95 79.5c3-2 7-2 10 0" stroke="#DF2F26" stroke-width="3.5" stroke-linecap="round" fill="none"/></g>
      <path class="triste" d="M90 80c5-6 15-6 20 0" fill="none" ${T}/></g></svg>`;
  };
  const faccia = stato => el('span', {classe: `faccia ${stato || ''}`, html: vito(), 'aria-hidden': 'true'});

  /** Un elemento col suo testo: quello che arriva dal servizio o dal cliente non diventa mai HTML. */
  const el = (nome, {classe, testo, html, ...attributi} = {}, ...figli) => {
    const e = document.createElement(nome);
    if (classe) e.className = classe;
    if (testo != null) e.textContent = testo;
    if (html) e.innerHTML = html;
    for (const k in attributi) e.setAttribute(k, attributi[k]);
    e.append(...figli.filter(Boolean)); return e;
  };

  /** La lente del vetro: ai bordi la pagina dietro si piega verso l'interno. Solo Chromium accetta un filtro SVG sullo sfondo:
   *  gli altri hanno lo stesso vetro senza piega. La mappa dipende dalla misura, e si rifà quando `chi` cambia. */
  const lente = (radice, chi, raggio, forza, id = 'piega') => {
    if (!navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium')) return;
    const posto = document.createElement('div');
    posto.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; posto.setAttribute('aria-hidden', 'true'); radice.append(posto);
    let prima = '';
    let poi;
    const rifai = () => {
      const l = chi.offsetWidth, a = chi.offsetHeight, bordo = raggio * .55; if (!l) return; prima = l + 'x' + a;
      const mappa = `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${a}"><defs><linearGradient id="o"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="v" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient><filter id="s"><feGaussianBlur stdDeviation="${bordo * .5}"/></filter></defs><rect width="${l}" height="${a}" fill="#000"/><rect width="${l}" height="${a}" fill="url(#o)"/><rect width="${l}" height="${a}" fill="url(#v)" style="mix-blend-mode:screen"/><rect x="${bordo}" y="${bordo}" width="${Math.max(0, l - bordo * 2)}" height="${Math.max(0, a - bordo * 2)}" rx="${raggio * .6}" fill="#800080" filter="url(#s)"/></svg>`;
      posto.innerHTML = `<svg width="0" height="0"><filter id="${id}" x="0" y="0" width="${l}" height="${a}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,${encodeURIComponent(mappa)}" x="0" y="0" width="${l}" height="${a}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${forza}" xChannelSelector="R" yChannelSelector="B"/></filter></svg>`;
      chi.style.setProperty('--piega', `url(#${id})`);
    };
    // mentre la misura cambia (il foglio che si apre) niente piega: si rifà quando si ferma
    new ResizeObserver(() => { clearTimeout(poi); if (!prima) return rifai(); if (prima === chi.offsetWidth + 'x' + chi.offsetHeight) return; chi.style.removeProperty('--piega'); prima = '-'; poi = setTimeout(rifai, 90); }).observe(chi);
  };

  class ChatBottega extends HTMLElement {
    static observedAttributes = ['sezione'];
    attributeChangedCallback() { this._cambiaSezione(); }

    connectedCallback() {
      if (this.shadowRoot) return;
      const locale = ['localhost', '127.0.0.1'].includes(location.hostname);
      this._servizio = (locale && this.getAttribute('servizio-prova')) || this.getAttribute('servizio') || '';
      const r = this.attachShadow({mode: 'open'});
      r.innerHTML = `<style>${CSS}</style>
        <div class="vito">${vito(true)}<p>Ciao, sono Vito. Scrivimelo come lo diresti al banco.</p></div>
        <div class="lancio"><button type="button" class="campo"><span>Scrivi che cosa ti serve</span><span class="manda">${SU}</span></button><div class="scelte"></div></div>
        <dialog tabindex="-1" aria-label="Chiedi che cosa ti serve">
          <div class="barra"></div><div class="testa"><span class="faccia" aria-hidden="true">${vito()}</span><b>Vito</b><button type="button" class="tondo" aria-label="Chiudi la chat">${X}</button></div>
          <div class="filo" role="log" aria-live="polite"><div class="inizio"><p>Per esempio:</p><div class="titolo"></div><div class="sotto">Scrivimelo come lo diresti al banco.</div></div></div>
          <form><input type="text" name="testo" maxlength="${LETTERE}" autocomplete="off" enterkeyhint="send" placeholder="Scrivi qui" aria-label="Scrivi che cosa ti serve"><button class="manda" aria-label="Chiedi">${SU}</button></form>
        </dialog>`;
      this._foglio = r.querySelector('dialog'); this._filo = r.querySelector('.filo'); this._campo = r.querySelector('input');
      const esempio = (testo, dove, html) => { const b = el('button', {type: 'button'}); b.append(testo); if (html) b.insertAdjacentHTML('beforeend', html); b.addEventListener('click', () => { this._apri(); this._chiedi(testo); }); dove.append(b); };
      this._esempi = lista => {
        const inizio = r.querySelector('.inizio'); if (!inizio) return;   // la conversazione è già cominciata
        inizio.querySelectorAll('button').forEach(b => b.remove()); lista.forEach(t => esempio(t, inizio, DESTRA));
      };
      this._esempi(ESEMPI);
      ESEMPI.slice(0, 2).forEach(t => esempio(t, r.querySelector('.lancio .scelte')));
      r.querySelector('.campo').addEventListener('click', () => { this._apri(); this._campo.focus(); });
      r.querySelector('.tondo').addEventListener('click', () => this._foglio.close());
      r.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const t = this._campo.value.trim(); if (t) { this._campo.value = ''; if (this._foglio.matches(':modal')) this._campo.blur(); this._chiedi(t); } });   // sul telefono la tastiera si abbassa, per leggere la risposta
      // sul telefono la tastiera copre il fondo: il riquadro le si appoggia sopra e sta in quello che si vede
      this._misura = () => {
        if (!this._foglio.matches(':modal')) return;
        const v = window.visualViewport, alta = v ? v.height : innerHeight, tastiera = document.documentElement.clientHeight - alta > 120;
        this._foglio.style.setProperty('--alta', alta + 'px'); this._foglio.style.setProperty('--fondo', (v ? v.offsetTop : 0) + alta + 'px');
        this._foglio.style.setProperty('--stacco', tastiera ? '8px' : 'calc(12px + env(safe-area-inset-bottom,0px))');
      };
      // un tocco sulla pagina dietro chiude; il dito fuori dai messaggi non la trascina
      this._foglio.addEventListener('click', e => {
        if (e.target !== this._foglio || !this._foglio.matches(':modal')) return;
        const q = this._foglio.getBoundingClientRect();
        if (e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) this._foglio.close();
      });
      this._foglio.addEventListener('touchmove', e => {
        if (this._foglio.matches(':modal') && e.cancelable && !(this.hasAttribute('scorre') && e.target.closest('.filo'))) e.preventDefault();
      }, {passive: false});
      if (window.visualViewport) { visualViewport.addEventListener('resize', this._misura); visualViewport.addEventListener('scroll', this._misura); }
      this._foglio.addEventListener('close', () => {
        if (this._foglio.open) return;   // dalla testata è passata nell'angolo: non è chiusa davvero
        this._foglio.classList.remove('angolo'); this._esempi(ESEMPI);
        if (!telefono()) { this._foglio.inert = true; this._foglio.show(); this._foglio.inert = false; }   // torna nella testata; inert: senza prendersi il fuoco
        this.dispatchEvent(new CustomEvent('chat-chiusa', {bubbles: true}));
      });
      if (!telefono()) this._foglio.show(); // sul telefono lo apre il tocco
      if (!telefono() && this.shadowRoot.activeElement) this.shadowRoot.activeElement.blur();   // show() mette il fuoco sul primo pulsante
      new ResizeObserver(() => this._scorre()).observe(this._filo);
      lente(r, this._foglio, 26, 130); lente(r, r.querySelector('form'), 29, 26, 'piega-form'); lente(r, r.querySelector('.campo'), 28, 26, 'piega-campo');
      this._mettiVito(); this._cambiaSezione();
    }

    /** Vito nell'angolo sta fuori dalla testata, che scorre via: si attacca in fondo alla pagina. */
    _mettiVito() {
      const casa = this._casa = el('div', {classe: 'vito-angolo'}), r = casa.attachShadow({mode: 'open'});
      r.innerHTML = `<style>${CSS_ANGOLO}</style><div class="posto"><div class="fumetto" role="status"><span class="tempo"></span><button type="button" class="detto"></button><button type="button" class="zitto" aria-label="Non darmi altri consigli">${X}</button></div>
        <button type="button" class="lui" aria-label="Chiedi a Vito che cosa ti serve">${vito(true, true)}</button></div>`;
      this._posto = r.querySelector('.posto'); this._detti = new Set();
      try { this._muto = !!sessionStorage.getItem('vito-zitto'); } catch { /* memoria vietata: parla e basta */ }
      for (const b of r.querySelectorAll('.lui,.detto')) b.addEventListener('click', () => { this._zitto(); this._apri(true); if (!telefono()) this._campo.focus(); });   // sul telefono prima gli esempi: la tastiera li coprirebbe
      r.querySelector('.zitto').addEventListener('click', () => {
        this._zitto(); this._muto = true;
        try { sessionStorage.setItem('vito-zitto', '1'); } catch { /* come sopra */ }
      });
      // segue il mouse con gli occhi
      const pupille = r.querySelector('.pupille');
      if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => {
        if (!this._posto?.classList.contains('qui')) return;
        const q = r.querySelector('.lui').getBoundingClientRect(), x = e.clientX - q.left - q.width / 2, y = e.clientY - q.top - q.height / 4, d = Math.hypot(x, y) || 1, quanto = Math.min(4.5, d / 25);
        pupille.style.transform = `translate(${x / d * quanto}px,${y / d * quanto}px)`;
      }, {passive: true});
      document.body.append(casa); lente(r, r.querySelector('.fumetto'), 20, 60);
    }

    _zitto() { clearTimeout(this._traPoco); clearTimeout(this._basta); this._posto?.classList.remove('parla'); }

    _cambiaSezione() {
      if (!this._posto) return;
      const dove = this.getAttribute('sezione'), c = CONSIGLI[dove], posto = this._posto;
      this._zitto(); posto.classList.toggle('qui', !!c); posto.classList.toggle('pitture', dove === 'pitture');
      if (!c || this._muto || this._detti.has(dove) || (telefono() && dove === 'pitture')) return;   // lì, sul telefono, coprirebbe la descrizione
      this._traPoco = setTimeout(() => {   // solo se ci si ferma: passando di corsa sta zitto
        if (document.body.classList.contains('finestra-aperta')) return;
        this._detti.add(dove);
        posto.querySelector('.detto').textContent = c;
        posto.classList.add('parla');
        this._basta = setTimeout(() => this._zitto(), 5000);
      }, 1200);
    }

    /** L'umore di Vito, uguale nella testata e nell'angolo. */
    _umore(cerca, giu) {
      this._foglio.classList.toggle('lavora', cerca);
      [this.shadowRoot.querySelector('.vito'), this._posto].forEach(v => { v?.classList.toggle('cerca', cerca); v?.classList.toggle('giu', giu); });
    }

    /** Sul telefono il riquadro; sul computer la chat è già nella testata, e si sposta solo se a chiamarla è Vito dall'angolo. */
    _apri(angolo = false) {
      if (this._foglio.matches(':modal') || (!telefono() && !angolo)) return;
      if (this._foglio.open) this._foglio.close();
      this._foglio.classList.toggle('angolo', angolo);
      this._esempi(angolo && ['colorificio', 'pitture'].includes(this.getAttribute('sezione')) ? ESEMPI_COLORE : ESEMPI);
      const titolo = this._filo.querySelector('.titolo');
      if (titolo) titolo.textContent = (angolo && CONSIGLI[this.getAttribute('sezione')]) || 'Che cosa ti serve?';
      this._foglio.showModal(); this._foglio.focus(); this._misura(); this._scorre();   // il fuoco al riquadro, non alla X
      if (this._bolla) this._porta(this._bolla);
      this.dispatchEvent(new CustomEvent('chat-aperta', {bubbles: true}));
    }

    _scorre() {
      const si = this._filo.scrollHeight > this._filo.clientHeight + 1;
      this.toggleAttribute('scorre', si); this.toggleAttribute('data-lenis-prevent', si);
    }

    _whatsapp(frase, articoli, testo) {
      const righe = [`Ciao, vi scrivo dal sito. Mi serve: ${frase}`, ...articoli.slice(0, 12).map(nome => `- ${nome}`)];
      return el('a', {classe: 'wa', href: `https://wa.me/${this.getAttribute('whatsapp')}?text=${encodeURIComponent(righe.join('\n'))}`, target: '_blank', rel: 'noopener', html: FUMETTO}, testo);
    }

    /** `seguito`: si è toccata la risposta a una domanda, e si parla ancora di quel lavoro. */
    async _chiedi(testo, seguito) {
      const mio = this._turno = (this._turno || 0) + 1;
      const prima = this._ultima;
      const inizio = this._filo.querySelector('.inizio'), alta = this._foglio.offsetHeight; inizio?.remove();
      if (inizio && !this._foglio.matches(':modal') && !matchMedia('(prefers-reduced-motion:reduce)').matches)   // il foglio si apre dal campo
        this._foglio.animate([{height: alta + 'px'}, {height: this._foglio.offsetHeight + 'px'}], {duration: 420, easing: 'cubic-bezier(.22,1,.36,1)'});
      this._filo.querySelectorAll('.domanda,.attesa').forEach(v => v.remove());   // si risponde solo all'ultima domanda
      const bolla = el('p', {classe: 'mio', testo}), attesa = el('div', {classe: 'attesa', role: 'status', 'aria-label': 'Sto cercando', html: '<i></i><i></i><i></i>'}); attesa.prepend(faccia('cerca'));
      this._bolla = bolla; this._umore(true, false);
      this._filo.append(bolla, attesa); this._porta(bolla);
      let risposta, errore;
      try {
        const r = await fetch(`${this._servizio}/consigli`, {
          method: 'POST', headers: {'Content-Type': 'application/json'}, signal: AbortSignal.timeout(10000),
          body: JSON.stringify({text: (seguito ? seguito.frase : testo).slice(0, LETTERE), previous: seguito ? null : prima?.understood || null, need: seguito ? seguito.needs : null})
        });
        if (r.ok) risposta = await r.json();
        else errore = r.status === 429 ? 'Quante domande! Aspetta un minuto e riprova.' : null;
      } catch { /* servizio fermo o senza linea: si dice qui sotto */ }
      if (mio !== this._turno) return;   // nel frattempo si è chiesto altro
      attesa.remove(); this._umore(false, !risposta);
      const frase = seguito ? seguito.frase : testo;
      if (!risposta) {
        this._filo.append(el('div', {classe: 'suo'}, el('div', {classe: 'dice'}, faccia('giu'), el('p', {testo: errore || 'Adesso non riesco a guardare fra gli articoli. Scrivici su WhatsApp, ti rispondiamo noi.'})), !errore && this._whatsapp(frase, [], 'Chiedi su WhatsApp')));
      } else {
        // chi aveva detto «pitturare il muro» e poi scrive «esterno» sta ancora parlando del muro
        this._ultima = risposta.understood ? risposta : prima;
        this._filo.append(this._suo(risposta, risposta.understood || frase));
      }
      this._porta(bolla); this._scorre();
    }

    /** Porta in alto la domanda, così la risposta si legge dall'inizio. */
    _porta(bolla) {
      this._filo.scrollTo({top: bolla.offsetTop - this._filo.offsetTop - 14, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
    }

    _suo(r, frase) {
      const nomi = r.groups.flatMap(g => g.products.map(p => p.name));
      const lista = r.groups.length > 0 && el(r.kit ? 'ol' : 'ul', {}, ...r.groups.map((g, i) => el('li', {classe: 'gruppo'},
        g.title && el('h3', {testo: (r.kit ? `${i + 1}. ` : '') + g.title}, g.why && el('span', {classe: 'perche', testo: g.why, style: 'font-weight:400'})),
        ...g.products.map(p => el('div', {classe: 'articolo'}, this._foto(p), el('span', {testo: p.name}, p.note && el('small', {testo: p.note})), this._prezzo(p))))));
      const box = el('div', {classe: r.serious ? 'suo serio' : 'suo'}, r.serious ? el('p', {testo: r.text}) : el('div', {classe: 'dice'}, faccia(), el('p', {testo: r.text})), lista,
        r.groups.some(g => g.products.some(p => p.prices?.length)) && el('div', {classe: 'iva', testo: 'Prezzi IVA compresa.'}));
      const domande = el('div', {classe: 'domanda'});
      const mostra = quale => {
        const d = r.questions[quale]; domande.replaceChildren();
        if (!d) { domande.remove(); this._scorre(); return; }
        const rispondi = a => this._chiedi(a, {needs: r.needs, frase: d.after && frase.includes(d.after) ? frase.replace(d.after, `${d.after} ${a}`) : `${frase} ${a}`});
        const scelte = el('div', {classe: 'scelte'}, ...d.answers.map(a => { const b = el('button', {type: 'button', testo: a}); b.addEventListener('click', () => rispondi(a)); return b; }));
        const salta = el('button', {type: 'button', classe: 'salta', testo: 'Non lo so'}); salta.addEventListener('click', () => mostra(quale + 1)); scelte.append(salta);
        domande.append(el('b', {}, d.after && el('small', {testo: d.after}), d.text), scelte);
      };
      if (r.questions.length) { box.append(domande); mostra(0); }
      if (!r.serious) box.append(this._whatsapp(frase, nomi, nomi.length ? 'Chiedi se ci sono, su WhatsApp' : 'Scrivici su WhatsApp'));
      return box;
    }

    /** Il primo prezzo in grande, le confezioni sotto. */
    _prezzo(p) {
      const euro = n => '€ ' + n.toLocaleString('it-IT', {minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? 4 : 2});
      const [primo, ...altri] = p.prices || [];
      if (!primo) return el('span', {classe: 'prezzo'}, el('small', {testo: 'prezzo al banco'}));
      return el('span', {classe: 'prezzo', testo: euro(primo.amount)}, primo.unit && el('small', {testo: primo.unit}), ...altri.slice(0, 2).map(a => el('small', {testo: `${euro(a.amount)} ${a.unit || ''}`})));
    }

    _foto(p) {
      const vuota = () => el('span', {classe: 'foto', html: SCATOLA, 'aria-hidden': 'true'});
      if (p.photo == null) return vuota();
      const img = el('img', {classe: 'foto', src: `${this._servizio}/foto/${p.id}?v=${p.photo}`, alt: '', width: 52, height: 52, loading: 'lazy'});
      img.addEventListener('error', () => img.replaceWith(vuota())); return img;
    }
  }
  ChatBottega.lente = lente;   // la usa anche la barra in cima alla pagina
  customElements.define('chat-bottega', ChatBottega);
})();
