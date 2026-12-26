import { get, put, list } from './store.js';
import { bare } from './util.js';
import { entsperren, geheimAdresse } from './schloss.js';
export let DB, DICT = {};
export const ART = { buch: ['Bücher', 'Buch'], geschichte: ['Geschichten', 'Geschichte'], artikel: ['Artikel', 'Artikel'], gespraech: ['Gespräche', 'Gespräch'] };
const A6_ZEICHEN = 1000; // Zeichen je Seite eines gedruckten A6-Buchs in Normalschrift
const json = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error(u); return r.json(); };

const woerterbuch = () => 'data/woerterbuch.json?v=' + (DB.dictV || 0);
export async function ladeDaten() {
  DB = await json('data/texts.json');
  DICT = await json(woerterbuch());
  // geschützte Artikel: Verzeichniseintrag und Text liegen nur entschlüsselt im Arbeitsspeicher
  const geheim = await entsperren(DB.schutz);
  for (const { meta, text } of geheim?.texts || []) {
    DB.texts.push({ ...meta, geschuetzt: true });
    texte.set(meta.id, { ...meta, ...text });
  }
  Object.assign(DICT, geheim?.dict);
}
const texte = new Map();
const adresse = t => `data/texts/${encodeURIComponent(t.id)}.json?v=${t.v}`;
export const eintragVon = id => DB.texts.find(t => t.id === id);
export async function ladeText(id) {
  const t = eintragVon(id);
  if (!texte.has(id)) texte.set(id, { ...t, ...await json(adresse(t)) });
  return texte.get(id);
}
const dialoge = new Map();
const dialogAdresse = d => `data/dialoge/${encodeURIComponent(d.id)}.json?v=${d.v}`;
export async function ladeDialog(id) {
  if (!dialoge.has(id)) dialoge.set(id, await json(dialogAdresse(DB.dialogs.find(d => d.id === id))));
  return dialoge.get(id);
}
/** Alle Texte für das Lesen ohne Netz in den Zwischenspeicher holen (macht der Service Worker). */
export async function vorladen() {
  for (const u of ['data/texts.json', woerterbuch(), ...(DB.schutz ? [geheimAdresse(DB.schutz)] : []), ...DB.texts.filter(t => !t.geschuetzt).map(adresse), ...(DB.dialogs || []).map(dialogAdresse)]) try { await fetch(u); } catch { return; }
}

export const entry = k => DICT[k] || { lemma: bare(k), wortart: '', eigenschaften: [], tabellen: [] };
export const seiten = t => Math.max(1, Math.round(t.chars / A6_ZEICHEN));
// Wurde ein Text nach dem Markieren deutlich umgeschrieben, gilt er wieder als ungelesen
const aehnlich = (n, t) => Math.abs(n - t.words) <= t.words * .2;
export const istFertig = t => { const d = get('d:' + t.id); return !!d && aehnlich(d.n, eintragVon(t.id)); };
export const setzeFertig = (t, ja) => put('d:' + t.id, ja ? { n: eintragVon(t.id).words } : null);
export function leseort(t) { const p = get('p:' + t.id); return p ? Math.min(p.n && !aehnlich(p.n, eintragVon(t.id)) ? 0 : p.w, eintragVon(t.id).words - 1) : 0; }
export const anteil = t => leseort(t) / Math.max(1, t.words - 1);
export const begonnen = t => leseort(t) > 0 && !istFertig(t);
/** Bekannte Vokabeln: verschiedene Grundformen aller verstandenen Texte, ohne Namen. */
export function bekannt() {
  const s = new Set();
  DB.texts.filter(istFertig).forEach(t => t.keys.forEach(k => k.endsWith("|PROPN") || s.add(k)));
  return s.size;
}
/* hidden: noch nicht freigegebene Stufe. Nicht anzeigen, aber für Lesestand und bekannte Wörter behalten. */
export const sortiert = level => DB.texts.filter(t => t.level === level && !t.hidden).sort((a, b) => a.step - b.step || (a.id < b.id ? -1 : 1));
export function naechster(id) {
  const t = eintragVon(id), alle = sortiert(t.level), i = alle.indexOf(t);
  return [...alle.slice(i + 1), ...alle.slice(0, i)].find(x => !istFertig(x)) || null;
}
/** Zuletzt gelesener, noch nicht verstandener Text. */
export function zuletztGelesen(reg) {
  return list('p:').map(([id]) => [reg['p:' + id][0], eintragVon(id)]).filter(x => x[1] && !x[1].hidden && begonnen(x[1])).sort((a, b) => b[0] - a[0])[0]?.[1];
}
