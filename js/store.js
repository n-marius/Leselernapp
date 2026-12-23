// Zustand als Register: Schlüssel -> [Zeitstempel, Wert oder null (gelöscht)].
// Zusammenführen heißt: je Schlüssel gilt der jüngere Eintrag. So überschreibt kein Gerät das andere.
//   w:<Grundform|Wortart>  gespeichertes Wort      m:<Text>:<Stelle>  angetippte Stelle (Wert: Grundform|Wortart)
//   d:<Text>               als verstanden markiert p:<Text>           Leseposition    q:<Text>  letztes Testergebnis
const KEY = 'chytay.v2', ALT = 'chytay.v1';
export const STANDARD = { font: 'literata', size: 21, lh: 1.6, theme: 'white', night: true, stress: false };
export const S = { reg: {}, set: { ...STANDARD }, level: 'a1.1' };

/* ---------- Zusammenführen ---------- */
const reihe = (a, b) => a[0] - b[0] || (JSON.stringify(a[1]) < JSON.stringify(b[1]) ? -1 : 1);
function vereint(a, b) {
  const [alt, neu] = reihe(a, b) < 0 ? [a, b] : [b, a];
  const formen = {};
  [...alt[1].forms, ...neu[1].forms].forEach(f => formen[f.t + '|' + f.m] = f);
  return [neu[0], { ...neu[1], at: Math.min(a[1].at, b[1].at), forms: Object.keys(formen).sort().map(k => formen[k]) }];
}
/** Führt b in a zusammen; true, wenn sich a dadurch geändert hat. */
export function merge(a, b) {
  let neu = false;
  for (const k in b) {
    if (!Array.isArray(b[k]) || typeof b[k][0] !== 'number') continue;
    let r = b[k];
    if (a[k]) r = k[0] === 'w' && a[k][1] && r[1] ? vereint(a[k], r) : reihe(a[k], r) < 0 ? r : a[k];
    if (JSON.stringify(a[k]) !== JSON.stringify(r)) { a[k] = r; neu = true; }
  }
  return neu;
}
export const gleich = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));

/* ---------- Lesen und Schreiben ---------- */
export const get = k => S.reg[k]?.[1] ?? null;
export const list = prefix => Object.keys(S.reg).filter(k => k.startsWith(prefix) && S.reg[k][1] !== null).map(k => [k.slice(prefix.length), S.reg[k][1]]);
const hoerer = [];
export const onChange = f => hoerer.push(f);
export function put(k, v) {
  if (JSON.stringify(get(k)) === JSON.stringify(v)) return;
  S.reg[k] = [Math.max(Date.now(), (S.reg[k]?.[0] || 0) + 1), v];
  save(); hoerer.forEach(f => f());
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.error(e); } }

/* ---------- Stand der ersten Fassung übernehmen ---------- */
const ALTE_LAENGE = { 'a1.1-01': 67, 'a1.1-02': 76, 'a1.1-03': 69, 'a1.1-04': 108, 'a1.1-05': 80, 'a1.1-06': 93, 'a1.1-07': 93, 'a1.1-08': 86 };
export function ausV1(o) {
  const reg = {}, zeit = {};
  for (const [k, w] of Object.entries(o.words || {})) { zeit[k] = w.at || 1; reg['w:' + k] = [zeit[k], { at: zeit[k], de: w.de, forms: w.forms || [], ...(w.info ? { info: w.info } : {}) }]; }
  for (const [t, m] of Object.entries(o.marks || {})) for (const [p, k] of Object.entries(m)) reg[`m:${t}:${p}`] = [zeit[k] || 1, k];
  for (const [t, at] of Object.entries(o.done || {})) reg['d:' + t] = [at, { n: ALTE_LAENGE[t] || 0 }];
  for (const [t, p] of Object.entries(o.place || {})) if (p) reg['p:' + t] = [1, { w: p, n: ALTE_LAENGE[t] || p }];
  for (const [t, r] of Object.entries(o.quiz || {})) reg['q:' + t] = [1, r];
  return reg;
}
/** Sicherungsdatei beider Fassungen in ein Register übersetzen, sonst null. */
export const ausDatei = o => o?.reg ? o.reg : o?.words && o?.marks ? ausV1(o) : null;

export function load() {
  try {
    const neu = JSON.parse(localStorage.getItem(KEY));
    if (neu) return Object.assign(S, neu, { set: { ...STANDARD, ...neu.set } });
    const alt = JSON.parse(localStorage.getItem(ALT));
    if (alt) {
      S.reg = ausV1(alt);
      const s = alt.set || {};
      // Nur bewusst geänderte Leseeinstellungen übernehmen
      if (s.size && s.size !== 21) S.set.size = s.size;
      if (s.theme && s.theme !== 'paper') S.set.theme = s.theme;
      if (s.font && s.font !== 'newyork') S.set.font = s.font;
      if (s.stress) S.set.stress = true;
      save();
    }
  } catch (e) { console.error(e); }
}
