// Schreibübungen: Seite #/write/<Text>. Ablauf und Regeln: SCHREIBEN.md.
import { S, get, put, list } from './store.js';
import { $, $$, esc, icon, ohne, speak, kannSprechen } from './util.js';
import { DICT, ladeText, istFertig } from './daten.js';
import { pruefer } from './pruefung.js';

const view = $('#view');
const ABSTAND = [1, 3, 7, 21, 60], RUNDE = 10; // Tage je Lernstand
const RANG = { richtig: 0, weich: 1, hart: 2 };
const ART = { frage: 'Antworten', person: 'Andere Person', nacherzaehlen: 'Nacherzählen' };
let pruefe = null;

const tag = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return d.toLocaleDateString('sv'); };
const datum = f => new Date(f + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
const zeige = s => S.set.stress ? s : ohne(s);

/* ---------- Stand ---------- */
const stand = id => new Map(list(`s:${id}:`));
export const faellig = id => [...stand(id).values()].filter(v => v.f <= tag()).length;
/** Zusatz unter dem Knopf „Schreiben“. */
export function schreibStand(id, anzahl) {
  const s = stand(id), jetzt = faellig(id), neu = Math.max(0, anzahl - s.size);
  if (jetzt) return `${jetzt} fällig`;
  if (neu) return `${Math.min(neu, RUNDE)} Übungen`;
  return `wieder am ${datum([...s.values()].map(v => v.f).sort()[0])}`;
}
function runde(text) {
  const s = stand(text.id), alle = text.exercises;
  const alt = alle.filter(u => s.get(u.id)?.f <= tag()).sort((a, b) => s.get(a.id).f.localeCompare(s.get(b.id).f));
  const wahl = [...alt, ...alle.filter(u => !s.has(u.id))].slice(0, RUNDE);
  return [...wahl.filter(u => u.art !== 'nacherzaehlen'), ...wahl.filter(u => u.art === 'nacherzaehlen')];
}

/* ---------- Seite ---------- */
export async function schreiben(id) {
  const text = await ladeText(id);
  const adresse = '#/write/' + encodeURIComponent(id);
  if (location.hash !== adresse) return;
  if (!text.exercises?.length || !istFertig(text)) { location.replace('#/read/' + encodeURIComponent(id)); return; }
  pruefe ||= pruefer(DICT);
  view.innerHTML = `<div class="page schmal schreib"><header class="bar"><a href="#/read/${encodeURIComponent(id)}" aria-label="Zurück zum Text">${icon('zurueck')}</a><span lang="uk">${esc(text.title)}</span><div></div></header><div id="uebung"></div></div>`;
  starte(text);
}
function starte(text) {
  const folge = runde(text).map(u => ({ u, wdh: false })), bilanz = { richtig: 0, weich: 0, hart: 0 }, fehler = [];
  let nr = 0;
  const box = $('#uebung');
  view.scrollTop = 0;
  const weiter = () => { nr++; nr < folge.length ? zeigeUebung() : abschluss(); };

  function zeigeUebung() {
    const { u, wdh } = folge[nr], st = get(`s:${text.id}:${u.id}`)?.st || 0;
    const luecken = [];
    const satz = u.tokens.map(x => {
      if (x === '\n') return '<br>';
      if (typeof x === 'string') return esc(x);
      if (!(x.g === 1 || x.g === 2 && st >= 2)) return `<span>${esc(zeige(x.s || x.t))}</span>`;
      const i = luecken.push(x) - 1;
      return `<span class="luecke"><input data-i="${i}" lang="uk" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Lücke ${i + 1}"><small></small></span>`;
    }).join('');
    box.innerHTML = `<div class="balken"><i style="width:${nr / folge.length * 100}%"></i></div>
      <p class="art">${ART[u.art] || ''}${wdh ? ' · noch einmal' : ''}</p>
      ${u.vor ? `<p class="vor" lang="uk">${esc(zeige(u.vor))}</p>` : ''}
      <div class="satz" lang="uk">${satz}</div>
      <div class="hinweise" aria-live="polite"></div>
      <div class="knoepfe"></div>`;
    view.scrollTop = 0;
    const felder = $$('input', box), hinweise = $('.hinweise', box), knoepfe = $('.knoepfe', box);
    const hilfen = luecken.map(() => 0);
    let versuch = 1, gewertet = wdh, hilfe = false, aktiv = felder[0];

    const tasten = liste => {
      knoepfe.innerHTML = liste.map(([name, klasse], i) => `<button class="${klasse}" data-k="${i}">${name}</button>`).join('');
      $$('button', knoepfe).forEach(b => {
        b.onpointerdown = e => e.preventDefault(); // Tastatur bleibt offen
        b.onclick = liste[b.dataset.k][2];
      });
    };
    const melde = zeilen => hinweise.innerHTML = zeilen.map(([klasse, t]) => `<p class="${klasse}">${t}</p>`).join('');
    const breite = f => f.style.width = Math.max(5, f.value.length * .62 + 1) + 'em';

    function wertung(schlechteste) {
      if (gewertet) return;
      gewertet = true;
      const urteil = hilfe && schlechteste === 'richtig' ? 'weich' : schlechteste;
      bilanz[urteil]++;
      const neu = urteil === 'richtig' ? Math.min(5, st + 1) : urteil === 'weich' ? st : Math.max(0, st - 1);
      put(`s:${text.id}:${u.id}`, { st: neu, f: tag(urteil === 'richtig' ? ABSTAND[Math.max(0, neu - 1)] : 1) });
      if (urteil === 'hart') folge.push({ u, wdh: true });
    }
    function pruefen() {
      const offen = felder.filter(f => !f.readOnly);
      const erg = offen.map(f => [f, pruefe(f.value, luecken[f.dataset.i])]);
      const ohneUrteil = erg.filter(([, r]) => !r.urteil);
      if (ohneUrteil.length) {
        melde([...new Set(ohneUrteil.map(([, r]) => r.text || 'Bitte alle Lücken ausfüllen.'))].map(t => ['', esc(t)]));
        ohneUrteil[0][0].focus();
        return;
      }
      const falsch = erg.filter(([, r]) => r.urteil !== 'richtig');
      wertung(falsch.reduce((s, [, r]) => RANG[r.urteil] > RANG[s] ? r.urteil : s, 'richtig'));
      for (const [f, r] of erg) { f.readOnly = true; f.className = r.urteil; f.dataset.stellen = r.stellen.join(','); }
      if (!falsch.length) return fertig();
      melde(falsch.map(([f, r]) => [r.urteil, `${felder.length > 1 ? `<b lang="uk">${esc(f.value)}</b>: ` : ''}${esc(r.text)}`]));
      if (versuch > 1) return loesen();
      for (const [f] of falsch) fehler.push({ eingabe: f.value, l: luecken[f.dataset.i] });
      tasten([['Noch einmal', 'btn voll', nochmal], ['Lösung', 'btn still', loesen]]);
    }
    function nochmal() {
      versuch = 2;
      const frei = felder.filter(f => f.className !== 'richtig');
      frei.forEach(f => { f.readOnly = false; f.className = ''; });
      melde([]); frageTasten();
      frei[0].focus(); frei[0].select();
    }
    function loesen() {
      for (const f of felder.filter(f => f.className !== 'richtig')) {
        const l = luecken[f.dataset.i], stellen = new Set((f.dataset.stellen || '').split(',').filter(Boolean).map(Number));
        let n = 0;
        const form = [...(l.s || l.t)].map(c => c === '\u0301' ? c : stellen.has(n++) ? `<b>${esc(c)}</b>` : esc(c)).join('');
        f.nextElementSibling.innerHTML = `${form}${l.m ? ` <i lang="de">${esc(l.m)}</i>` : ''}`;
        f.readOnly = true;
      }
      fertig();
    }
    function fertig() {
      const loesung = u.tokens.map(x => x === '\n' ? '<br>' : typeof x === 'string' ? esc(x) : esc(x.s || x.t)).join('');
      hinweise.insertAdjacentHTML('afterend', `<div class="loesung" lang="uk"><p>${loesung}</p>${kannSprechen ? `<button class="rund say" aria-label="Vorlesen">${icon('ton')}</button>` : ''}</div>`);
      $('.say', box)?.addEventListener('click', () => speak(u.tokens.map(x => typeof x === 'string' ? x : x.t).join('')));
      tasten([['Weiter', 'btn voll', weiter]]);
    }
    function helfen() {
      const f = aktiv && !aktiv.readOnly ? aktiv : felder.find(f => !f.readOnly);
      if (!f) return;
      const i = +f.dataset.i, l = luecken[i];
      hilfe = true;
      hilfen[i] = Math.min(2, hilfen[i] + 1);
      melde([['', `${esc(l.de)}${hilfen[i] > 1 ? ` · beginnt mit „<span lang="uk">${esc(l.t[0])}</span>“` : ''}`]]);
      f.focus();
    }
    const frageTasten = () => tasten([['Prüfen', 'btn voll', pruefen], ['Hilfe', 'btn still', helfen]]);

    felder.forEach((f, i) => {
      f.enterKeyHint = i < felder.length - 1 ? 'next' : 'done';
      f.onfocus = () => { aktiv = f; setTimeout(() => f.scrollIntoView({ block: 'nearest' }), 300); };
      f.oninput = () => breite(f);
      f.onkeydown = e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const leer = felder.find(x => !x.readOnly && !x.value.trim());
        if (!f.readOnly && leer && leer !== f) leer.focus();
        else $('button', knoepfe).click();
      };
    });
    frageTasten();
    felder[0]?.focus({ preventScroll: true }); // synchron im Tipp auf „Weiter“, sonst bleibt die iOS-Tastatur zu
  }

  function abschluss() {
    const s = stand(text.id), mehr = runde(text).length;
    const wann = [...s.values()].map(v => v.f).sort()[0];
    box.innerHTML = `<div class="ergebnis"><p><b>${bilanz.richtig}</b> richtig · <b>${bilanz.weich}</b> fast · <b>${bilanz.hart}</b> falsch</p>
      ${fehler.length ? `<ul class="fehler" lang="uk">${fehler.map(f => `<li><s>${esc(f.eingabe)}</s><span>${esc(f.l.s || f.l.t)}</span></li>`).join('')}</ul>` : ''}
      ${mehr ? '<button class="btn voll">Nächste Runde</button>' : wann ? `<p class="muted">Wieder am ${datum(wann)}</p>` : ''}<a class="btn still" href="#/">Zur Bibliothek</a></div>`;
    view.scrollTop = 0;
    $('button', box)?.addEventListener('click', () => starte(text));
  }

  folge.length ? zeigeUebung() : abschluss();
}
