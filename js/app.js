import { S, load, save, get, put, list, merge, ausDatei } from './store.js';
import { $, $$, esc, icon, bare, ohne, speak, kannSprechen, openSheet, closeSheet } from './util.js';
import { DB, ART, ladeDaten, ladeText, vorladen, entry, seiten, istFertig, begonnen, anteil, bekannt, sortiert, zuletztGelesen, eintragVon } from './daten.js';
import { cover, farben } from './cover.js';
import { schrift } from './einstellungen.js';
import { reader, verlassen, auffrischen, fernPosition } from './reader.js';
import { hideBubble } from './wort.js';
import { dialoge, dialog, verlasseDialog, eintrag, auffrischen as dialogAuffrischen } from './dialog.js';
import { schreiben, faellig } from './schreiben.js';
import { grammatik, uebersicht, thema } from './grammatik.js';
import * as gist from './sync.js';

const view = $('#view');
const link = id => '#/read/' + encodeURIComponent(id);
const einband = t => `<span class="cover ${esc(t.kind)}" style="--f:${farben(t)[1]}">${cover(t)}<b lang="uk">${esc(t.title)}</b></span>`;
const umfang = t => `${seiten(t)} ${seiten(t) > 1 ? 'Seiten' : 'Seite'}`;

/* ---------- Bibliothek ---------- */
function library() {
  const level = DB.levels.find(l => l.id === S.level && sortiert(l.id).length) || DB.levels.find(l => sortiert(l.id).length) || DB.levels[0], texte = sortiert(level.id);
  const start = zuletztGelesen(S.reg), held = start || texte.find(t => !istFertig(t));
  const stand = t => istFertig(t) && t.exercises && faellig(t.id) ? `<span class="fertig">${Math.min(t.exercises, faellig(t.id))}× schreiben</span>` : istFertig(t) ? `<span class="fertig">${icon('haken')}verstanden</span>` : begonnen(t) ? `${Math.round(anteil(t) * 100)} % gelesen` : umfang(t);
  view.innerHTML = `<div class="page">
    <header class="top"><h1 lang="uk">Читай</h1><p class="zahl"><b>${bekannt()}</b> bekannte Wörter</p><button class="rund" data-act="daten" aria-label="Synchronisieren und sichern">${icon('regler')}</button></header>
    ${held ? `<a class="held" href="${link(held.id)}" style="--g:${farben(held)[0]};--f:${farben(held)[1]}">${einband(held)}
      <span class="text"><small>${start ? 'Weiterlesen' : 'Als Nächstes'}</small><strong>${esc(held.titleDe)}</strong><span>${esc(held.desc)}</span>
      ${start ? `<span class="fort"><i style="width:${Math.max(3, anteil(held) * 100)}%"></i></span>` : ''}<em>${ART[held.kind]?.[1] || ''} · ${umfang(held)}${start ? ` · ${Math.round(anteil(held) * 100)} % gelesen` : ''}</em></span></a>` : ''}
    <nav class="stufen" aria-label="Sprachstufe">${DB.levels.map(l => { const leer = !sortiert(l.id).length; return `<button data-level="${esc(l.id)}" aria-pressed="${l === level}" ${leer ? 'disabled' : ''}>${esc(l.name)}</button>`; }).join('')}</nav>
    ${Object.entries(ART).map(([art, [name]]) => {
      const reihe = texte.filter(t => t.kind === art);
      return reihe.length ? `<section><h2>${name}</h2><div class="regal">${reihe.map(t => `<a class="band" href="${link(t.id)}">${einband(t)}<strong>${esc(t.titleDe)}</strong><span>${stand(t)}</span><span class="tags">${t.tags.map(esc).join(', ')}</span></a>`).join('')}</div></section>` : '';
    }).join('')}
  </div>`;
  $$('[data-level]').forEach(b => b.onclick = () => { S.level = b.dataset.level; save(); library(); });
  $('[data-act=daten]').onclick = datenBlatt;
}

