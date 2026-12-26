// Passcode-Abfrage beim ersten Öffnen und Entschlüsseln der geschützten Artikel (Gegenstück: tools/schloss.py).
// Auf dem Gerät bleibt der abgeleitete Schlüssel, nicht der Passcode.
import { $ } from './util.js';
const MERK = 'chytay.schluessel';
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const auf = (key, d) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.subarray(0, 12) }, key, d.subarray(12));
const einlesen = roh => crypto.subtle.importKey('raw', roh, 'AES-GCM', false, ['decrypt']);

async function passt(roh, schutz) {
  try { const key = await einlesen(roh); await auf(key, bytes(schutz.probe)); return key; } catch { return null; }
}
async function ableiten(code, schutz) {
  const basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(code.toLowerCase().replace(/[\s-]/g, '')), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(schutz.salt), iterations: schutz.iter }, basis, 256);
}
function abfragen(schutz) {
  const view = $('#view'), tabs = $('#tabs');
  tabs.hidden = true;
  view.innerHTML = `<div class="page schmal sperre"><h1 lang="uk">Читай</h1>
    <form><label for="code">Passcode</label><input id="code" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" required>
    <p class="lage schlecht" aria-live="polite"></p><button class="btn voll">Öffnen</button></form></div>`;
  return new Promise(fertig => $('form', view).onsubmit = async e => {
    e.preventDefault();
    const knopf = $('button', view), lage = $('.lage', view);
    knopf.disabled = true; lage.textContent = '';
    const roh = await ableiten($('#code').value, schutz), key = await passt(roh, schutz);
    if (!key) { lage.textContent = 'Der Passcode stimmt nicht.'; knopf.disabled = false; return; }
    localStorage.setItem(MERK, b64(roh));
    view.innerHTML = ''; tabs.hidden = false;
    fertig(key);
  });
}
export const geheimAdresse = schutz => 'data/geschuetzt.bin?v=' + schutz.v;
/** Fragt bei Bedarf den Passcode ab und gibt die geschützten Inhalte zurück ({texts, dict} oder null). */
export async function entsperren(schutz) {
  if (!schutz) return null;
  const gemerkt = localStorage.getItem(MERK);
  const key = (gemerkt && await passt(bytes(gemerkt), schutz)) || await abfragen(schutz);
  try {
    const r = await fetch(geheimAdresse(schutz));
    if (!r.ok) throw new Error(r.status);
    return JSON.parse(new TextDecoder().decode(await auf(key, new Uint8Array(await r.arrayBuffer()))));
  } catch (e) { console.error(e); return null; } // ohne Netz beim ersten Mal: freie Texte trotzdem zeigen
}
