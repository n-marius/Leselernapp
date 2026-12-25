import { S, get, put, list } from './store.js';
import { $, $$, esc, icon, bare, speak, kannSprechen, openSheet, closeSheet, sheetOffen } from './util.js';
import { zier } from './cover.js';
import { DB, entry, ladeText, istFertig, setzeFertig, leseort, naechster } from './daten.js';
import { einstellungen } from './einstellungen.js';
import { schreibStand } from './schreiben.js';

const view = $('#view'), bubble = $('#bubble');
let R = null; // geöffneter Text: {text, words, els, col[], kap[], pages, page, je, step}
export const offen = () => R?.text.id;

export async function reader(id) {
  const text = await ladeText(id);
  if (!location.hash.startsWith('#/read/' + encodeURIComponent(id))) return; // inzwischen weitergeblättert
  const buch = text.kind === 'buch';
  let pos = 0;
  const words = [];
  const html = text.blocks.map(b => {
    const inhalt = b.tokens.map(x => {
      if (typeof x === 'string') return esc(x);
      words.push(x);
      return `<span class="w" data-p="${pos++}">${esc(S.set.stress && x.s || x.t)}</span>`;
    }).join('');
    const rede = typeof b.tokens[0] === 'string' && b.tokens[0].startsWith('—');
    return b.type === 'h' ? `<h2 class="${buch ? 'kapitel' : ''}">${inhalt}</h2>` : `<p${rede ? ' class="rede"' : ''}>${inhalt}</p>`;
  }).join('');
  const weiter = naechster(id), fragen = text.questions?.length;
  view.innerHTML = `<div class="reader">
    <header class="bar"><button data-act="back" aria-label="Zur Bibliothek">${icon('zurueck')}</button><span lang="uk">${esc(text.title)}</span>
      <div>${text.blocks.some(b => b.type === 'h') ? `<button data-act="toc" aria-label="Inhalt">${icon('inhalt')}</button>` : ''}<button data-act="aa" aria-label="Darstellung" class="aa">Aa</button></div></header>
    <div class="stage"><article class="flow still" lang="uk">
      <header class="titel${buch ? ' seite' : ''}"><h1>${esc(text.title)}</h1><p lang="de">${esc(text.titleDe)}</p>${zier(text)}</header>
      ${html}
      <i class="sentinel"></i>
      <section class="ende" lang="de">${zier(text)}<h2 lang="uk">Кінець</h2>
        <button class="btn" data-act="done"></button>
        ${fragen ? `<button class="btn" data-act="quiz">Verständnistest<small>${esc(testStand(id, fragen))}</small></button>` : ''}
        ${text.exercises?.length ? '<button class="btn" data-act="write"></button>' : ''}
        ${weiter ? `<button class="btn still" data-act="next">Weiter mit <span lang="uk">${esc(weiter.title)}</span></button>` : ''}
        ${text.source ? `<p class="quelle">Quellen: ${esc(text.source)}</p>` : ''}
      </section></article></div>
    <footer class="fuss"><span class="kap" lang="uk"></span><span class="nr"></span><span class="rest"></span></footer></div>`;
  R = { text, words, els: $$('.flow .w'), page: 0, pages: 1 };
  marken();
  ladeBekannte();
  $('[data-act=back]').onclick = () => location.hash = '#/';
  $('[data-act=aa]').onclick = () => { hideBubble(); einstellungen(neuGesetzt); };
  $('[data-act=toc]')?.addEventListener('click', inhalt);
  $('[data-act=quiz]')?.addEventListener('click', () => location.hash = '#/test/' + encodeURIComponent(id));
  $('[data-act=write]')?.addEventListener('click', () => location.hash = '#/write/' + encodeURIComponent(id));
  $('[data-act=next]')?.addEventListener('click', () => location.hash = '#/read/' + encodeURIComponent(weiter.id));
  $('[data-act=done]').onclick = () => { setzeFertig(text, !istFertig(text)); fertigKnopf(); };
  fertigKnopf();
  gesten($('.stage'));
  const hier = R;
  layout(leseort(text));
  document.fonts?.ready.then(() => R === hier && layout(leseort(text)));
}
export function verlassen() { hideBubble(); R = null; }
const testStand = (id, n) => get('q:' + id) ? `zuletzt ${get('q:' + id)}` : `${n} Fragen`;
function fertigKnopf() {
  const b = $('[data-act=done]'), ja = istFertig(R.text);
  b.classList.toggle('an', ja);
  b.innerHTML = ja ? `${icon('haken')}Vollständig verstanden` : 'Als vollständig verstanden markieren';
  const s = $('[data-act=write]');
  if (s) { s.disabled = !ja; s.innerHTML = `Schreiben<small>${esc(ja ? schreibStand(R.text.id, R.text.exercises.length) : 'nach dem Verstehen')}</small>`; }
}

