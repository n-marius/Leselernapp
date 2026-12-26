// Dialoge: Liste (#/dialoge) und Gespräch (#/dialog/<id>). Regeln: DIALOGE.md, Teil C.
import { S, save, get, put, list } from './store.js';
import { $, $$, esc, icon, ohne, speak, kannSprechen } from './util.js';
import { DB, ladeDialog } from './daten.js';
import { einstellungen } from './einstellungen.js';
import { openBubble, hideBubble, blaseOffen, ladeBekannte, marken } from './wort.js';

const view = $('#view');
const link = id => '#/dialog/' + encodeURIComponent(id);
const ruhe = matchMedia('(prefers-reduced-motion:reduce)');
let G = null; // offenes Gespräch: {d, info, w, ordnung, falsch, ctx}

export const eintrag = id => DB.dialogs?.find(d => d.id === id);
const erreicht = info => info.ends.filter(a => get(`e:${info.id}:${a.id}`));
const gespeichert = info => { const g = get('g:' + info.id); return g?.v === info.v ? g.w : []; };

/* ---------- Liste ---------- */
export function dialoge() {
  const sichtbar = DB.dialogs.filter(d => !d.hidden), hat = l => sichtbar.some(d => d.level === l.id);
  const level = DB.levels.find(l => l.id === S.level && hat(l)) || DB.levels.find(hat);
  const stand = d => {
    const n = erreicht(d).length, [a, b] = d.turns;
    if (n) return `${n} von ${d.ends.length} Ausgängen`;
    return gespeichert(d).length ? 'angefangen' : `${a === b ? a : `${a}–${b}`} Antworten`;
  };
  view.innerHTML = `<div class="page"><header class="top"><h1>Dialoge</h1></header>
    <nav class="stufen" aria-label="Sprachstufe">${DB.levels.map(l => `<button data-level="${esc(l.id)}" aria-pressed="${l === level}" ${hat(l) ? '' : 'disabled'}>${esc(l.name)}</button>`).join('')}</nav>
    <ul class="dialoge">${sichtbar.filter(d => d.level === level?.id).sort((a, b) => a.step - b.step || (a.id < b.id ? -1 : 1)).map(d =>
      `<li><a href="${link(d.id)}"><strong lang="uk">${esc(d.title)}</strong><span>${esc(d.titleDe)}</span><p>${esc(d.desc)}</p><em>${stand(d)}</em></a></li>`).join('')}</ul></div>`;
  $$('[data-level]').forEach(b => b.onclick = () => { S.level = b.dataset.level; save(); dialoge(); });
}

/* ---------- Gespräch ---------- */
export async function dialog(id) {
  const info = eintrag(id), d = await ladeDialog(id);
  if (location.hash !== link(id)) return;
  view.innerHTML = `<div class="gespraech">
    <header class="bar"><a href="#/dialoge" aria-label="Zu den Dialogen">${icon('zurueck')}</a><span lang="uk">${esc(d.title)}</span>
      <div><button data-act="undo" aria-label="Schritt zurück">${icon('rueckgaengig')}</button><button data-act="aa" aria-label="Darstellung" class="aa">Aa</button></div></header>
    <div class="stage"><div class="verlauf"></div></div></div>`;
  G = { d, info, w: [...gespeichert(info)], ordnung: {}, falsch: new Set(), ctx: null };
  $('[data-act=undo]').onclick = () => { if (G.w.length) { G.w.pop(); merke(); zeichne('letzte'); } };
  $('[data-act=aa]').onclick = () => { hideBubble(); einstellungen(mitText => { if (G && mitText) zeichne(); else if (G) ladeBekannte(G.ctx); }); };
  $('.verlauf').addEventListener('scroll', () => blaseOffen() && hideBubble(), { passive: true });
  zeichne('letzte');
}
export function verlasseDialog() { G = null; }
export function auffrischen() { if (G) ladeBekannte(G.ctx); }
const merke = () => put('g:' + G.info.id, { v: G.info.v, w: [...G.w] });

/** Verlauf und Merker entstehen allein durch Nachspielen der gewählten Antworten. */
function spiele() {
  const { d, w } = G, merker = {}, verlauf = [];
  const passt = z => Object.entries(z.if || {}).every(([k, v]) => v.includes(merker[k]));
  const sagt = zeilen => (zeilen || []).filter(passt).forEach(z => verlauf.push({ ...z, ich: false }));
  let knoten = d.nodes[d.start];
  for (let i = 0; i < w.length; i++) {
    const o = knoten.options?.[w[i]];
    if (!o?.ok) { w.length = i; break; }
    sagt(knoten.lines);
    verlauf.push({ id: o.id, tokens: o.tokens, ich: true });
    Object.assign(merker, o.set);
    sagt(o.reply);
    knoten = d.nodes[o.to];
  }
  sagt(knoten.lines);
  return { verlauf, knoten, name: Object.keys(d.nodes).find(n => d.nodes[n] === knoten) };
}
const mische = n => [...Array(n).keys()].map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

