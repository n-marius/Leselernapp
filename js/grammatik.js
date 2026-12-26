// Grammatiksammlung: Liste (#/grammatik) und Übersicht (#/grammatik/<id>).
// Feste Inhalte, unabhängig von den Sprachstufen. In Zellen trennt | den Stamm von der Endung.
import { $, esc, icon } from './util.js';

const view = $('#view');
const KYR = /[\u0400-\u04ff]/;
const FAELLE = ['Nom.', 'Gen.', 'Dat.', 'Akk.', 'Instr.', 'Lok.', 'Vok.'];
const PERS = ['я', 'ти', 'він, вона́', 'ми', 'ви', 'вони́'];
// Spalten → Zeilen mit Beschriftung
const nach = (namen, ...spalten) => namen.map((n, i) => [n, ...spalten.map(s => s[i])]);
const zahl = (...formen) => formen;
const t = (titel, spalten, zeilen, hinweis) => ({ titel, spalten, zeilen, hinweis });
const sgpl = (titel, sg, pl, hinweis) => t(titel, ['Singular', 'Plural'], nach(FAELLE, sg.split(', '), pl.split(', ')), hinweis);
const praes = (titel, ...verben) => t(titel, verben.map(v => v[0]), nach(PERS, ...verben.map(v => v[1].split(', '))));

