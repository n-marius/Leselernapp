// Wortblase und Markierungen, gemeinsam für Reader und Dialoge.
// Kontext: { id, words: [Token], els: [Span], idioms, lemmas, stelle(i) → Schlüssel m:…, getippt() → Stellen, bekannt }
import { S, get, put, list } from './store.js';
import { $, esc, icon, bare, speak, kannSprechen } from './util.js';
import { DB, entry, ladeText, istFertig } from './daten.js';

const bubble = $('#bubble');
let B = null; // {ctx, el, token, els, gruppe, key}
export const blaseOffen = () => !!B;

/* ---------- Bekannte Wörter ---------- */
// Grundform → Formangaben aus allen anderen als verstanden markierten Texten
export async function ladeBekannte(ctx) {
  const bekannt = new Map();
  const andere = S.set.known === false ? [] : DB.texts.filter(t => t.id !== ctx.id && istFertig(t));
  for (const t of await Promise.all(andere.map(t => ladeText(t.id).catch(() => null)))) {
    for (const x of t?.blocks.flatMap(b => b.tokens) || []) {
      if (typeof x === 'string' || x.k.endsWith('|PROPN')) continue;
      if (!bekannt.has(x.k)) bekannt.set(x.k, new Set());
      bekannt.get(x.k).add(x.m || '');
    }
  }
  ctx.bekannt = bekannt;
  marken(ctx);
}

export function marken(ctx) {
  // gespeicherte Wörter gelten überall: gleiche Form durchgezogen, andere Form gepunktet
  const gemerkt = new Map(list('w:').map(([k, v]) => [k, new Set(v.forms.map(f => f.m))]));
  ctx.els.forEach((e, i) => {
    const w = ctx.words[i], gruen = ctx.bekannt?.get(w.k), gelb = gemerkt.get(w.k);
    e.classList.remove('seen', 'gelb', 'gelb-anders', 'bekannt', 'anders');
    if (gruen) e.classList.add(gruen.has(w.m || '') ? 'bekannt' : 'anders');
    if (gelb) e.classList.add(!gelb.size || gelb.has(w.m || '') ? 'gelb' : 'gelb-anders');
  });
  for (const id in ctx.idioms) {
    const nr = ctx.words.flatMap((w, i) => w.i === id ? [i] : []);
    if (nr.length && gemerkt.has(idiomKey(ctx, nr))) nr.forEach(i => ctx.els[i].classList.add('gelb'));
  }
  for (const i of ctx.getippt()) ctx.els[i].classList.add('seen');
}
const idiomKey = (ctx, nr) => nr.map((p, i) => (i ? p === nr[i - 1] + 1 ? ' ' : ' … ' : '') + ctx.words[p].t).join('').toLowerCase() + '|IDIOM';

/* ---------- Wortblase ---------- */
export function openBubble(el, ctx) {
  if (B?.els.includes(el)) return hideBubble();
  hideBubble();
  const pos = ctx.els.indexOf(el), token = ctx.words[pos], gruppe = token.i && ctx.idioms?.[token.i];
  const nr = gruppe ? ctx.words.flatMap((w, i) => w.i === token.i ? [i] : []) : [pos];
  const els = nr.map(i => ctx.els[i]);
  const key = gruppe ? idiomKey(ctx, nr) : token.k;
  B = { ctx, el, token, els, gruppe, key };
  els.forEach(w => w.classList.add('active', 'seen'));
  // Angetipptes bleibt an dieser Stelle dauerhaft unterstrichen (grau, solange nicht gespeichert)
  nr.forEach(p => put(ctx.stelle(p), key));
  marken(ctx);
  drawBubble();
}
function drawBubble() {
  const { token, el, gruppe, key } = B, e = entry(token.k), gemerkt = !!get('w:' + key);
  const fest = (e.eigenschaften || []).filter(([n]) => /Geschlecht|Aspekt/.test(n)).map(x => x[1]);
  const grund = bare(token.k);
  const info = gruppe
    ? ['Wendung' + (gruppe.info ? ' · ' + gruppe.info : ''), `${token.t}: ${token.de}`]
    : [[e.wortart, ...fest, token.m].filter(Boolean).join(' · '), grund.toLowerCase() !== token.t.toLowerCase() ? `Grundform: ${grund}` : ''];
  bubble.innerHTML = `<button class="merk" aria-pressed="${gemerkt}" aria-label="${gemerkt ? 'Aus der Wortliste entfernen' : 'In der Wortliste speichern'}">
      <span class="tr">${esc(gruppe ? gruppe.de : token.de)}</span>${info.filter(Boolean).map(x => `<span class="gr">${esc(x)}</span>`).join('')}</button>
    ${kannSprechen ? `<button class="say" aria-label="Vorlesen">${icon('ton')}</button>` : ''}<i class="pfeil"></i>`;
  bubble.classList.toggle('saved', gemerkt);
  bubble.hidden = false;
  $('.merk', bubble).onclick = umschalten;
  $('.say', bubble)?.addEventListener('click', () => speak(gruppe ? bare(key).replace(/ … /g, ' ') : token.t));
  const r = el.getClientRects()[0], w = bubble.offsetWidth, h = bubble.offsetHeight, mitte = r.left + r.width / 2;
  const links = Math.max(10, Math.min(innerWidth - w - 10, mitte - w / 2)), unten = r.top - h - 12 < 8;
  bubble.style.left = links + 'px';
  bubble.style.top = (unten ? r.bottom + 12 : r.top - h - 12) + 'px';
  bubble.classList.toggle('unten', unten);
  $('.pfeil', bubble).style.left = Math.max(16, Math.min(w - 16, mitte - links)) + 'px';
}
function umschalten() {
  const { ctx, token, gruppe, key } = B, k = 'w:' + key, alt = get(k);
  if (alt) put(k, null);
  else put(k, gruppe ? { at: Date.now(), de: gruppe.de, forms: [], info: gruppe.info || '' }
    : { at: Date.now(), de: ctx.lemmas?.[key] || token.de, forms: [{ t: token.t.toLowerCase(), de: token.de, m: token.m || '' }] });
  marken(ctx);
  drawBubble();
}
export function hideBubble() {
  if (!B) return;
  B.els.forEach(w => w.classList.remove('active'));
  B = null; bubble.hidden = true;
}
document.addEventListener('click', e => { if (B && !e.target.closest('#bubble,.stage')) hideBubble(); }, true);
