// Test der Fehlerbewertung (js/pruefung.js): node tools/pruefung-test.mjs
// Mit --liste: zeigt je Lücke, welche Wörter des Wortschatzes als richtig oder weich durchgehen (Prüfung auf Eindeutigkeit).
import { readFileSync, readdirSync } from 'node:fs';
import { pruefer, norm } from '../js/pruefung.js';
const lies = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const dict = lies('data/woerterbuch.json'), pruefe = pruefer(dict);
const W = (t, k, x = {}) => ({ t, k, ...x });
const L = {
  kyiv: W('Києві', 'Київ|PROPN'), lviv: W('Львові', 'Львів|PROPN'), kit: W('кіт', 'кіт|NOUN'), kota: W('кота', 'кіт|NOUN', { auch: ['Борщика'] }),
  lyubyt: W('любить', 'любити|VERB'), lyublyu: W('люблю', 'любити|VERB'), zhyve: W('живе', 'жити|VERB'), isty: W('їсть', 'їсти|VERB'),
  borsch: W('Борщик', 'Борщик|PROPN'), smet: W('сметану', 'сметана|NOUN'), prog: W('програміст', 'програміст|NOUN'), robota: W('роботі', 'робота|NOUN'),
  iji: W('Її', 'вона|PRON'), kava: W('кава', 'кава|NOUN'), subota: W('субота', 'субота|NOUN'), dlya: W('для', 'для|ADP'), stari: W('старі', 'старий|ADJ'),
  mozhe: W('може', 'могти|VERB'), idut: W('йдуть', 'іти|VERB', { auch: ['ідуть'], nicht: [['їдуть', 'Das heißt „fahren“.']] }),
  kup: W('купити', 'купити|VERB', { weich: [['купувати', 'Aspekt']] }), sogodni: W('Сьогодні', 'сьогодні|ADV'), dim: W('дім', 'дім|NOUN'), pratsyuye: W('працює', 'працювати|VERB'),
  harne: W('гарне', 'гарний|ADJ'), smiet: W('сміється', 'сміятися|VERB'), imya: W("ім'я", "ім'я|NOUN"), ty: W('ти', 'ти|PRON'),
};
const FAELLE = `
kyiv Києві richtig | kyiv києві richtig | kyiv  Ки́єві richtig | kyiv Kyjiw null | kyiv в_Києві null | kyiv Київ weich | kyiv Києва weich | kyiv Київі weich
kyiv Кієві weich | kyiv Києви weich | kyiv Львові hart | kyiv Киеві weich | lviv Львіві weich | lviv Лвові weich | lviv Львів weich | lviv Львове weich
kit кит weich | kit кот weich | kit кота weich | kit пес hart | kit кіт. richtig | kota кіта weich | kota Борщика richtig | kota кіт weich | kota каву hart | kota кати hart
lyubyt любіть weich | lyubyt любит weich | lyubyt люблю weich | lyubyt любе weich | lyubyt хоче hart | lyublyu любю weich | lyublyu люблу weich | lyublyu лублю weich
zhyve жіве weich | zhyve живу weich | zhyve жити weich | zhyve жиє weich | zhyve шиве weich | zhyve працює hart | zhyve живет weich
isty їсть richtig | isty ість weich | isty їст weich | isty єсть hart | isty їдить weich | isty їзть weich | isty спить hart
borsch Боршик weich | borsch Борщік weich | borsch Борщ hart | borsch Борсчик hart | smet сметана weich | smet зметану weich | smet смитану weich | smet рибу hart | smet сметаню weich
prog програмист weich | prog программіст weich | prog прохраміст weich | prog прогаміст weich | prog програмітс weich | prog студент hart
robota работі hart | robota роботе weich | robota робота weich | robota роботу weich | iji Його hart | iji Іі weich | iji їі weich | iji Вона weich | iji Ії weich
kava кафа hart | kava каву weich | kava кафе hart | kava чай hart | subota зубота weich | subota суббота weich | subota неділя hart
dlya дла weich | dlya до hart | stari старий weich | stari стари weich | stari гарні hart | mozhe можу weich | mozhe могє weich | mozhe моше weich | mozhe хоче hart
idut ідуть richtig | idut їдуть hart | idut йдут weich | idut іде weich | idut йти weich | kup купувати weich | kup купіти weich | kup пити hart
sogodni сегодня hart | sogodni сьогодны weich | sogodni сёгодні weich | sogodni згодні hart | sogodni сьогодня hart | dim дом weich | dim діма weich | dim дим weich
pratsyuye працюе weich | pratsyuye працюваю weich | pratsyuye працюєт weich | harne харне weich | harne гарна weich | harne карне hart
smiet сміеться weich | smiet смієтся weich | smiet сміюся weich | imya імя weich | imya ім’я richtig | ty ті weich | ty ви hart | ty я hart`;
let schlecht = 0, n = 0;
for (const f of FAELLE.split(/[|\n]/).map(x => x.trim()).filter(Boolean)) {
  const [l, ein, soll] = f.split(/\s+/), r = pruefe(ein.replace('_', ' '), L[l]);
  n++;
  if (String(r.urteil) !== soll) { schlecht++; console.log(`FEHLER ${ein} für ${L[l].t}: ${r.urteil} (${r.art}) statt ${soll}`); }
}
const an = pruefe('Київі', L.kyiv);
if (an.stellen.join() !== '2') { schlecht++; console.log('FEHLER Stellen', an.stellen); }

// Jede hinterlegte Lücke: Lösung grün, Varianten wie angegeben, kein fremdes Wort des Wortschatzes grün oder weich
const alle = new Map();
for (const [k, e] of Object.entries(dict)) for (const f of [e.lemma, ...e.tabellen.flatMap(t => t.zeilen.flatMap(z => z.formen.flatMap(x => x.split(' / '))))]) if (/[а-яіїєґ]/i.test(f)) alle.set(norm(f) + '|' + k, [norm(f), k]);
const formen = [...alle.values()];
for (const d of readdirSync(new URL('../data/texts/', import.meta.url))) {
  const text = lies('data/texts/' + d), gesehen = new Set();
  for (const u of text.exercises || []) for (const l of u.tokens.filter(t => t.g)) {
    n++;
    const muss = (f, urteil) => { if (pruefe(f, l).urteil !== urteil) { schlecht++; console.log(`FEHLER ${text.id} ${u.id}: ${f} für ${l.t} ist nicht ${urteil}`); } };
    muss(l.t, 'richtig'); (l.auch || []).forEach(f => muss(f, 'richtig')); (l.weich || []).forEach(f => muss(f[0], 'weich')); (l.nicht || []).forEach(f => muss(f[0], 'hart'));
    if (!dict[l.k]) { schlecht++; console.log(`FEHLER ${text.id} ${u.id}: ${l.k} fehlt im Wörterbuch`); }
    const key = l.t + JSON.stringify([l.auch, l.weich, l.nicht]);
    if (!process.argv.includes('--liste') || gesehen.has(key)) continue;
    gesehen.add(key);
    const fremd = formen.filter(([f, k]) => k.replace('йти|', 'іти|') !== l.k && pruefe(f, l).urteil !== 'hart').map(([f, k]) => `${f} (${k.split('|')[0]}): ${pruefe(f, l).art}`);
    console.log(`${l.t}: ${fremd.join(', ') || '–'}`);
  }
}
console.log(`${n} Fälle, ${schlecht} Fehler`);
process.exit(schlecht ? 1 : 0);
