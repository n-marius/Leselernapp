// Betonungen und Formen gegen en.wiktionary abgleichen.
// Ausführen: https://en.wiktionary.org öffnen, Entwicklerkonsole, alles einfügen.
// Ergebnis "betonung" muss leer sein; "form" und "ungeprueft" einzeln ansehen.
var ZWEIG = 'main';
var fertig = (async () => {
  const B = `https://raw.githubusercontent.com/n-marius/Leselernapp/${ZWEIG}/data/`;
  const D = await (await fetch(B + 'woerterbuch.json', {cache: 'no-store'})).json();
  const L = await (await fetch(B + 'texts.json', {cache: 'no-store'})).json();
  const T = {texts: await Promise.all(L.texts.map(async x => (await fetch(`${B}texts/${x.id}.json`, {cache: 'no-store'})).json()))};
  for (const x of L.dialogs || []) {
    const d = await (await fetch(`${B}dialoge/${x.id}.json`, {cache: 'no-store'})).json();
    const zeilen = Object.values(d.nodes).flatMap(n => [...n.lines, ...(n.options || []).flatMap(o => [o, ...(o.reply || [])])]);
    T.texts.push({blocks: zeilen, questions: []});
  }
  const A = '\u0301', vow = /[аеєиіїоуюя]/g, W = {};
  const strip = s => s.split(A).join(''), low = s => s.toLowerCase().replace(/’/g, "'");
  const pos = s => { const p = []; let n = 0; for (const c of s) c === A ? p.push(n) : n++; return p; };
  const lemmas = Object.keys(D).map(k => k.split('|')[0]);
  let i = 0;
  const lade = async () => { while (i < lemmas.length) { const l = lemmas[i++]; for (let t = 0; t < 4; t++) { try {
    const r = await fetch('/w/api.php?action=parse&format=json&prop=text&redirects=1&page=' + encodeURIComponent(l));
    if (r.status === 429) { await new Promise(s => setTimeout(s, 3000)); continue; }
    const j = await r.json(); if (j.error) break;
    const doc = new DOMParser().parseFromString(j.parse.text['*'], 'text/html');
    W[l] = [...new Set([...doc.querySelectorAll('[lang="uk"]')].flatMap(e => e.textContent.match(/[а-яєіїґ'’\u0301-]+/gi) || []).map(low))];
    break; } catch (e) { await new Promise(s => setTimeout(s, 2000)); } } } };
  await Promise.all([lade(), lade(), lade()]);
  const betonung = [], form = [], ungeprueft = [];
  for (const k in D) {
    const l = k.split('|')[0], e = D[k], alle = new Set((W[l] || []).map(strip)), idx = {};
    (W[l] || []).filter(w => w.includes(A)).forEach(w => (idx[strip(w)] ??= []).push(w));
    const meine = new Set([e.betont]);
    e.tabellen.forEach(t => t.zeilen.forEach(z => z.formen.forEach(c => c.split(' / ').forEach(x => x !== '–' && meine.add(x)))));
    T.texts.forEach(x => x.blocks.forEach(b => b.tokens.forEach(q => { if (q.k === k) meine.add(q.s || q.t); })));
    for (const roh of meine) {
      const f = low(roh), u = strip(f), c = idx[u] || [];
      if (alle.size > 3 && !alle.has(u)) form.push(`${l}: ${f}`);
      if ((u.match(vow) || []).length < 2) continue;
      if (!c.length) { ungeprueft.push(f); continue; }
      const ok = new Set(c.flatMap(pos)), p = pos(f);
      if (!p.length || !p.every(x => ok.has(x))) betonung.push(`${l}: ${f} > ${[...new Set(c)].join(', ')}`);
    }
  }
  // Testfragen: Betonung gegen alle Nachschlagewerte
  const alleIdx = {};
  Object.values(W).flat().filter(w => w.includes(A)).forEach(w => (alleIdx[strip(w)] ??= []).push(w));
  T.texts.flatMap(x => x.questions.flatMap(q => [q.q, ...q.options])).flatMap(s => low(s).match(/[а-яєіїґ'\u0301-]+/g) || []).forEach(f => {
    const u = strip(f), c = alleIdx[u] || [];
    if ((u.match(vow) || []).length < 2) return;
    if (!c.length) { ungeprueft.push(f); return; }
    const ok = new Set(c.flatMap(pos)), p = pos(f);
    if (!p.length || !p.every(x => ok.has(x))) betonung.push(`Frage: ${f} > ${[...new Set(c)].join(', ')}`);
  });
  return {betonung, form, ungeprueft: [...new Set(ungeprueft)].join(' ')};
})();
fertig.then(console.log);
