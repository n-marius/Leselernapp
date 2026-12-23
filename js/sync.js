// Abgleich über einen geheimen GitHub-Gist. Der Schlüssel bleibt im Speicher dieses Geräts
// und geht ausschließlich an api.github.com.
import { S, merge, gleich, onChange, save } from './store.js';
const API = 'https://api.github.com', DATEI = 'chytay-sync.json', KEY = 'chytay.sync';
let K = {}; // {token, gist, at}
try { K = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const merke = () => localStorage.setItem(KEY, JSON.stringify(K));

export const status = { laeuft: false, fehler: '' };
export const verbunden = () => !!K.token;
export const zuletzt = () => K.at || 0;
let melden = () => {};
/** f(neueDaten) wird nach jedem Abgleich und bei jeder Statusänderung aufgerufen. */
export const onSync = f => melden = f;

class Fehler extends Error {}
async function api(pfad, methode = 'GET', body) {
  let r;
  try {
    r = await fetch(API + pfad, { method: methode, cache: 'no-store', body: body && JSON.stringify(body),
      headers: { Authorization: 'Bearer ' + K.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } });
  } catch { throw new Fehler('Keine Verbindung. Wird später nachgeholt.'); }
  if (r.ok) return r.json();
  if (r.status === 401) throw new Fehler('GitHub lehnt den Schlüssel ab. Er ist falsch oder abgelaufen.');
  if (r.status === 404 && methode === 'GET') return null;
  if (r.status === 429 || r.headers.get('x-ratelimit-remaining') === '0') throw new Fehler('GitHub bittet um eine Pause. Später erneut versuchen.');
  if (r.status === 403 || r.status === 404) throw new Fehler('Dem Schlüssel fehlt das Recht „Gists: Read and write“.');
  throw new Fehler(`GitHub antwortet mit Fehler ${r.status}.`);
}
const inhalt = () => ({ [DATEI]: { content: JSON.stringify({ app: 'chytay', reg: S.reg }) } });

async function finden() {
  const treffer = [];
  for (let seite = 1; seite <= 20; seite++) {
    const g = await api(`/gists?per_page=100&page=${seite}`) || [];
    treffer.push(...g.filter(x => x.files[DATEI]));
    if (g.length < 100) break;
  }
  // Falls zwei Geräte gleichzeitig angelegt haben: beide einigen sich auf den ältesten
  return treffer.sort((a, b) => a.created_at < b.created_at ? -1 : 1)[0]?.id;
}
async function ablauf() {
  let gist = K.gist && await api('/gists/' + K.gist);
  if (!gist) {
    const id = await finden();
    gist = id ? await api('/gists/' + id) : await api('/gists', 'POST', { description: 'Lesestand der App Читай', public: false, files: inhalt() });
    K.gist = gist.id; merke();
  }
  const f = gist.files[DATEI];
  let fern = {};
  if (f) {
    const text = f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content;
    try { fern = JSON.parse(text).reg || {}; } catch { throw new Fehler('Die Datei im Gist ist beschädigt. Es wurde nichts überschrieben.'); }
  }
  const neu = merge(S.reg, fern);
  if (neu) save();
  if (!gleich(S.reg, fern)) await api('/gists/' + gist.id, 'PATCH', { files: inhalt() });
  return neu;
}
let nochmal = false;
export async function sync() {
  if (!K.token) return;
  if (status.laeuft) { nochmal = true; return; }
  status.laeuft = true; melden(false);
  let neu = false;
  try { neu = await ablauf(); status.fehler = ''; K.at = Date.now(); merke(); }
  catch (e) { status.fehler = e instanceof Fehler ? e.message : 'Abgleich fehlgeschlagen: ' + e.message; }
  status.laeuft = false; melden(neu);
  if (nochmal) { nochmal = false; sync(); }
}
export async function verbinden(token) { K = { token: token.trim() }; await sync(); if (status.fehler && !K.gist) K = {}; merke(); melden(false); return verbunden(); }
export function trennen() { K = {}; localStorage.removeItem(KEY); status.fehler = ''; melden(false); }

let uhr;
onChange(() => { if (K.token) { clearTimeout(uhr); uhr = setTimeout(sync, 4000); } });
document.addEventListener('visibilitychange', () => { clearTimeout(uhr); sync(); });
addEventListener('online', sync);
