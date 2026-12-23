// Einbände: Kreuzstichmuster wie auf ukrainischer Stickerei, je Text aus seiner Kennung berechnet.
const FARBEN = [ // Grund, Stich, zweiter Stich
  ['#a11d33', '#fff4e4', '#f2b541'], ['#16315f', '#f5f1e8', '#efbd3c'], ['#f1ece2', '#b01f30', '#1d1d22'],
  ['#1c5a50', '#f6eedc', '#ef9a5f'], ['#1d1d22', '#e2384a', '#f5f1e8'], ['#efb92f', '#2a1d14', '#a51c31'],
  ['#3d6da8', '#ffffff', '#ffd65a'], ['#6d2a4c', '#fbeadf', '#f0a63c']];
const zahl = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const nummer = t => +(t.id.match(/(\d+)$/)?.[1] || zahl(t.id)) - 1;
export const farben = t => FARBEN[nummer(t) % FARBEN.length];

/** Achtfach symmetrischer Stern: Liste [x, y, Farbe 1|2], Mitte bei 0/0. */
function stern(saat, r) {
  const bit = n => (saat >>> (n % 31)) & 1, punkte = [];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const a = Math.max(Math.abs(x), Math.abs(y)), b = Math.min(Math.abs(x), Math.abs(y)), d = a + b;
    if (d > r + (bit(3) ? 2 : 0) || (d > r && b < 2)) continue;
    const zacke = b === 0 || a === b;
    const an = d === r || (d % 3 === bit(1) && a - b !== 1 + bit(5)) || (zacke && d < r - 1 && bit(2)) || (a - b === 2 + bit(4) && d < r - 1);
    if (an) punkte.push([x, y, (d + bit(6)) % 4 === 0 || (a === b && bit(7)) ? 2 : 1]);
  }
  return punkte;
}
const kreuz = (x, y) => `M${x + .12} ${y + .12}l.76 .76m0-.76l-.76 .76`;
function stiche(punkte, [, eins, zwei]) {
  const pfad = f => punkte.filter(p => p[2] === f).map(([x, y]) => kreuz(x, y)).join('');
  return `<g fill="none" stroke-width=".34" stroke-linecap="square"><path stroke="${eins}" d="${pfad(1)}"/><path stroke="${zwei}" d="${pfad(2)}"/></g>`;
}
function band(saat, breite, y0, r) {
  const p = [], schritt = 2 * r;
  for (let cx = 0; cx <= breite + r; cx += schritt) stern(saat, r).forEach(([x, y, f]) => cx + x >= -1 && cx + x <= breite && p.push([cx + x, y0 + y, f]));
  for (let x = 0; x < breite; x++) { p.push([x, y0 - r - 2, x % 4 === 3 ? 2 : 1], [x, y0 + r + 2, x % 4 === 3 ? 2 : 1]); }
  return [...new Map(p.map(q => [q[0] + ',' + q[1], q])).values()];
}
/** Muster als SVG; der Titel liegt als HTML darüber (siehe .cover). */
export function cover(t) {
  const saat = zahl(t.id + t.title), f = farben(t), B = 36, H = 54;
  const muster = {
    buch: () => [...stern(saat, 15).map(([x, y, c]) => [x + 17.5, y + 36, c])],
    geschichte: () => band(saat, B, 43, 6),
    artikel: () => [...stern(saat, 13).map(([x, y, c]) => [x + 32, y + 48, c])],
    gespraech: () => band(saat, B, 45, 4),
  }[t.kind] || (() => band(saat, B, 43, 6));
  return `<svg viewBox="0 0 ${B} ${H}" aria-hidden="true"><rect width="${B}" height="${H}" fill="${f[0]}"/>${stiche(muster(), f)}</svg>`;
}
/** Kleine Zierleiste für die Titelseite im Reader, in Textfarbe. */
export function zier(t) {
  const p = band(zahl(t.id + t.title), 60, 5, 3).filter(q => Math.abs(q[1] - 5) <= 3);
  return `<svg class="zier" viewBox="0 1 60 8" aria-hidden="true"><path d="${p.map(([x, y]) => kreuz(x, y)).join('')}" fill="none" stroke="currentColor" stroke-width=".3"/></svg>`;
}