/* ---------- Synchronisieren und sichern ---------- */
const NEU = 'https://github.com/settings/personal-access-tokens/new?name=Leselernapp&description=Lesestand+synchronisieren&expires_in=none&gists=write';
const uhrzeit = t => new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
function datenBlatt() {
  const an = gist.verbunden(), st = gist.status;
  const body = openSheet(`<div data-blatt="daten">
    ${an ? `<p class="lage ${st.fehler ? 'schlecht' : ''}">${st.laeuft ? 'Wird abgeglichen …' : st.fehler ? esc(st.fehler) : `Abgeglichen am ${uhrzeit(gist.zuletzt())} Uhr`}</p>
      <p class="muted">Wortliste, Zähler, Lesepositionen und angetippte Wörter gleichen sich beim Öffnen und nach Änderungen von selbst ab. Die Darstellung bleibt je Gerät eigen.</p>
      <button class="btn" data-act="jetzt">Jetzt abgleichen</button><button class="btn still" data-act="trennen">Dieses Gerät trennen</button>`
    : `<p>Mit einem Zugangsschlüssel von GitHub gleichen iPhone und iPad ihren Stand ab. Auf beiden Geräten denselben Schlüssel eintragen.</p>
      <ol class="schritte"><li><a href="${NEU}" target="_blank" rel="noopener">Schlüssel bei GitHub erstellen</a>. Unter „Account permissions“ muss „Gists: Read and write“ stehen, sonst nichts.</li><li>Den angezeigten Schlüssel kopieren und hier einfügen.</li></ol>
      <form><label for="tok">Zugangsschlüssel</label><input id="tok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" required>
      <p class="lage schlecht" ${st.fehler ? '' : 'hidden'}>${esc(st.fehler)}</p><button class="btn voll">Verbinden</button></form>
      <p class="muted">Der Schlüssel bleibt auf diesem Gerät und geht nur an GitHub. Der Gist ist nicht öffentlich gelistet, aber für jeden lesbar, der seine Adresse kennt.</p>`}
    <h3>Sicherungsdatei</h3><div class="zwei"><button class="btn" data-act="export">Sichern</button><button class="btn" data-act="import">Einlesen</button></div>
    <p class="muted" data-r="import">Einlesen ergänzt den vorhandenen Stand, es geht nichts verloren.</p>
    <input type="file" accept="application/json,.json" hidden id="file">
    <p class="muted klein">Beugungsformen: dict_uk (brown-uk) über pymorphy3. Betonung: ukrainian-word-stress (lang-uk). Schrift: Literata (OFL).</p></div>`, 'Synchronisieren und sichern');
  $('[data-act=jetzt]', body)?.addEventListener('click', () => gist.sync());
  $('[data-act=trennen]', body)?.addEventListener('click', () => { gist.trennen(); datenBlatt(); });
  $('form', body)?.addEventListener('submit', async e => {
    e.preventDefault(); const b = $('form button', body); b.disabled = true; b.textContent = 'Wird verbunden …';
    await gist.verbinden($('#tok').value); if ($('[data-blatt=daten]')) datenBlatt();
  });
  $('[data-act=export]', body).onclick = async () => {
    const file = new File([JSON.stringify({ app: 'chytay', reg: S.reg })], `chytay-sicherung-${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('[data-act=import]', body).onclick = () => $('#file').click();
  $('#file').onchange = async e => {
    const r = $('[data-r=import]', body);
    try { const reg = ausDatei(JSON.parse(await e.target.files[0].text())); if (!reg) throw 0; merge(S.reg, reg); save(); r.textContent = 'Eingelesen.'; library(); gist.sync(); }
    catch { r.textContent = 'Das ist keine gültige Sicherungsdatei.'; }
  };
}
gist.onSync(neu => {
  const b = $('[data-blatt=daten]');
  if (b && !$('#sheet').hidden && !$('form', b)) datenBlatt();
  if (!neu) return;
  const [, seite] = location.hash.split('/');
  if (seite === 'read') { auffrischen(); fernPosition(); } else if (seite === 'dialog') dialogAuffrischen(); else if (seite !== 'test' && seite !== 'write') route(true);
});

/* ---------- Verständnistest ---------- */
async function test(id) {
  const text = await ladeText(id);
  const mischen = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const qs = text.questions.map(q => ({ q: q.q, richtig: q.options[0], options: mischen(q.options) }));
  const zeige = s => esc(S.set.stress ? s : ohne(s));
  view.innerHTML = `<div class="page schmal"><header class="bar"><a href="${link(id)}" aria-label="Zurück zum Text">${icon('zurueck')}</a><span lang="uk">${esc(text.title)}</span><div></div></header>
    <h1>Verständnistest</h1>${qs.map((q, i) => `<fieldset class="q" lang="uk" data-q="${i}"><legend>${zeige(q.q)}</legend>${q.options.map((o, j) => `<button data-o="${j}">${zeige(o)}</button>`).join('')}</fieldset>`).join('')}
    <div class="ergebnis" aria-live="polite"></div></div>`;
  let offen = qs.length, treffer = 0;
  $$('.q button').forEach(b => b.onclick = () => {
    const box = b.closest('.q'), q = qs[box.dataset.q], alle = $$('button', box);
    if (box.dataset.zu) return;
    box.dataset.zu = 1; offen--;
    const ok = q.options[b.dataset.o] === q.richtig;
    b.classList.add(ok ? 'ok' : 'no');
    if (ok) treffer++; else alle[q.options.indexOf(q.richtig)].classList.add('ok');
    if (offen) return;
    put('q:' + id, `${treffer} von ${qs.length} richtig`);
    $('.ergebnis').innerHTML = `<p><b>${treffer} von ${qs.length}</b> richtig</p><button class="btn">Test wiederholen</button><a class="btn still" href="#/">Zur Bibliothek</a>`;
    $('.ergebnis button').onclick = () => { test(id); view.scrollTop = 0; };
    $('.ergebnis').scrollIntoView({ behavior: 'smooth', block: 'end' });
  });
}

/* ---------- Wörterliste ---------- */
let ordnung = 'neu', verdeckt = false;
function words() {
  const alle = list('w:');
  view.innerHTML = `<div class="page"><header class="top"><h1>Wörter</h1><p class="zahl"><b>${alle.length}</b> gespeichert</p></header>
    ${alle.length ? `<div class="werkzeug"><input type="search" id="suche" placeholder="Suchen" aria-label="Suchen" autocomplete="off" autocapitalize="off">
      <div class="seg"><button data-o="neu" aria-pressed="${ordnung === 'neu'}">Neueste</button><button data-o="abc" aria-pressed="${ordnung === 'abc'}" lang="uk">А–Я</button></div>
      <button class="rund" data-act="zu" aria-pressed="${verdeckt}" aria-label="Übersetzungen verdecken">${icon('auge')}</button></div><ul class="words${verdeckt ? ' verdeckt' : ''}"></ul>`
    : `<div class="leer">${icon('liste')}<p>Tippe im Text ein Wort an und dann auf die Blase. Es erscheint hier mit allen Formen.</p></div>`}</div>`;
  if (!alle.length) return;
  const draw = () => {
    const f = $('#suche').value.trim().toLowerCase();
    const l = alle.filter(([k, v]) => !f || `${bare(k)} ${v.de} ${v.forms.map(x => x.t).join(' ')}`.toLowerCase().includes(f))
      .sort(ordnung === 'neu' ? (a, b) => b[1].at - a[1].at : (a, b) => bare(a[0]).localeCompare(bare(b[0]), 'uk'));
    $('ul.words').innerHTML = l.map(([k, v]) => `<li><button data-k="${esc(k)}"><b lang="uk">${esc(k.endsWith('|IDIOM') ? bare(k) : entry(k).betont || bare(k))}</b></button><button class="de" data-k="${esc(k)}">${esc(v.de)}</button></li>`).join('') || '<li class="muted">Nichts gefunden.</li>';
    $$('ul.words [data-k]').forEach(b => b.onclick = () => verdeckt && b.classList.contains('de') && !b.classList.contains('auf') ? b.classList.add('auf') : detail(b.dataset.k));
  };
  draw();
  $('#suche').oninput = draw;
  $$('[data-o]').forEach(b => b.onclick = () => { ordnung = b.dataset.o; $$('[data-o]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('[data-act=zu]').onclick = e => { verdeckt = !verdeckt; e.currentTarget.setAttribute('aria-pressed', verdeckt); $('ul.words').classList.toggle('verdeckt', verdeckt); draw(); };
}
function detail(k) {
  const v = get('w:' + k), e = entry(k), idiom = k.endsWith('|IDIOM');
  const plain = s => ohne(s).toLowerCase(), gesehen = new Set(v.forms.map(f => f.t));
  const props = idiom ? [['Art', 'Wendung'], ...(v.info ? [['Hinweis', v.info]] : [])] : [['Wortart', e.wortart], ...(e.eigenschaften || [])].filter(x => x[1]);
  const zelle = f => `<td class="${f.split(' / ').some(x => gesehen.has(plain(x))) ? 'hit' : ''}">${esc(f)}</td>`;
  const body = openSheet(`<div class="lemma"><b lang="uk">${esc(idiom ? bare(k) : e.betont || e.lemma)}</b>${kannSprechen ? `<button class="rund say" aria-label="Vorlesen">${icon('ton')}</button>` : ''}</div>
    <p class="bedeutung">${esc(v.de)}</p>
    <dl>${props.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
    ${v.forms.length ? `<h3>Im Text gespeichert</h3><p>${v.forms.map(f => `<span lang="uk">${esc(f.t)}</span> <span class="muted">${esc([f.de, f.m].filter(Boolean).join(' · '))}</span>`).join('<br>')}</p>` : ''}
    ${(e.tabellen || []).map(t => `<h3>${esc(t.titel)}</h3><div class="scroll"><table><thead><tr><td></td>${t.spalten.map(s => `<th scope="col">${esc(s)}</th>`).join('')}</tr></thead><tbody lang="uk">${t.zeilen.map(z => `<tr><th scope="row" lang="de">${esc(z.name)}</th>${z.formen.map(zelle).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}
    <button class="btn still" data-act="remove">Aus der Liste entfernen</button>`);
  $('.say', body)?.addEventListener('click', () => speak(bare(k).replace(/ … /g, ' ')));
  $('[data-act=remove]', body).onclick = () => { put('w:' + k, null); closeSheet(); words(); };
}

/* ---------- Start ---------- */
function route(ruhig) {
  const [, seite, arg] = location.hash.split('/'), id = arg && decodeURIComponent(arg), oben = view.scrollTop;
  if (['read', 'test', 'write'].includes(seite) && (!eintragVon(id) || eintragVon(id).hidden)) { location.replace('#/'); return; }
  if ((seite === 'dialog' && (!eintrag(id) || eintrag(id).hidden)) || (seite === 'dialoge' && !DB.dialogs?.some(d => !d.hidden))) { location.replace('#/'); return; }
  if (seite === 'grammatik' && arg && !thema(id)) { location.replace('#/grammatik'); return; }
  verlassen(); verlasseDialog(); hideBubble(); if (ruhig !== true) closeSheet();
  $('#tabs').hidden = ['read', 'test', 'write', 'dialog'].includes(seite) || (seite === 'grammatik' && !!arg);
  $$('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === (seite === 'words' ? 'words' : seite === 'dialoge' ? 'dialoge' : seite === 'grammatik' ? 'grammatik' : 'lib')));
  const fehler = () => view.innerHTML = '<div class="page"><p>Dieser Text ist noch nicht auf dem Gerät. Bitte einmal mit Internetverbindung öffnen.</p><a class="btn" href="#/">Zur Bibliothek</a></div>';
  if (seite === 'read') reader(id).catch(e => { console.error(e); fehler(); }); else if (seite === 'test') test(id).catch(fehler); else if (seite === 'write') schreiben(id).catch(e => { console.error(e); fehler(); }); else if (seite === 'dialoge') dialoge(); else if (seite === 'dialog') dialog(id).catch(e => { console.error(e); fehler(); }); else if (seite === 'grammatik') arg ? uebersicht(id) : grammatik(); else if (seite === 'words') words(); else library();
  view.scrollTop = ruhig === true ? oben : 0;
}
$$('#tabs a').forEach(a => a.insertAdjacentHTML('afterbegin', icon({ lib: 'buch', dialoge: 'blasen', words: 'liste', grammatik: 'tabelle' }[a.dataset.tab])));
load(); schrift();
ladeDaten().then(() => {
  $('[data-tab=dialoge]').hidden = !DB.dialogs?.some(d => !d.hidden);
  addEventListener('hashchange', route); route();
  gist.sync();
  navigator.serviceWorker?.ready.then(() => setTimeout(vorladen, 1500));
}).catch(e => { console.error(e); view.innerHTML = '<div class="page"><p>Die Inhalte konnten nicht geladen werden. Bitte einmal mit Internetverbindung öffnen.</p></div>'; });
if (navigator.serviceWorker) {
  const alt = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js');
  // Neue Fassung sofort zeigen, außer mitten im Lesen
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (alt && !/^#\/(read|test|write|dialog\/)/.test(location.hash)) location.reload(); });
}
navigator.storage?.persist?.();