/* ---------- Bekannte Wörter ---------- */
// Grundform → Formangaben aus allen anderen als verstanden markierten Texten
export async function ladeBekannte() {
  const hier = R, bekannt = new Map();
  if (!hier) return;
  const andere = S.set.known === false ? [] : DB.texts.filter(t => t.id !== hier.text.id && istFertig(t));
  for (const t of await Promise.all(andere.map(t => ladeText(t.id).catch(() => null)))) {
    for (const x of t?.blocks.flatMap(b => b.tokens) || []) {
      if (typeof x === 'string' || x.k.endsWith('|PROPN')) continue;
      if (!bekannt.has(x.k)) bekannt.set(x.k, new Set());
      bekannt.get(x.k).add(x.m || '');
    }
  }
  if (R !== hier) return;
  R.bekannt = bekannt;
  marken();
}

/* ---------- Angetippte Stellen ---------- */
// Stellen sind Wortnummern. Wurde der Text inzwischen überarbeitet, gilt das nächstgelegene gleiche Wort.
export function marken() {
  if (!R) return;
  // gespeicherte Wörter gelten in allen Texten: gleiche Form durchgezogen, andere Form gepunktet
  const gemerkt = new Map(list('w:').map(([k, v]) => [k, new Set(v.forms.map(f => f.m))]));
  R.els.forEach((e, i) => {
    const w = R.words[i], gruen = R.bekannt?.get(w.k), gelb = gemerkt.get(w.k);
    e.classList.remove('seen', 'gelb', 'gelb-anders', 'bekannt', 'anders');
    if (gruen) e.classList.add(gruen.has(w.m || '') ? 'bekannt' : 'anders');
    if (gelb) e.classList.add(!gelb.size || gelb.has(w.m || '') ? 'gelb' : 'gelb-anders');
  });
  for (const id in R.text.idioms) {
    const nr = R.words.flatMap((w, i) => w.i === id ? [i] : []);
    if (nr.length && gemerkt.has(idiomKey(nr))) nr.forEach(i => R.els[i].classList.add('gelb'));
  }
  for (const [p, k] of list(`m:${R.text.id}:`)) {
    const passt = i => R.words[i] && (R.words[i].k === k || k.endsWith('|IDIOM') && R.words[i].i);
    let i = +p;
    for (let d = 0; d < 40 && !passt(i); d++) i = passt(+p + d) ? +p + d : +p - d;
    if (passt(i)) R.els[i].classList.add('seen');
  }
}
const idiomKey = nr => nr.map((p, i) => (i ? p === nr[i - 1] + 1 ? ' ' : ' … ' : '') + R.words[p].t).join('').toLowerCase() + '|IDIOM';

/* ---------- Seiten ---------- */
function layout(anker) {
  if (!R) return;
  const flow = $('.flow'), breite = $('.stage').clientWidth;
  flow.classList.add('still');
  const je = breite >= 900 && breite > innerHeight ? 2 : 1; // Querformat auf dem iPad: Doppelseite
  const step = Math.floor(breite / je), gap = Math.max(je > 1 ? 88 : breite < 500 ? 48 : 112, step - 33 * S.set.size), col = step - gap;
  Object.assign(flow.style, { transform: 'none', width: col + 'px', columnWidth: col + 'px', columnGap: gap + 'px', marginLeft: gap / 2 + 'px' });
  const x0 = flow.getBoundingClientRect().left;
  const spalte = el => Math.max(0, Math.floor((el.getClientRects()[0].left - x0 + 2) / step));
  R.je = je; R.step = step;
  R.col = R.els.map(spalte);
  R.kap = $$('.flow > h2').map(h => ({ titel: h.textContent, seite: spalte(h) }));
  R.pages = spalte($('.sentinel', flow)) + 1;
  R.ende = spalte($('.ende', flow));
  go(anker ? R.col[Math.min(anker, R.col.length - 1)] : 0);
  void flow.offsetWidth;
  flow.classList.remove('still');
}
function go(n) {
  const { je, step, pages, ende } = R;
  R.page = Math.floor(Math.max(0, Math.min(ende, n)) / je) * je;
  $('.flow').style.transform = `translate3d(${-R.page * step}px,0,0)`;
  const letzte = Math.min(R.page + je, pages), amEnde = R.page >= pages;
  $('.nr').textContent = amEnde ? '' : je > 1 && letzte > R.page + 1 ? `${R.page + 1}–${letzte} von ${pages}` : `${R.page + 1} von ${pages}`;
  const i = R.kap.findLastIndex(k => k.seite < R.page + je), k = R.kap[i];
  $('.kap').textContent = k && !amEnde ? k.titel : '';
  const bis = (R.kap[i + 1]?.seite ?? pages) - letzte;
  $('.rest').textContent = amEnde || pages < 3 || i < 0 && R.kap.length ? '' : bis <= 0 ? (R.kap.length > 1 ? 'Kapitelende' : 'letzte Seite') : `noch ${bis} ${bis > 1 ? 'Seiten' : 'Seite'}`;
}
function turn(d) {
  hideBubble();
  const alt = R.page;
  go(R.page + d * R.je);
  if (R.page !== alt) merken();
}
function merken() { // erstes Wort der Seite als Lesezeichen; am Ende das letzte Wort
  let i = R.col.findIndex(c => c >= R.page);
  if (i < 0) i = R.words.length - 1;
  put('p:' + R.text.id, { w: R.page ? i : 0, n: R.words.length });
}
export function fernPosition() { // auf dem anderen Gerät weitergelesen
  if (R && !sheetOffen() && !B) { const i = leseort(R.text); if (R.col[i] !== undefined && Math.floor(R.col[i] / R.je) * R.je !== R.page && R.page < R.pages) layout(i); }
}
function neuGesetzt(mitText) {
  if (!R) return;
  if (mitText) R.els.forEach((e, i) => e.textContent = S.set.stress && R.words[i].s || R.words[i].t);
  ladeBekannte();
  layout(leseort(R.text));
}
function inhalt() {
  hideBubble();
  const akt = R.kap.findLastIndex(k => k.seite < R.page + R.je);
  const body = openSheet(`<ol class="toc">${R.kap.map((k, i) => `<li><button data-i="${i}" class="${i === akt ? 'on' : ''}"><span lang="uk">${esc(k.titel)}</span><i>${k.seite + 1}</i></button></li>`).join('')}</ol>`, 'Inhalt');
  $$('button', body).forEach(b => b.onclick = () => { closeSheet(); go(R.kap[b.dataset.i].seite); merken(); });
}

