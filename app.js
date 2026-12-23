'use strict';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const view = $('#view'), bubble = $('#bubble'), sheet = $('#sheet');
const A6_CHARS = 1000; // Zeichen je Seite eines gedruckten A6-Buchs in Normalschrift
const FONTS = { newyork: ['New York', 'ui-serif,"New York",Georgia,serif'], georgia: ['Georgia', 'Georgia,serif'], times: ['Times', '"Times New Roman",serif'], sf: ['San Francisco', '-apple-system,system-ui,sans-serif'] };
const THEMES = { white: '#ffffff', paper: '#f6f4ef', sepia: '#f1e6d0', grey: '#3a3a3c', black: '#000000' };
const KEY = 'chytay.v1';

/* Zustand: marks = angetippte Stellen {textId:{pos:key}}, words = zentrale Liste */
const fresh = () => ({ marks: {}, words: {}, known: {}, done: {}, place: {}, quiz: {}, level: 'a1.1', set: { font: 'newyork', size: 21, lh: 1.7, theme: 'paper', stress: false } });
let S = fresh();
try { const old = JSON.parse(localStorage.getItem(KEY)); if (old) S = { ...S, ...old, set: { ...S.set, ...old.set } }; } catch {}
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

let DB, DICT;
const entry = k => DICT[k] || { lemma: k.split('|')[0], eigenschaften: [], tabellen: [] };
const bare = k => k.split('|')[0];
const tokensOf = t => t.blocks.flatMap(b => b.tokens);
const a6Pages = t => Math.max(1, Math.ceil(tokensOf(t).reduce((n, x) => n + (typeof x === 'string' ? x : x.t).length, 0) / A6_CHARS));

function applySettings() {
  document.body.dataset.theme = S.set.theme;
  $('meta[name=theme-color]').content = THEMES[S.set.theme];
  const st = document.documentElement.style;
  st.setProperty('--ff', FONTS[S.set.font][1]);
  st.setProperty('--fs', S.set.size + 'px');
  st.setProperty('--lh', S.set.lh);
}

