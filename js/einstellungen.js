import { S, save } from './store.js';
import { $, $$, openSheet } from './util.js';
const FONTS = {
  literata: ['Literata', 'Literata,Georgia,serif'], newyork: ['New York', 'ui-serif,"New York",Georgia,serif'],
  georgia: ['Georgia', 'Georgia,serif'], sf: ['San Francisco', '-apple-system,system-ui,sans-serif'] };
const THEMES = { white: ['Weiß', '#ffffff'], paper: ['Papier', '#f6f4ef'], sepia: ['Sepia', '#f2e7d2'], grey: ['Grau', '#3a3a3c'], black: ['Schwarz', '#000000'] };
const nacht = matchMedia('(prefers-color-scheme:dark)');
export function schrift() {
  const s = S.set, hell = !['grey', 'black'].includes(s.theme), theme = s.night && nacht.matches && hell ? 'black' : s.theme;
  document.body.dataset.theme = theme;
  $('meta[name=theme-color]').content = THEMES[theme][1];
  const st = document.documentElement.style;
  st.setProperty('--ff', (FONTS[s.font] || FONTS.literata)[1]);
  st.setProperty('--fs', s.size + 'px');
  st.setProperty('--lh', s.lh);
}
nacht.addEventListener('change', schrift);

/** Darstellung; neu(mitText) setzt den geöffneten Text neu. */
export function einstellungen(neu) {
  const s = S.set, wahl = (name, werte) => `<div class="seg" data-n="${name}">${werte.map(([v, n, st = '']) => `<button data-v="${v}" aria-pressed="${String(s[name]) === String(v)}" style='${st}'>${n}</button>`).join('')}</div>`;
  const body = openSheet(`
    <div class="seg groesse"><button data-g="-1" aria-label="Schrift kleiner">A</button><output>${s.size}</output><button data-g="1" aria-label="Schrift größer">A</button></div>
    <div class="farben" data-n="theme">${Object.entries(THEMES).map(([k, [n, c]]) => `<button data-v="${k}" aria-pressed="${s.theme === k}" style="--c:${c};--t:${['grey', 'black'].includes(k) ? '#e8e8ea' : '#1b1c20'}"><i lang="uk">Аа</i>${n}</button>`).join('')}</div>
    <h3>Schriftart</h3>${wahl('font', Object.entries(FONTS).map(([k, [n, f]]) => [k, n, 'font-family:' + f]))}
    <h3>Zeilenabstand</h3>${wahl('lh', [[1.4, 'eng'], [1.6, 'normal'], [1.9, 'weit']])}
    <label class="schalter">Betonungszeichen<input type="checkbox" data-c="stress" ${s.stress ? 'checked' : ''}></label>
    <label class="schalter">Bekannte Wörter grün markieren<input type="checkbox" data-c="known" ${s.known !== false ? 'checked' : ''}></label>
    <label class="schalter">Dunkel, wenn das Gerät dunkel ist<input type="checkbox" data-c="night" ${s.night ? 'checked' : ''}></label>`, 'Darstellung');
  const fertig = mitText => { save(); schrift(); neu(mitText); };
  $$('[data-g]', body).forEach(b => b.onclick = () => { s.size = Math.max(15, Math.min(36, s.size + 1 * b.dataset.g)); $('output', body).textContent = s.size; fertig(); });
  $$('[data-n]', body).forEach(g => $$('button', g).forEach(b => b.onclick = () => {
    s[g.dataset.n] = g.dataset.n === 'lh' ? +b.dataset.v : b.dataset.v;
    $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b)); fertig();
  }));
  $$('[data-c]', body).forEach(i => i.onchange = () => { s[i.dataset.c] = i.checked; fertig(i.dataset.c === 'stress'); });
}
