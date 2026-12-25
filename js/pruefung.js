// Bewertet geschriebene Wörter ohne KI: richtig, weich (verständlich, orange) oder hart (rot).
// Regeln und Begründung: SCHREIBEN.md. Reine Rechenlogik ohne DOM; Test: node tools/pruefung-test.mjs
//
// Lücke: { t: 'кота', k: 'кіт|NOUN', auch: ['Борщика'], weich: [['купувати', 'Hinweis']], nicht: [['їдуть', 'Hinweis']] }
// Ergebnis: { urteil: 'richtig' | 'weich' | 'hart' | null, art, text, stellen }
//   urteil null: nicht gewertet (leer, lateinische Buchstaben, mehrere Wörter), text sagt, was zu tun ist
//   text: Hinweis ohne die Lösung; stellen: Buchstaben der Lösung, die abweichen (erst mit der Lösung zeigen)

/* ---------- Schreibweise vereinheitlichen ---------- */
const LATEIN = { a: 'а', c: 'с', e: 'е', i: 'і', ï: 'ї', o: 'о', p: 'р', x: 'х', y: 'у' }; // sehen gleich aus
export function norm(s) {
  s = String(s).normalize('NFC').toLowerCase().replace(/\u0301/g, '').replace(/[’ʼ`´‘′]/g, "'").replace(/[.,!?;:«»"„“…]/g, ' ').trim().replace(/\s+/g, ' ');
  return /[а-яєіїґ]/.test(s) ? s.replace(/[aceiïopxy]/g, c => LATEIN[c]) : s;
}

/* ---------- Buchstabenverwechslungen ---------- */
const paare = l => new Set(l.split(' ').flatMap(p => [p, p[1] + p[0]]));
const GENANNT = paare('іи зс шщ'); // immer weich
// Ebenfalls weich, aber nur, wenn dadurch kein anderes Wort entsteht
const WEITERE = paare('гх гґ ґх їі їи йи йі йї ая ую еє еи жш ыи ыі эе ёо ёе ъь');
const LOSE = "ь'ъ"; // darf fehlen oder zu viel sein
const VOKAL = /[аеєиіїоуюя]/;
/** Kleinste Zahl reiner Verwechslungen zwischen a (Eingabe) und b, sonst null. */
function verwechslung(a, b) {
  const memo = new Map();
  const geh = (i, j) => {
    if (i === a.length && j === b.length) return { n: 0, frei: 0 };
    const key = i * 64 + j;
    if (memo.has(key)) return memo.get(key);
    let best = null;
    const nimm = (r, n, frei) => { if (r && (!best || r.n + n < best.n)) best = { n: r.n + n, frei: r.frei + frei }; };
    if (i < a.length && j < b.length) {
      if (a[i] === b[j]) nimm(geh(i + 1, j + 1), 0, 0);
      else if (GENANNT.has(a[i] + b[j])) nimm(geh(i + 1, j + 1), 1, 0);
      else if (WEITERE.has(a[i] + b[j])) nimm(geh(i + 1, j + 1), 1, 1);
    }
    if (i < a.length && LOSE.includes(a[i])) nimm(geh(i + 1, j), 1, a[i] === 'ь' ? 0 : 1);
    if (j < b.length && LOSE.includes(b[j])) nimm(geh(i, j + 1), 1, b[j] === 'ь' ? 0 : 1);
    // Doppelkonsonant
    if (i && a[i] === a[i - 1] && !VOKAL.test(a[i])) nimm(geh(i + 1, j), 1, 1);
    if (j && b[j] === b[j - 1] && !VOKAL.test(b[j])) nimm(geh(i, j + 1), 1, 1);
    // шч statt щ
    if (a[i] === 'ш' && a[i + 1] === 'ч' && b[j] === 'щ') nimm(geh(i + 2, j + 1), 1, 1);
    memo.set(key, best);
    return best;
  };
  const r = geh(0, 0);
  return r && r.n <= Math.max(2, Math.floor(b.length / 3)) ? r : null;
}
/** Tippfehler in längeren Wörtern: ein Buchstabe fehlt, ist zu viel, oder zwei Nachbarn sind vertauscht. */
function vertippt(a, b) {
  if (b.length < 6 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const d = [...b].flatMap((c, i) => c === a[i] ? [] : [i]);
    return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]];
  }
  const [k, l] = a.length < b.length ? [a, b] : [b, a];
  return [...l].some((_, i) => l.slice(0, i) + l.slice(i + 1) === k);
}

/* ---------- Beugung ---------- */
const ZWILLING = { 'йти|VERB': 'іти|VERB' }; // eine Vokabel, im Wörterbuch zwei Einträge
const grund = k => ZWILLING[k] || k;
const ENDUNGEN = {
  NOUN: 'а я у ю і ї и о е є ом ем єм ою ею єю ові еві єві ів їв ей ам ям ами ями ах ях',
  VERB: 'у ю еш єш иш їш е є ить їть ит їт ет єт еть єть емо ємо имо їмо ем єм им їм ете єте ите їте уть ють ать ять ут ют ат ят ти ати яти ити іти їти ути ла ло ли ала ало али ила ило или в ав ив ає аєш аємо аєте аю ають яє яю яють',
  ADJ: 'ий ій а я е є і ї у ю ого його ої ьої ому ьому им ім ою ею их іх ими іми',
};
ENDUNGEN.PROPN = ENDUNGEN.NOUN; ENDUNGEN.PRON = ENDUNGEN.NUM = ENDUNGEN.ADJ;
const MENGE = Object.fromEntries(Object.entries(ENDUNGEN).map(([k, v]) => [k, new Set(v.split(' '))]));
const ohneSja = (f, art) => art === 'VERB' ? f.replace(/(ться|тся|ся|сь)$/, m => m[0] === 'т' ? 'ть' : '') : f;
/** Stamm und Endung; vom Stamm bleiben mindestens zwei Buchstaben. */
function zerlege(f, art) {
  for (let i = 2; i < f.length; i++) if (MENGE[art].has(f.slice(i))) return [f.slice(0, i), f.slice(i)];
  return [f, ''];
}

/** woerterbuch: Inhalt von data/woerterbuch.json. Liefert pruefe(eingabe, lücke). */
export function pruefer(woerterbuch) {
  const formen = new Map(), alle = new Map(); // Grundform → {Form: Name}; Form → Grundformen
  for (const [k0, e] of Object.entries(woerterbuch)) {
    const k = grund(k0), f = new Map([...formen.get(k) || [], [norm(e.lemma), e.wortart === 'Verb' ? 'Infinitiv' : 'Grundform']]);
    for (const t of e.tabellen) for (const z of t.zeilen) z.formen.forEach((x, i) => x.split(' / ').forEach(v => {
      v = norm(v);
      if (!/[а-яєіїґ]/.test(v)) return;
      const spalte = t.spalten[i] === 'Form' ? '' : ' ' + t.spalten[i];
      const name = `${t.titel === 'Deklination' ? '' : t.titel + ', '}${z.name}${spalte}`;
      if (!f.has(v) || f.get(v) === 'Grundform') f.set(v, name);
    }));
    formen.set(k, f);
    for (const v of f.keys()) alle.set(v, [...alle.get(v) || [], k]);
  }

  return function pruefe(eingabe, l) {
    const e = norm(eingabe), soll = norm(l.t), art = l.k.split('|')[1];
    const ziele = [soll, ...(l.auch || []).map(norm)];
    const aus = (urteil, a, text) => ({ urteil, art: a, text, stellen: urteil && urteil !== 'richtig' ? abweichung(e, soll) : [] });
    if (!e) return aus(null, 'leer', '');
    if (ziele.includes(e)) return aus('richtig', 'richtig', '');
    if (e.includes(' ')) return aus(null, 'mehrere', 'Hier fehlt nur ein Wort.');
    if (/[a-zäöüß]/.test(e)) return aus(null, 'latein', 'Bitte mit der ukrainischen Tastatur schreiben.');
    for (const [urteil, liste] of [['hart', l.nicht], ['weich', l.weich]]) {
      const x = (liste || []).find(x => norm(x[0]) === e);
      if (x) return aus(urteil, 'hinterlegt', x[1]);
    }
    const eigene = formen.get(grund(l.k)) || new Map();
    if (eigene.has(e)) return aus('weich', 'form', `Richtiges Wort, falsche Form (${eigene.get(e)}).`);
    const fremd = (alle.get(e) || []).filter(k => k !== grund(l.k))[0];
    const fremdeGrundform = (alle.get(e) || []).some(k => k !== grund(l.k) && norm(k.split('|')[0]) === e); // метро ist kein falsch gebeugtes метр
    const anderes = fremd && `„${fremd.split('|')[0]}“`;

    const v = ziele.map(z => verwechslung(e, z)).filter(Boolean).sort((a, b) => a.n - b.n)[0];
    if (v && (!fremd || !v.frei)) return aus('weich', 'schreibung', fremd ? `Schreibfehler: So geschrieben ist es ein anderes Wort (${anderes}).` : 'Richtiges Wort, kleiner Schreibfehler.');
    if (MENGE[art]) {
      const [stamm, endung] = zerlege(ohneSja(e, art), art);
      const nomen = art === 'NOUN' || art === 'PROPN';
      const staemme = new Set([...eigene.keys(), soll].map(f => zerlege(ohneSja(f, art), art)[0]).filter(s => s.length > 1));
      if (nomen) staemme.add(norm(l.k.split('|')[0])); // Nominativ ohne Endung: Київ-і statt Києв-і
      // Jeder vorkommende Stamm mit jeder Endung der Wortart: deckt falsche Endung und unterlassenen Lautwandel ab
      // Ergibt das ein anderes Wort, gilt es nur bei erkennbarem Stamm (ab drei Buchstaben) als weich
      if ((endung || nomen) && staemme.has(stamm) && (!fremd || stamm.length > 2 && !fremdeGrundform)) return aus('weich', 'endung', 'Richtiges Wort, aber Endung oder Lautwandel stimmt nicht.');
      if (fremd) return aus('hart', 'anderes', `Das ist ein anderes Wort (${anderes}).`);
      if ([...eigene.keys()].some(f => f.length > 3 && verwechslung(e, f)?.n === 1)) return aus('weich', 'form', 'Richtiges Wort, falsche Form und ein Schreibfehler.');
      if (endung && [...staemme].some(s => s.length > 2 && verwechslung(stamm, s)?.n === 1)) return aus('weich', 'endung', 'Richtiges Wort, aber Endung und Schreibung stimmen nicht.');
    }
    if (fremd) return aus('hart', 'anderes', `Das ist ein anderes Wort (${anderes}).`);
    if (ziele.some(z => vertippt(e, z))) return aus('weich', 'tippfehler', 'Fast: ein Buchstabe fehlt, ist zu viel oder vertauscht.');
    return aus('hart', 'falsch', 'Das passt hier nicht.');
  };
}

/** Stellen in soll, die in der Eingabe nicht vorkommen (längste gemeinsame Folge). */
function abweichung(a, b) {
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const aus = [];
  let i = 0, j = 0;
  while (j < b.length) {
    if (i < a.length && a[i] === b[j]) { i++; j++; }
    else if (i < a.length && L[i + 1][j] >= L[i][j + 1]) i++;
    else aus.push(j++);
  }
  return aus;
}