/* ---------- Gesten ---------- */
function gesten(stage) {
  let x0, y0, t0, id = null, zieht = false, klickSperre = 0;
  const flow = $('.flow', stage);
  stage.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; zieht = false; });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0;
    if (!zieht && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - y0)) { zieht = true; hideBubble(); flow.classList.add('still'); stage.setPointerCapture(id); }
    if (zieht) {
      const rand = (dx > 0 && R.page === 0) || (dx < 0 && R.page + R.je > R.ende);
      flow.style.transform = `translate3d(${-R.page * R.step + (rand ? dx / 4 : dx)}px,0,0)`;
    }
  });
  const los = e => {
    if (e.pointerId !== id) return;
    id = null;
    if (!zieht) return;
    klickSperre = e.timeStamp + 60;
    const dx = e.clientX - x0, schnell = Math.abs(dx) / (e.timeStamp - t0) > .35;
    flow.classList.remove('still');
    if (e.type === 'pointerup' && (Math.abs(dx) > R.step * R.je / 3 || schnell && Math.abs(dx) > 24)) turn(dx < 0 ? 1 : -1); else go(R.page);
  };
  stage.addEventListener('pointerup', los);
  stage.addEventListener('pointercancel', los);
  stage.addEventListener('click', e => {
    if (e.timeStamp < klickSperre || e.target.closest('button')) return;
    const w = e.target.closest('.w');
    if (w) return openBubble(w);
    if (B) return hideBubble(); // Tipp daneben schließt nur
    const b = stage.clientWidth;
    if (e.clientX < b * .2) turn(-1); else if (e.clientX > b * .8) turn(1);
  });
}
addEventListener('keydown', e => {
  if (!R || sheetOffen()) return;
  if (e.key === 'ArrowRight' || e.key === ' ' && e.target === document.body) turn(1);
  if (e.key === 'ArrowLeft') turn(-1);
  if (e.key === 'Escape') hideBubble();
});
let uhr;
addEventListener('resize', () => { clearTimeout(uhr); uhr = setTimeout(() => { if (R) { hideBubble(); layout(leseort(R.text)); } }, 120); });

/* ---------- Wortblase ---------- */
let B = null; // {el, token, els, gruppe, key}
function openBubble(el) {
  if (B?.els.includes(el)) return hideBubble();
  hideBubble();
  const pos = +el.dataset.p, token = R.words[pos], gruppe = token.i && R.text.idioms?.[token.i];
  const els = gruppe ? R.els.filter((_, i) => R.words[i].i === token.i) : [el];
  const nr = els.map(w => +w.dataset.p);
  const key = gruppe ? idiomKey(nr) : token.k;
  B = { el, token, els, gruppe, key };
  els.forEach(w => w.classList.add('active', 'seen'));
  // Angetipptes bleibt an dieser Stelle dauerhaft unterstrichen (grau, solange nicht gespeichert)
  nr.forEach(p => put(`m:${R.text.id}:${p}`, key));
  marken();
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
  const { token, gruppe, key } = B, k = 'w:' + key, alt = get(k);
  if (alt) put(k, null);
  else put(k, gruppe ? { at: Date.now(), de: gruppe.de, forms: [], info: gruppe.info || '' }
    : { at: Date.now(), de: R.text.lemmas?.[key] || token.de, forms: [{ t: token.t.toLowerCase(), de: token.de, m: token.m || '' }] });
  marken();
  drawBubble();
}
export function hideBubble() {
  if (!B) return;
  B.els.forEach(w => w.classList.remove('active'));
  B = null; bubble.hidden = true;
}
document.addEventListener('click', e => { if (B && !e.target.closest('#bubble,.stage')) hideBubble(); }, true);