function zeichne(ziel) {
  hideBubble();
  const { d, info } = G, { verlauf, knoten, name } = spiele(), box = $('.verlauf'), oben = box.scrollTop;
  const words = [], stellen = [];
  const satz = (zeile) => {
    let n = 0;
    return zeile.tokens.map(x => {
      if (typeof x === 'string') return esc(x);
      words.push(x); stellen.push(`m:${info.id}:${zeile.id}.${n++}`);
      return `<span class="w">${esc(S.set.stress && x.s || x.t)}</span>`;
    }).join('');
  };
  const blase = z => z.ich
    ? `<div class="rede ich" lang="uk"><p>${satz(z)}</p></div>`
    : `<div class="rede" lang="uk"><p>${satz(z)}</p>${kannSprechen ? `<button class="ton" data-zeile="${esc(z.id)}" aria-label="Vorlesen">${icon('ton')}</button>` : ''}</div>`;
  const teile = [`<div class="lage-de"><p>${esc(d.scene)}</p><p><b lang="uk">${esc(d.partner.name)}</b> · ${esc(d.partner.role)}</p></div>`, ...verlauf.map(blase)];
  if (knoten.end) {
    put(`e:${info.id}:${name}`, 1);
    const da = erreicht(info);
    teile.push(`<section class="schluss"><h2 lang="uk">Кінець</h2><p><b>${esc(knoten.end)}</b></p>
      <p class="muted">${da.length} von ${info.ends.length} Ausgängen erreicht: ${da.map(a => esc(a.name)).join(', ')}</p>
      <button class="btn voll" data-act="neu">Noch einmal</button><a class="btn still" href="#/dialoge">Zu den Dialogen</a></section>`);
  } else {
    G.ordnung[name] ||= mische(knoten.options.length);
    teile.push(`<div class="wahl">${G.ordnung[name].map(i => {
      const o = knoten.options[i], falsch = G.falsch.has(o.id);
      return `<div class="antwort${falsch ? ' no' : ''}" lang="uk"><p>${satz(o)}</p><button data-i="${i}" aria-label="Diese Antwort wählen" ${falsch ? 'disabled' : ''}>${icon('pfeil')}</button></div>`;
    }).join('')}</div>`);
  }
  box.innerHTML = teile.join('');
  box.scrollTop = oben;
  G.ctx = {
    id: info.id, words, els: $$('.w', box), idioms: d.idioms, lemmas: d.lemmas, stelle: i => stellen[i], bekannt: G.ctx?.bekannt,
    getippt: () => stellen.flatMap((s, i) => { const k = get(s); return k && (words[i].k === k || k.endsWith('|IDIOM') && words[i].i) ? [i] : []; }),
  };
  marken(G.ctx);
  ladeBekannte(G.ctx);
  $('[data-act=undo]').disabled = !G.w.length;
  box.onclick = e => {
    const w = e.target.closest('.w');
    if (w) return openBubble(w, G.ctx);
    hideBubble();
  };
  $$('.wahl button', box).forEach(b => b.onclick = e => {
    e.stopPropagation(); hideBubble();
    const i = +b.dataset.i, o = knoten.options[i];
    if (!o.ok) { G.falsch.add(o.id); b.disabled = true; b.closest('.antwort').classList.add('no'); return; }
    G.w.push(i); merke(); zeichne('neu');
  });
  $$('.ton', box).forEach(b => b.onclick = e => { e.stopPropagation(); speak(verlauf.find(z => z.id === b.dataset.zeile).tokens.map(x => typeof x === 'string' ? x : x.t).join('')); });
  $('[data-act=neu]', box)?.addEventListener('click', () => { G.w = []; G.falsch.clear(); G.ordnung = {}; merke(); box.scrollTop = 0; zeichne(); });
  if (!ziel) return;
  const eigene = $$('.rede.ich', box).at(-1);
  if (!eigene) { box.scrollTop = 0; return; }
  // Neues kurz einblenden und so rollen, dass die eigene Antwort oben bleibt
  if (ziel === 'neu') for (let e = eigene; e; e = e.nextElementSibling) e.classList.add('frisch');
  box.scrollTo({ top: eigene.offsetTop - 8, behavior: ziel === 'neu' && !ruhe.matches ? 'smooth' : 'auto' });
}