/* ---------- Bibliothek ---------- */
function library() {
  const level = DB.levels.find(l => l.id === S.level) || DB.levels[0];
  const texts = DB.texts.filter(t => t.level === level.id);
  view.innerHTML = `<div class="page">
    <header class="top"><h1>Читай</h1><div class="counter"><b>${Object.keys(S.known).length}</b><small>bekannte Wörter</small></div></header>
    <div class="chips">${DB.levels.map(l => `<button data-level="${esc(l.id)}" class="${l === level ? 'on' : ''}">${esc(l.name)}</button>`).join('')}</div>
    <p class="muted" style="margin:14px 0 18px">${esc(level.desc)}</p>
    <div class="cards">${texts.map(t => `<a class="book" href="#/read/${encodeURIComponent(t.id)}">
      <div class="t">${esc(t.title)}</div><div class="d">${esc(t.titleDe)}</div>
      <div class="foot">${t.tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}<br>${a6Pages(t)} ${a6Pages(t) > 1 ? 'Seiten' : 'Seite'}${S.done[t.id] ? ' · <span class="done">✓ verstanden</span>' : S.place[t.id] ? ' · begonnen' : ''}</div>
    </a>`).join('') || '<p class="muted">Noch keine Texte.</p>'}</div>
    <h2>Sicherung</h2>
    <p class="muted">Liste und Fortschritt liegen nur auf diesem Gerät.</p>
    <div class="row"><button data-act="export">Sichern</button><button data-act="import">Wiederherstellen</button></div>
    <input type="file" accept="application/json,.json" hidden id="file">
    <p class="muted" style="margin-top:28px;font-size:11px">Beugungsformen: dict_uk (brown-uk) via pymorphy3; Betonung: ukrainian-word-stress (lang-uk)</p>
  </div>`;
  view.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { S.level = b.dataset.level; save(); library(); });
  $('[data-act=export]').onclick = async () => {
    const file = new File([JSON.stringify(S)], `chytay-sicherung-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); URL.revokeObjectURL(a.href);
  };
  $('[data-act=import]').onclick = () => $('#file').click();
  $('#file').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (!d.words || !d.marks) throw 0;
      if (!confirm('Aktuellen Stand durch die Sicherung ersetzen?')) return;
      S = { ...fresh(), ...d, set: { ...fresh().set, ...d.set } }; save(); applySettings(); library();
    } catch { alert('Das ist keine gültige Sicherungsdatei.'); }
  };
}

/* ---------- Reader ---------- */
let R = null; // {text, page, pages, width}
function reader(id) {
  const text = DB.texts.find(t => t.id === id);
  if (!text) { location.hash = '#/'; return; }
  let pos = 0;
  const marks = S.marks[id] || {};
  const html = text.blocks.map(b => {
    const tag = b.type === 'h' ? 'h3' : 'p';
    let out = '';
    b.tokens.forEach(x => {
      if (typeof x === 'string') { out += esc(x); return; }
      const p = pos++;
      out += `<span class="w${marks[p] ? ' saved' : ''}" data-p="${p}">${esc(S.set.stress && x.s || x.t)}</span>`;
    });
    return `<${tag}>${out}</${tag}>`;
  }).join('');
  view.innerHTML = `<div class="reader">
    <div class="bar"><button data-act="back" aria-label="Zurück">‹</button><span>${esc(text.title)}</span><button data-act="aa">Aa</button></div>
    <div class="stage"><div class="pager"><div class="flow still">${html}<div class="end">
      <button class="btn primary" data-act="done"></button>
      ${text.questions?.length ? '<button class="btn" data-act="quiz">Verständnistest</button>' : ''}
      <i class="sentinel"></i></div></div></div></div>
    <div class="pageno"></div></div>`;
  R = { text, words: tokensOf(text).filter(x => typeof x !== 'string'), page: 0, pages: 1 };
  $('[data-act=back]').onclick = () => location.hash = '#/';
  $('[data-act=aa]').onclick = settings;
  $('[data-act=quiz]')?.addEventListener('click', () => quiz(text));
  doneLabel();
  $('[data-act=done]').onclick = () => toggleDone(text);
  gestures($('.stage'));
  layout(S.place[id] || 0);
  document.fonts?.ready.then(() => R?.text === text && layout(S.place[id] || 0));
}
function layout(anchor) {
  const flow = $('.flow'), pager = $('.pager');
  if (!flow) return;
  flow.classList.add('still');
  const width = Math.floor(Math.min(innerWidth - 56, 36 * Math.min(S.set.size, 22)));
  pager.style.width = width + 'px';
  flow.style.width = width + 'px';
  flow.style.columnWidth = width + 'px';
  flow.style.transform = 'none';
  R.width = width + 80;
  const column = el => Math.max(0, Math.floor((el.getClientRects()[0].left - flow.getBoundingClientRect().left + 1) / R.width));
  R.column = column;
  R.pages = column($('.sentinel', flow)) + 1;
  const el = anchor && $(`.w[data-p="${anchor}"]`, flow);
  go(el ? column(el) : 0);
  requestAnimationFrame(() => flow.classList.remove('still'));
}
function go(n) {
  R.page = Math.max(0, Math.min(R.pages - 1, n));
  const flow = $('.flow');
  flow.style.transform = `translateX(${-R.page * R.width}px)`;
  $('.pageno').textContent = `Seite ${R.page + 1} von ${R.pages}`;
}
function turn(d) {
  hideBubble();
  go(R.page + d);
  // erstes Wort der Seite als Lesezeichen merken
  const all = [...document.querySelectorAll('.flow .w')];
  const first = all.find(w => R.column(w) >= R.page) || all.at(-1);
  S.place[R.text.id] = R.page && first ? +first.dataset.p : 0; save();
}
function gestures(stage) {
  let x0, y0, swiped;
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; swiped = false; });
  stage.addEventListener('pointerup', e => {
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { swiped = true; turn(dx < 0 ? 1 : -1); }
  });
  stage.addEventListener('click', e => {
    if (swiped || e.target.closest('button')) return;
    const w = e.target.closest('.w');
    if (w) return openBubble(w);
    if (!bubble.hidden) return hideBubble(); // erster Tipp daneben schließt nur
    if (e.clientX < innerWidth * .22) turn(-1); else if (e.clientX > innerWidth * .78) turn(1);
  });
}
document.addEventListener('keydown', e => { if (R && sheet.hidden) { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); } });
let resizeTimer;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (R) { hideBubble(); layout(S.place[R.text.id] || 0); } }, 150); });

/* ---------- Wortblase ---------- */
let B = null; // {pos, token, els}
function openBubble(el) {
  const pos = +el.dataset.p, token = R.words[pos];
  if (B?.pos === pos) return hideBubble();
  hideBubble();
  // Idiom: alle Teile im selben Block hervorheben, auch getrennt stehende
  const els = token.i ? [...el.parentElement.querySelectorAll('.w')].filter(w => R.words[w.dataset.p].i === token.i) : [el];
  B = { pos, token, el, els };
  els.forEach(w => w.classList.add('active'));
  drawBubble();
}
function drawBubble() {
  const { token, el, pos } = B;
  const idiom = token.i && R.text.idioms?.[token.i];
  const e = entry(token.k);
  const fixed = (e.eigenschaften || []).filter(([n]) => /Geschlecht|Aspekt/.test(n)).map(x => x[1]);
  const info = idiom ? [idiom.info, `${token.t}: ${token.de}`] : [[e.wortart, ...fixed, token.m].filter(Boolean).join(' · '), bare(token.k) !== token.t.toLowerCase() && bare(token.k) !== token.t ? 'Grundform: ' + bare(token.k) : ''];
  bubble.innerHTML = `<div class="tr">${esc(idiom ? idiom.de : token.de)}</div>${info.filter(Boolean).map(x => `<div class="gr">${esc(x)}</div>`).join('')}${window.speechSynthesis ? '<button class="say" aria-label="Vorlesen">▶</button>' : ''}`;
  bubble.classList.toggle('saved', !!S.marks[R.text.id]?.[pos]);
  bubble.hidden = false;
  const r = el.getClientRects()[0], w = bubble.offsetWidth, h = bubble.offsetHeight;
  bubble.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  bubble.style.top = (r.top - h - 8 > 8 ? r.top - h - 8 : r.bottom + 8) + 'px';
}
function hideBubble() {
  if (!B) return;
  B.els.forEach(w => w.classList.remove('active'));
  B = null; bubble.hidden = true;
}
bubble.onclick = e => {
  if (e.target.closest('.say')) return speak(B.els.map(w => R.words[w.dataset.p].t).join(' '));
  const id = R.text.id, { token, pos, els } = B;
  const marks = S.marks[id] ||= {};
  const idiom = token.i && R.text.idioms?.[token.i];
  const listKey = idiom ? `${els.map((w, i) => (i ? (+w.dataset.p === +els[i - 1].dataset.p + 1 ? ' ' : ' … ') : '') + R.words[w.dataset.p].t).join('').toLowerCase()}|IDIOM` : token.k;
  const positions = els.map(w => +w.dataset.p);
  if (marks[pos]) { // erneutes Antippen der gelben Blase nimmt die Speicherung zurück
    positions.forEach(p => delete marks[p]);
    if (!Object.values(S.marks).some(m => Object.values(m).includes(listKey))) delete S.words[listKey];
    els.forEach(w => w.classList.remove('saved'));
  } else {
    positions.forEach(p => marks[p] = listKey);
    const item = S.words[listKey] ||= { at: Date.now(), de: idiom ? idiom.de : token.de, forms: [] };
    if (!idiom && !item.forms.some(f => f.t === token.t.toLowerCase() && f.m === token.m)) item.forms.push({ t: token.t.toLowerCase(), de: token.de, m: token.m || '' });
    if (idiom) item.info = idiom.info || '';
    els.forEach(w => w.classList.add('saved'));
  }
  save(); drawBubble();
};
document.addEventListener('click', e => { if (B && !e.target.closest('#bubble,.stage')) hideBubble(); }, true);
function speak(text) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ''));
  u.lang = 'uk-UA'; u.rate = .85;
  u.voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('uk')) || null;
  speechSynthesis.speak(u);
}

/* ---------- Sheets ---------- */
function openSheet(html) { hideBubble(); $('.body', sheet).innerHTML = html; sheet.hidden = false; $('.body', sheet).scrollTop = 0; }
function closeSheet() { sheet.hidden = true; }
$('.close', sheet).onclick = $('.backdrop', sheet).onclick = closeSheet;

function settings() {
  const s = S.set;
  openSheet(`<h2>Schriftgröße</h2><div class="row"><button data-size="-1" style="font-size:14px">A</button><button data-size="1" style="font-size:24px">A</button></div>
  <h2>Schriftart</h2><div class="row">${Object.entries(FONTS).map(([k, [n, f]]) => `<button data-font="${k}" class="${s.font === k ? 'on' : ''}" style='font-family:${f}'>${n}</button>`).join('')}</div>
  <h2>Zeilenabstand</h2><div class="row">${[[1.45, 'eng'], [1.7, 'normal'], [2, 'weit']].map(([v, n]) => `<button data-lh="${v}" class="${s.lh === v ? 'on' : ''}">${n}</button>`).join('')}</div>
  <h2>Hintergrund</h2><div class="row">${Object.keys(THEMES).map(k => `<button class="swatch${s.theme === k ? ' on' : ''}" data-c="${k}" aria-label="${k}">Аа</button>`).join('')}</div>
  <h2>Betonungszeichen</h2><div class="row">${[[false, 'aus'], [true, 'an']].map(([v, n]) => `<button data-stress="${v}" class="${s.stress === v ? 'on' : ''}">${n}</button>`).join('')}</div>`);
  sheet.querySelectorAll('.body button').forEach(b => b.onclick = () => {
    const d = b.dataset;
    if (d.size) s.size = Math.max(16, Math.min(34, s.size + 2 * d.size));
    if (d.font) s.font = d.font;
    if (d.lh) s.lh = +d.lh;
    if (d.c) s.theme = d.c;
    if (d.stress) s.stress = d.stress === 'true';
    save(); applySettings();
    const anchor = S.place[R.text.id] || 0;
    if (d.stress) { reader(R.text.id); } else layout(anchor);
    settings();
  });
}

function doneLabel() { $('[data-act=done]').textContent = S.done[R.text.id] ? '✓ Verstanden (zurücknehmen)' : 'Als vollständig verstanden markieren'; }
function toggleDone(text) {
  if (S.done[text.id]) delete S.done[text.id]; else S.done[text.id] = Date.now();
  // Zähler aus allen verstandenen Texten neu bilden: einzigartige Grundformen ohne Eigennamen
  S.known = {};
  DB.texts.filter(t => S.done[t.id]).forEach(t => tokensOf(t).forEach(x => { if (x.k && !x.k.endsWith('|PROPN')) S.known[x.k] = 1; }));
  save(); doneLabel();
}

function quiz(text) {
  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const qs = text.questions.map(q => ({ q: q.q, right: q.options[0], options: shuffle([...q.options]) }));
  openSheet(`<h2>Verständnistest</h2>${qs.map((q, i) => `<div class="q" data-q="${i}"><p>${esc(q.q)}</p>${q.options.map((o, j) => `<button data-o="${j}">${esc(o)}</button>`).join('')}</div>`).join('')}<div class="result"></div>`);
  let answered = 0, right = 0;
  sheet.querySelectorAll('.q button').forEach(b => b.onclick = () => {
    const box = b.closest('.q'), q = qs[box.dataset.q];
    if (box.dataset.locked) return;
    box.dataset.locked = 1; answered++;
    const ok = q.options[b.dataset.o] === q.right;
    b.classList.add(ok ? 'ok' : 'no');
    if (ok) right++; else box.querySelectorAll('button')[q.options.indexOf(q.right)].classList.add('ok');
    if (answered === qs.length) {
      S.quiz[text.id] = `${right}/${qs.length}`; save();
      const r = $('.result', sheet);
      r.innerHTML = `<p style="text-align:center">${right} von ${qs.length} richtig</p><button class="btn">Test wiederholen</button>`;
      $('button', r).onclick = () => quiz(text);
    }
  });
}

/* ---------- Wörterliste ---------- */
function words() {
  const items = Object.entries(S.words).sort((a, b) => b[1].at - a[1].at);
  view.innerHTML = `<div class="page"><header class="top"><h1>Wörter</h1><div class="counter"><b>${items.length}</b><small>gespeichert</small></div></header>
    <input type="search" placeholder="Suchen" autocomplete="off" autocapitalize="off">
    <ul class="words"></ul>${items.length ? '' : '<p class="muted">Tippe im Text ein Wort an und dann auf die Blase, um es zu speichern.</p>'}</div>`;
  const draw = f => {
    $('ul.words').innerHTML = items.filter(([k, v]) => !f || `${bare(k)} ${v.de} ${entry(k).de || ''}`.toLowerCase().includes(f)).map(([k, v]) =>
      `<li data-k="${esc(k)}"><b>${esc(bare(k))}</b><span>${esc(v.de)}</span></li>`).join('');
    document.querySelectorAll('li[data-k]').forEach(li => li.onclick = () => detail(li.dataset.k));
  };
  draw('');
  $('input[type=search]').oninput = e => draw(e.target.value.trim().toLowerCase());
}
function detail(k) {
  const item = S.words[k], e = entry(k), idiom = k.endsWith('|IDIOM');
  const seen = new Set(item.forms.map(f => f.t));
  const plain = s => s.replace(/\u0301/g, '').toLowerCase();
  const props = idiom ? [['Art', 'Wendung'], ...(item.info ? [['Hinweis', item.info]] : [])] : [['Wortart', e.wortart], ...(e.eigenschaften || [])].filter(x => x[1]);
  openSheet(`<div class="lemma">${esc(idiom ? bare(k) : e.betont || e.lemma)}</div>
    <p>${esc(e.de || item.de)} ${window.speechSynthesis ? '<button class="say" aria-label="Vorlesen">▶</button>' : ''}</p>
    <dl>${props.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    ${item.forms.length ? `<h2>Im Text gesehen</h2><dl>${item.forms.map(f => `<dt>${esc(f.t)}</dt><dd>${esc([f.de, f.m].filter(Boolean).join(' · '))}</dd>`).join('')}</dl>` : ''}
    ${(e.tabellen || []).map(t => `<h2>${esc(t.titel)}</h2><div class="scroll"><table><tr><th></th>${t.spalten.map(s => `<th>${esc(s)}</th>`).join('')}</tr>${t.zeilen.map(z => `<tr><th>${esc(z.name)}</th>${z.formen.map(f => `<td class="${seen.has(plain(f)) ? 'hit' : ''}">${esc(f)}</td>`).join('')}</tr>`).join('')}</table></div>`).join('')}
    <button class="btn" data-act="remove">Aus der Liste entfernen</button>`);
  $('.say', sheet)?.addEventListener('click', () => speak(bare(k).replace(/ … /g, ' ')));
  $('[data-act=remove]', sheet).onclick = () => {
    delete S.words[k];
    Object.values(S.marks).forEach(m => Object.keys(m).forEach(p => m[p] === k && delete m[p]));
    save(); closeSheet(); words();
  };
}

/* ---------- Start ---------- */
function route() {
  const [, page, arg] = location.hash.split('/');
  hideBubble(); closeSheet(); R = null;
  $('#tabs').hidden = page === 'read';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === (page === 'words' ? 'words' : 'lib')));
  view.scrollTop = 0;
  if (page === 'read') reader(decodeURIComponent(arg)); else if (page === 'words') words(); else library();
}
applySettings();
Promise.all(['data/texts.json', 'data/woerterbuch.json'].map(u => fetch(u).then(r => r.json()))).then(([t, d]) => {
  DB = t; DICT = d; addEventListener('hashchange', route); route();
}).catch(() => view.innerHTML = '<div class="page"><p>Die Inhalte konnten nicht geladen werden. Bitte einmal mit Internetverbindung öffnen.</p></div>');
navigator.serviceWorker?.register('sw.js');
navigator.storage?.persist?.();
