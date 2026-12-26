export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const ohne = s => String(s).replace(/\u0301/g, '');
export const bare = k => k.split('|')[0];
const I = {
  zurueck: '<path d="M15 5l-7 7 7 7"/>', inhalt: '<path d="M4 7h16M4 12h16M4 17h10"/>', zu: '<path d="M6 6l12 12M18 6L6 18"/>',
  ton: '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 010 6M18.5 6.500a8 8 0 010 11"/>', haken: '<path d="M5 13l4.500 4.500L19 7"/>',
  regler: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  buch: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>',
  blasen: '<path d="M4 5h11v8H9l-3 3v-3H4zM18 9h2v8h-2v3l-3-3h-5v-1"/>', pfeil: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  rueckgaengig: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 016 6"/>',
  tabelle: '<path d="M4 5h16v14H4zM4 10h16M10 10v9"/>',
  liste: '<path d="M7 4h10v16l-5-3.500L7 20z"/>', auge: '<path d="M3 12c2.500-4.500 5.500-6.500 9-6.500s6.500 2 9 6.500c-2.500 4.500-5.500 6.500-9 6.500S5.500 16.500 3 12z"/><circle cx="12" cy="12" r="2.800"/>',
};
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ---------- Vorlesen ---------- */
export const kannSprechen = 'speechSynthesis' in window;
export function speak(text) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(ohne(text));
  u.lang = 'uk-UA'; u.rate = .85;
  u.voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('uk')) || null;
  speechSynthesis.speak(u);
}

/* ---------- Blatt von unten ---------- */
const sheet = $('#sheet');
let zurueck;
export function openSheet(html, titel = '') {
  $('.kopf b', sheet).textContent = titel;
  const body = $('.body', sheet);
  body.innerHTML = html; body.scrollTop = 0;
  if (sheet.hidden) { zurueck = document.activeElement; sheet.hidden = false; $('.close', sheet).focus({ preventScroll: true }); }
  return body;
}
export function closeSheet() { if (!sheet.hidden) { sheet.hidden = true; zurueck?.focus?.({ preventScroll: true }); } }
export const sheetOffen = () => !sheet.hidden;
$('.close', sheet).innerHTML = icon('zu');
$('.close', sheet).onclick = $('.backdrop', sheet).onclick = closeSheet;
addEventListener('keydown', e => e.key === 'Escape' && closeSheet());