export const THEMEN = [
  { id: 'faelle', gruppe: 'Substantive', titel: 'Die sieben Fälle', sub: 'Fragen und Gebrauch', teile: [
    t('', ['Frage', 'Gebrauch'], [
      ['Nom.', 'хто? що?', 'Subjekt; nach це'],
      ['Gen.', 'кого́? чого́?', 'Besitz, Menge, Verneinung (нема́є), ab 5'],
      ['Dat.', 'кому́? чому́?', 'indirektes Objekt, Alter, Befinden (мені́ хо́лодно)'],
      ['Akk.', 'кого́? що?', 'direktes Objekt, Richtung (в, на)'],
      ['Instr.', 'ким? чим?', 'Mittel, Begleitung (з), Beruf nach бу́ти'],
      ['Lok.', 'на ко́му? на чо́му?', 'Ort und Zeit, nur mit Präposition'],
      ['Vok.', '—', 'Anrede'],
    ]),
  ] },
  { id: 'dekl1', gruppe: 'Substantive', titel: '1. Deklination', sub: 'auf -а, -я (meist feminin)', teile: [
    sgpl('hart: кни́га (Buch)', 'кни́г|а, кни́г|и, кни́з|і, кни́г|у, кни́г|ою, кни́з|і, кни́г|о', 'кни́г|и, книг, кни́г|ам, кни́г|и, кни́г|ами, кни́г|ах, кни́г|и'),
    sgpl('weich: земля́ (Erde)', 'земл|я́, земл|і́, земл|і́, зе́мл|ю, земл|е́ю, земл|і́, зе́мл|е', 'зе́мл|і, земе́ль, зе́мл|ям, зе́мл|і, зе́мл|ями, зе́мл|ях, зе́мл|і'),
    sgpl('auf -ія: наді́я (Hoffnung)', 'наді́|я, наді́|ї, наді́|ї, наді́|ю, наді́|єю, наді́|ї, наді́|є', 'наді́|ї, наді́|й, наді́|ям, наді́|ї, наді́|ями, наді́|ях, наді́|ї',
      'Vor -і wird г → з, к → ц, х → с (нога́ → нозі́, ру́ка → руці́, му́ха → му́сі). Bei Personen ist der Akk. Pl. gleich dem Gen. Pl. (ба́чу по́друг). Die Betonung kann wechseln.'),
  ] },
  { id: 'dekl2m', gruppe: 'Substantive', titel: '2. Deklination maskulin', sub: 'auf Konsonant oder -о', teile: [
    sgpl('hart, belebt: студе́нт', 'студе́нт, студе́нт|а, студе́нт|ові, студе́нт|а, студе́нт|ом, студе́нт|ові, студе́нт|е', 'студе́нт|и, студе́нт|ів, студе́нт|ам, студе́нт|ів, студе́нт|ами, студе́нт|ах, студе́нт|и'),
    sgpl('hart, unbelebt: стіл (Tisch)', 'стіл, стол|а́, стол|у́, стіл, стол|о́м, стол|і́, сто́л|е', 'стол|и́, стол|і́в, стол|а́м, стол|и́, стол|а́ми, стол|а́х, стол|и́'),
    sgpl('weich: учи́тель (Lehrer)', 'учи́тель, учи́тел|я, учи́тел|еві, учи́тел|я, учи́тел|ем, учи́тел|еві, учи́тел|ю', 'учител|і́, учител|і́в, учител|я́м, учител|і́в, учител|я́ми, учител|я́х, учител|і́'),
    sgpl('auf -й: край (Land, Rand)', 'край, кра́|ю, кра́|ю, край, кра́|єм, кра|ю́, кра́|ю', 'кра|ї́, кра|ї́в, кра|я́м, кра|ї́, кра|я́ми, кра|я́х, кра|ї́',
      'Gen. Sg.: -а/-я bei Lebewesen und klar abgegrenzten Dingen, oft -у/-ю bei Stoffen, Abstrakta, Orten (ча́ю, ча́су, па́рку). Akk.: belebt = Gen., unbelebt = Nom. Dat. auch -у/-ю (студе́нтові / студе́нту).'),
  ] },
  { id: 'dekl2n', gruppe: 'Substantive', titel: '2. Deklination neutral', sub: 'auf -о, -е, -я', teile: [
    sgpl('hart: мі́сто (Stadt)', 'мі́ст|о, мі́ст|а, мі́ст|у, мі́ст|о, мі́ст|ом, мі́ст|і, мі́ст|о', 'міст|а́, міст, міст|а́м, міст|а́, міст|а́ми, міст|а́х, міст|а́'),
    sgpl('weich: мо́ре (Meer)', 'мо́р|е, мо́р|я, мо́р|ю, мо́р|е, мо́р|ем, мо́р|і, мо́р|е', 'мор|я́, мор|і́в, мор|я́м, мор|я́, мор|я́ми, мор|я́х, мор|я́'),
    sgpl('auf -ння: пита́ння (Frage)', 'пита́нн|я, пита́нн|я, пита́нн|ю, пита́нн|я, пита́нн|ям, пита́нн|і, пита́нн|я', 'пита́нн|я, пита́нь, пита́нн|ям, пита́нн|я, пита́нн|ями, пита́нн|ях, пита́нн|я'),
  ] },
  { id: 'dekl3', gruppe: 'Substantive', titel: '3. und 4. Deklination', sub: 'ніч, ім’я́, теля́', teile: [
    sgpl('3.: feminin auf Konsonant, ніч (Nacht)', 'ніч, но́ч|і, но́ч|і, ніч, ні́чч|ю, но́ч|і, но́ч|е', 'но́ч|і, ноч|е́й, ноч|а́м, но́ч|і, ноч|а́ми, ноч|а́х, но́ч|і'),
    sgpl('4.: ім’я́ (Vorname)', 'ім’я́, і́мен|і, і́мен|і, ім’я́, і́мен|ем, і́мен|і, ім’я́', 'імен|а́, іме́н, імен|а́м, імен|а́, імен|а́ми, імен|а́х, імен|а́', 'Im Sg. auch: Gen. ім’я́, Instr. ім’я́м.'),
    sgpl('4.: Jungtiere, теля́ (Kalb)', 'тел|я́, тел|я́ти, тел|я́ті, тел|я́, тел|я́м, тел|я́ті, тел|я́', 'тел|я́та, тел|я́т, тел|я́там, тел|я́т, тел|я́тами, тел|я́тах, тел|я́та'),
  ] },
  { id: 'adj', gruppe: 'Adjektive und Pronomen', titel: 'Adjektive', sub: 'harte und weiche Deklination', teile: [
    ...[['hart: нови́й (neu)', 'нов|и́й, нов|е́, нов|а́, нов|і́; нов|о́го, нов|о́го, нов|о́ї, нов|и́х; нов|о́му, нов|о́му, нов|і́й, нов|и́м; нов|и́й, нов|е́, нов|у́, нов|і́; нов|и́м, нов|и́м, нов|о́ю, нов|и́ми; нов|о́му, нов|о́му, нов|і́й, нов|и́х'],
      ['weich: си́ній (blau)', 'си́н|ій, си́н|є, си́н|я, си́н|і; си́н|ього, си́н|ього, си́н|ьої, си́н|іх; си́н|ьому, си́н|ьому, си́н|ій, си́н|ім; си́н|ій, си́н|є, си́н|ю, си́н|і; си́н|ім, си́н|ім, си́н|ьою, си́н|іми; си́н|ьому, си́н|ьому, си́н|ій, си́н|іх']]
      .map(([titel, f]) => t(titel, ['mask.', 'neutr.', 'fem.', 'Plural'], nach(FAELLE.slice(0, 6), ...[0, 1, 2, 3].map(i => f.split('; ').map(z => z.split(', ')[i]))),
        'Vok. = Nom. Akk. mask. und Pl. bei Lebewesen wie Gen. Lok. mask./neutr. auch -ім (нові́м).')),
    t('Steigerung', ['Komparativ', 'Superlativ'], [
      ['нови́й', 'нові́ший', 'найнові́ший'], ['до́брий', 'кра́щий', 'найкра́щий'], ['пога́ний', 'гі́рший', 'найгі́рший'],
      ['вели́кий', 'бі́льший', 'найбі́льший'], ['мали́й', 'ме́нший', 'найме́нший'], ['висо́кий', 'ви́щий', 'найви́щий'],
    ], '„als“: ніж, за + Akk. (ста́рший за ме́не).'),
  ] },
  { id: 'pron', gruppe: 'Adjektive und Pronomen', titel: 'Personalpronomen', sub: 'я, ти, він … und себе́', teile: [
    t('Singular', ['я', 'ти', 'він / воно́', 'вона́'], nach(FAELLE.slice(0, 6),
      ['я', 'мене́', 'мені́', 'мене́', 'мно́ю', 'мені́'], ['ти', 'тебе́', 'тобі́', 'тебе́', 'тобо́ю', 'тобі́'],
      ['він / воно́', 'його́', 'йому́', 'його́', 'ним', 'ньо́му'], ['вона́', 'її́', 'їй', 'її́', 'не́ю', 'ній'])),
    t('Plural und reflexiv', ['ми', 'ви', 'вони́', 'себе́'], nach(FAELLE.slice(0, 6),
      ['ми', 'нас', 'нам', 'нас', 'на́ми', 'нас'], ['ви', 'вас', 'вам', 'вас', 'ва́ми', 'вас'],
      ['вони́', 'їх', 'їм', 'їх', 'ни́ми', 'них'], ['—', 'себе́', 'собі́', 'себе́', 'собо́ю', 'собі́']),
      'Nach Präpositionen beginnt die 3. Person mit н- (у ньо́го, з не́ю, для них).'),
  ] },
  { id: 'poss', gruppe: 'Adjektive und Pronomen', titel: 'Possessiv- und Zeigepronomen', sub: 'мій, наш, цей, той', teile: [
    ...[['мій (mein), ebenso твій, свій', 'мій, моє́, моя́, мої́; мого́, мого́, моє́ї, мої́х; моє́му, моє́му, мої́й, мої́м; мій, моє́, мою́, мої́; мої́м, мої́м, моє́ю, мої́ми; моє́му, моє́му, мої́й, мої́х'],
      ['наш (unser), ebenso ваш', 'наш, на́ше, на́ша, на́ші; на́шого, на́шого, на́шої, на́ших; на́шому, на́шому, на́шій, на́шим; наш, на́ше, на́шу, на́ші; на́шим, на́шим, на́шою, на́шими; на́шому, на́шому, на́шій, на́ших'],
      ['цей (dieser)', 'цей, це, ця, ці; цього́, цього́, ціє́ї, цих; цьому́, цьому́, цій, цим; цей, це, цю, ці; цим, цим, ціє́ю, ци́ми; цьому́, цьому́, цій, цих'],
      ['той (jener)', 'той, те, та, ті; того́, того́, тіє́ї, тих; тому́, тому́, тій, тим; той, те, ту, ті; тим, тим, тіє́ю, ти́ми; тому́, тому́, тій, тих']]
      .map(([titel, f]) => t(titel, ['mask.', 'neutr.', 'fem.', 'Plural'], nach(FAELLE.slice(0, 6), ...[0, 1, 2, 3].map(i => f.split('; ').map(z => z.split(', ')[i]))))),
    { titel: 'Unveränderlich', liste: ['його́ – sein', 'її́ – ihr (einer Frau)'], hinweis: 'їх (ihr, Plural) ebenso; daneben das deklinierbare ї́хній. Akk. mask./Pl. bei Lebewesen wie Gen.' },
  ] },
  { id: 'frage', gruppe: 'Adjektive und Pronomen', titel: 'Fragewörter', sub: 'хто, що, де, коли …', teile: [
    t('', ['wer', 'was'], nach(FAELLE.slice(0, 6), ['хто', 'кого́', 'кому́', 'кого́', 'ким', 'ко́му'], ['що', 'чого́', 'чому́', 'що', 'чим', 'чо́му'])),
    { titel: 'Weitere', liste: ['де – wo', 'куди́ – wohin', 'зві́дки – woher', 'коли́ – wann', 'як – wie', 'чому́ – warum', 'скі́льки – wie viel', 'яки́й – was für ein', 'котри́й – der wievielte', 'чий – wessen'] },
  ] },
  { id: 'zahlen', gruppe: 'Zahlen und Zeit', titel: 'Zahlen', sub: 'Grund- und Ordnungszahlen', teile: [
    t('Grundzahlen', ['+0', '+10', '×10'], [
      ['1', 'оди́н', 'одина́дцять', 'де́сять'], ['2', 'два', 'двана́дцять', 'два́дцять'], ['3', 'три', 'трина́дцять', 'три́дцять'],
      ['4', 'чоти́ри', 'чотирна́дцять', 'со́рок'], ['5', 'п’ять', 'п’ятна́дцять', 'п’ятдеся́т'], ['6', 'шість', 'шістна́дцять', 'шістдеся́т'],
      ['7', 'сім', 'сімна́дцять', 'сімдеся́т'], ['8', 'ві́сім', 'вісімна́дцять', 'вісімдеся́т'], ['9', 'де́в’ять', 'дев’ятна́дцять', 'дев’яно́сто'],
    ]),
    { titel: 'Große Zahlen', liste: ['100 сто', '200 дві́сті', '300 три́ста', '400 чоти́риста', '500 п’ятсо́т', '1000 ти́сяча', '1 000 000 мільйо́н'] },
    { titel: 'Ordnungszahlen', liste: ['1. пе́рший', '2. дру́гий', '3. тре́тій', '4. четве́ртий', '5. п’я́тий', '6. шо́стий', '7. сьо́мий', '8. во́сьмий', '9. дев’я́тий', '10. деся́тий'], hinweis: 'Deklination wie Adjektive (тре́тій weich).' },
  ] },
  { id: 'zahlfall', gruppe: 'Zahlen und Zeit', titel: 'Zahl und Substantiv', sub: 'Fall nach Zahlen, Deklination', teile: [
    t('Im Nominativ und unbelebten Akkusativ', ['Form', 'Beispiel'], [
      ['1, 21, 31', 'Nom. Sg.', 'оди́н стіл, одна́ кни́га, одне́ вікно́'],
      ['2–4, 22–24', 'Nom. Pl.', 'два столи́, дві кни́ги, три вікна́'],
      ['0, 5–20, 25', 'Gen. Pl.', 'п’ять столі́в, сім книг'],
    ], 'Die letzte Stelle entscheidet, aber 11–14 immer mit Gen. Pl.'),
    t('Deklination', ['2', '3', '5'], nach(FAELLE.slice(0, 6),
      zahl('два / дві', 'двох', 'двом', 'два / двох', 'двома́', 'двох'), zahl('три', 'трьох', 'трьом', 'три / трьох', 'трьома́', 'трьох'),
      zahl('п’ять', 'п’ятьо́х', 'п’ятьо́м', 'п’ять / п’ятьо́х', 'п’ятьма́', 'п’ятьо́х')), 'дві steht vor Feminina. Bei 5 auch п’яти́ (Gen., Dat., Lok.).'),
  ] },
  { id: 'zeit', gruppe: 'Zahlen und Zeit', titel: 'Uhrzeit und Kalender', sub: 'Stunde, Wochentage, Monate', teile: [
    t('Uhrzeit', ['Ukrainisch', 'Deutsch'], [['Frage', 'Котра́ годи́на?', 'Wie spät ist es?'], ['1:00', 'пе́рша годи́на', 'ein Uhr'], ['um 2', 'о дру́гій', 'um zwei'], ['2:30', 'пів на тре́тю', 'halb drei']]),
    { titel: 'Wochentage', liste: ['понеді́лок', 'вівто́рок', 'середа́', 'четве́р', 'п’я́тниця', 'субо́та', 'неді́ля'], hinweis: '„am Montag“: у понеді́лок.' },
    { titel: 'Monate', liste: ['сі́чень', 'лю́тий', 'бе́резень', 'кві́тень', 'тра́вень', 'че́рвень', 'ли́пень', 'се́рпень', 'ве́ресень', 'жо́втень', 'листопа́д', 'гру́день'], hinweis: '„im Januar“: у сі́чні. Datum: пе́рше сі́чня.' },
  ] },
  { id: 'praesens', gruppe: 'Verben', titel: 'Präsens', sub: '1. und 2. Konjugation', teile: [
    praes('1. Konjugation (-ють, -уть)', ['чита́ти', 'чита́|ю, чита́|єш, чита́|є, чита́|ємо, чита́|єте, чита́|ють'], ['писа́ти', 'пиш|у́, пи́ш|еш, пи́ш|е, пи́ш|емо, пи́ш|ете, пи́ш|уть']),
    praes('2. Konjugation (-ять, -ать)', ['говори́ти', 'говор|ю́, гово́р|иш, гово́р|ить, гово́р|имо, гово́р|ите, гово́р|ять'], ['люби́ти', 'любл|ю́, лю́б|иш, лю́б|ить, лю́б|имо, лю́б|ите, лю́бл|ять']),
    t('Lautwechsel in der 1. Person', ['Infinitiv', 'я'], [
      ['д → дж', 'ходи́ти', 'ходжу́'], ['т → ч', 'плати́ти', 'плачу́'], ['з → ж', 'вози́ти', 'вожу́'], ['с → ш', 'проси́ти', 'прошу́'], ['б, п, в, м + л', 'роби́ти', 'роблю́'],
    ], 'In der 1. Konjugation kann der Wechsel durchgehen (писа́ти → пишу́, пи́шеш).'),
  ] },
  { id: 'unreg', gruppe: 'Verben', titel: 'Wichtige unregelmäßige Verben', sub: 'бу́ти, ї́сти, да́ти, іти́ …', teile: [
    praes('Besondere Endungen', ['ї́сти (essen)', 'їм, їси́, їсть, їмо́, їсте́, їдя́ть'], ['да́ти (geben, Futur)', 'дам, даси́, дасть, дамо́, дасте́, даду́ть']),
    praes('Wollen und können', ['хоті́ти', 'хо́чу, хо́чеш, хо́че, хо́чемо, хо́чете, хо́чуть'], ['могти́', 'мо́жу, мо́жеш, мо́же, мо́жемо, мо́жете, мо́жуть']),
    praes('Gehen und fahren', ['іти́', 'іду́, іде́ш, іде́, ідемо́, ідете́, іду́ть'], ['ї́хати', 'ї́ду, ї́деш, ї́де, ї́демо, ї́дете, ї́дуть']),
    t('бу́ти (sein)', ['Präteritum', 'Futur'], nach(PERS, ['був / була́', 'був / була́', 'був / була́', 'були́', 'були́', 'були́'], ['бу́ду', 'бу́деш', 'бу́де', 'бу́демо', 'бу́дете', 'бу́дуть']),
      'Im Präsens steht є für alle Personen und entfällt oft.'),
  ] },
  { id: 'praet', gruppe: 'Verben', titel: 'Vergangenheit', sub: 'nach Geschlecht und Zahl', teile: [
    t('', ['чита́ти', 'вчи́тися', 'іти́'], nach(['mask.', 'fem.', 'neutr.', 'Plural'],
      ['чита́|в', 'чита́|ла', 'чита́|ло', 'чита́|ли'], ['вчи́|вся', 'вчи́|лася', 'вчи́|лося', 'вчи́|лися'], ['ішо́в', 'ішла́', 'ішло́', 'ішли́']),
      'Die Person zeigt nur das Pronomen (я чита́в, ти чита́ла). Ohne -в im Mask.: міг, могла́; ніс, несла́.'),
  ] },
  { id: 'futur', gruppe: 'Verben', titel: 'Zukunft', sub: 'drei Bildungen', teile: [
    praes('Unvollendet (beide gleichwertig)', ['бу́ду + Infinitiv', 'бу́ду чита́ти, бу́деш чита́ти, бу́де чита́ти, бу́демо чита́ти, бу́дете чита́ти, бу́дуть чита́ти'], ['in einem Wort', 'чита́ти|му, чита́ти|меш, чита́ти|ме, чита́ти|мемо, чита́ти|мете, чита́ти|муть']),
    praes('Vollendet (Präsensendungen)', ['прочита́ти', 'прочита́|ю, прочита́|єш, прочита́|є, прочита́|ємо, прочита́|єте, прочита́|ють'], ['написа́ти', 'напиш|у́, напи́ш|еш, напи́ш|е, напи́ш|емо, напи́ш|ете, напи́ш|уть']),
  ] },
  { id: 'imper', gruppe: 'Verben', titel: 'Befehlsform und Konditional', sub: 'чита́й, іді́ть, я б хоті́в', teile: [
    t('Imperativ', ['чита́ти', 'писа́ти', 'говори́ти', 'сі́сти'], nach(['ти', 'ми', 'ви'],
      ['чита́|й', 'чита́|ймо', 'чита́|йте'], ['пиш|и́', 'пиш|і́мо', 'пиш|і́ть'], ['говор|и́', 'говор|і́мо', 'говор|і́ть'], ['сядь', 'ся́дьмо', 'ся́дьте']),
      '3. Person: хай / неха́й + Präsens oder Futur (хай чита́є).'),
    t('Konditional: Vergangenheit + би / б', ['Beispiel', 'Deutsch'], [['mask.', 'я хоті́в би', 'ich würde wollen'], ['fem.', 'я хоті́ла б', 'ich würde wollen'], ['Plural', 'ми пішли́ б', 'wir würden gehen']],
      'би nach Konsonant, б nach Vokal. Mit якби́ (wenn) und щоб (damit).'),
  ] },
  { id: 'aspekt', gruppe: 'Verben', titel: 'Aspektpaare', sub: 'Verlauf oder Ergebnis', teile: [
    t('', ['unvollendet', 'vollendet'], [
      ['tun', 'роби́ти', 'зроби́ти'], ['schreiben', 'писа́ти', 'написа́ти'], ['lesen', 'чита́ти', 'прочита́ти'], ['kaufen', 'купува́ти', 'купи́ти'],
      ['nehmen', 'бра́ти', 'узя́ти'], ['sagen', 'каза́ти', 'сказа́ти'], ['geben', 'дава́ти', 'да́ти'], ['sehen', 'ба́чити', 'поба́чити'], ['öffnen', 'відкрива́ти', 'відкри́ти'],
    ], 'Unvollendet: Verlauf, Wiederholung, Gegenwart. Vollendet: einmal und abgeschlossen; seine Präsensformen bedeuten Zukunft.'),
  ] },
  { id: 'bewegung', gruppe: 'Verben', titel: 'Bewegungsverben', sub: 'eine Richtung oder hin und her', teile: [
    t('', ['gerichtet', 'ungerichtet'], [
      ['gehen', 'іти́', 'ходи́ти'], ['fahren', 'ї́хати', 'ї́здити'], ['laufen', 'бі́гти', 'бі́гати'], ['fliegen', 'леті́ти', 'літа́ти'],
      ['schwimmen', 'пливти́', 'пла́вати'], ['tragen', 'нести́', 'носи́ти'], ['führen', 'вести́', 'води́ти'], ['befördern', 'везти́', 'вози́ти'],
    ], 'Gerichtet: jetzt, in eine Richtung. Ungerichtet: gewohnheitsmäßig, hin und zurück, Fähigkeit.'),
    { titel: 'Vorsilben', liste: ['при- an, her', 'ви- hinaus', 'у- / в- hinein', 'пере- hinüber', 'по- los', 'під- heran', 'від- weg', 'за- kurz vorbei'] },
  ] },
  { id: 'praep', gruppe: 'Satz und Laut', titel: 'Präpositionen', sub: 'nach Fällen geordnet', teile: [
    t('', ['Präpositionen'], [
      ['Gen.', 'без (ohne), бі́ля (bei), для (für), до (bis, zu), з (aus), від (von), пі́сля (nach), у (bei)'],
      ['Dat.', 'завдяки́ (dank)'],
      ['Akk.', 'в/у, на (wohin), за (für), про (über), че́рез (durch, wegen, in)'],
      ['Instr.', 'з (mit), над (über), під (unter), пе́ред (vor), за (hinter), між (zwischen)'],
      ['Lok.', 'в/у, на (wo), о (um … Uhr), по (auf … entlang), при (bei)'],
    ]),
  ] },
  { id: 'laute', gruppe: 'Satz und Laut', titel: 'Wohlklang und Lautwechsel', sub: 'у/в, і/й, з/із/зі, г→з', teile: [
    t('Wohlklang', ['zwischen Konsonanten', 'zwischen Vokalen'], [['in', 'у', 'в'], ['und', 'і', 'й']], 'з „mit, aus“: із vor Zischlauten möglich, зі vor schwierigen Gruppen (зі мно́ю).'),
    t('Konsonantenwechsel', ['vor -і (Dat., Lok.)', 'Vokativ, Verb'], [['г', 'нога́ → нозі́', 'друг → дру́же'], ['к', 'рука́ → руці́', 'коза́к → коза́че'], ['х', 'му́ха → му́сі', 'пасту́х → пасту́ше']]),
    t('Vokalwechsel', ['Nom.', 'Gen.'], [['і → о', 'стіл', 'стола́'], ['і → е', 'піч', 'пе́чі'], ['о fällt aus', 'сон', 'сну'], ['е fällt aus', 'день', 'дня']]),
  ] },
];

/* ---------- Anzeige ---------- */
const wort = s => String(s).split(' / ').map(x => { const [a, b] = x.split('|'); return esc(a) + (b ? `<em>${esc(b)}</em>` : ''); }).join(' / ');
const lang = s => KYR.test(s) ? ' lang="uk"' : '';
const tafel = x => `${x.titel ? `<h2>${esc(x.titel)}</h2>` : ''}${x.liste
  ? `<ul class="gliste">${x.liste.map(v => `<li${lang(v)}>${esc(v)}</li>`).join('')}</ul>`
  : `<div class="scroll"><table><thead><tr><td></td>${x.spalten.map(s => `<th scope="col"${lang(s)}>${esc(s)}</th>`).join('')}</tr></thead><tbody>${x.zeilen.map(([n, ...z]) =>
    `<tr><th scope="row"${lang(n)}>${esc(n)}</th>${z.map(f => `<td${lang(f)}>${wort(f)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}${x.hinweis ? `<p class="muted hin">${esc(x.hinweis)}</p>` : ''}`;

export const thema = id => THEMEN.find(x => x.id === id);
export function grammatik() {
  const gruppen = [...new Set(THEMEN.map(x => x.gruppe))];
  view.innerHTML = `<div class="page schmal"><header class="top"><h1>Grammatik</h1></header>${gruppen.map(g =>
    `<section><h2>${g}</h2><ul class="themen">${THEMEN.filter(x => x.gruppe === g).map(x =>
      `<li><a href="#/grammatik/${x.id}"><strong>${esc(x.titel)}</strong><span>${esc(x.sub)}</span></a></li>`).join('')}</ul></section>`).join('')}</div>`;
}
export function uebersicht(id) {
  const x = thema(id);
  view.innerHTML = `<div class="page schmal gramm"><header class="bar"><a href="#/grammatik" aria-label="Zur Grammatik">${icon('zurueck')}</a><span></span><div></div></header>
    <h1>${esc(x.titel)}</h1>${x.teile.map(tafel).join('')}</div>`;
}
