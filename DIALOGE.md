# Dialoge: Bauplan

Lernmodus mit simulierten Gesprächen, ohne KI. Das Gegenüber spricht, darunter stehen vier Antworten: drei passen,
eine ergibt an dieser Stelle keinen Sinn. Die falsche wird rot, dann wird neu gewählt. Jede passende Antwort
bestimmt, wie das Gespräch weitergeht. Vorgabe von Marius (25.12.2026); alles, was darüber hinausgeht, ist Entwurf.

Zuständig: Teil A und B der Inhalts-Thread, Teil C der App-Thread. Teil B ist die Schnittstelle zwischen beiden.

## A. Inhalte

### Stufe und Wortschatz
- Es gelten Grammatik, Satzlängen und Wortgruppenregel der Stufe aus `STUFEN.md`, auch für die falschen Antworten.
- Grundstock sind die Wörter aus den Texten der Stufe. Je Dialog höchstens 12 neue Grundformen, die zur Situation gehören
  (Restaurant: Speisekarte, Rechnung). Jede davon kommt im Dialog mindestens dreimal vor.
- Diese Situationswörter zählen nicht auf die 700 Grundformen der A1.1-Texte. Für alle A1.1-Dialoge zusammen: höchstens 100.
- Formen oberhalb der Stufe nur mit `!` im Lexikon, höchstens 5 % der Wörter.

### Umfang (A1.1)
| | Vorgabe |
|---|---|
| Antworten je Durchgang | 14–20 auf jedem Weg |
| Gesprächsknoten | 30–50 |
| Ausgänge | 3–5 |
| Wörter je Durchgang (gehörte Sätze und eigene Antworten) | 250–450 |
| Äußerung des Gegenübers | 1–3 Sätze; Aufzählungen wie eine Rechnung dürfen länger sein |
| Antwort | 2–9 Wörter |

### Verzweigung
- Aufbau in 5–7 Abschnitten (Ankunft, Bestellung, Zwischenfall …). Innerhalb eines Abschnitts laufen Wege auseinander,
  am Ende dürfen sie wieder zusammenlaufen.
- Mindestens drei echte Gabelungen, bei denen wenigstens zwei Wege je mindestens drei eigene Knoten haben. Mindestens eine davon führt
  bis zu verschiedenen Ausgängen, ohne sich wieder zu treffen.
- Auf **jede** passende Antwort folgt eine Erwiderung, die nur zu ihr passt. Danach erst darf das Gespräch zusammenlaufen.
  Nicht zulässig ist eine Erwiderung, die auf alle drei Antworten gleich lauten könnte („Добре.“).
- Das Gegenüber erinnert sich: Wahlen mit Folgen werden als Merker gespeichert und später aufgegriffen (es kommt das
  bestellte Gericht, nicht irgendeines). Mindestens zwei Merker, jeder mindestens zweimal aufgegriffen.
  Ändert sich etwas (anderes Getränk angenommen), wird der Merker umgesetzt; abgerechnet wird nur, was serviert wurde.
- Keine Schleifen, keine Sackgassen. Jeder Ausgang ist ein vollständiger Schluss mit Verabschiedung.
- Mindestens ein Zwischenfall, der eine Reaktion verlangt (Gericht ist aus, falsche Bestellung, Missverständnis).

### Die drei passenden Antworten
- Unterscheiden sich im Inhalt, nicht nur in der Formulierung. Auch Rückfragen und Ablehnungen sind Antworten.
- Was der Lernende sagt, ist so formuliert, dass es kein Geschlecht verrät, sonst Rolle in `lage:` festlegen.
- Fragt das Gegenüber zwischen zwei Möglichkeiten, klärt jede Antwort oder die Erwiderung, welche es wird. Eine Rückfrage
  darf nicht nach etwas fragen, das gerade gesagt wurde.
- Alle drei passen in jedem Zustand, in dem der Knoten erreichbar ist (Merker beachten).

### Die falsche Antwort
- Sprachlich fehlerfrei, aus derselben Situation, ähnlich lang, gleicher Ton. Sie scheitert nur am Sinn: Wer die Frage
  verstanden hat, schließt sie sicher aus; wer nur Wörter wiedererkennt, fällt darauf herein.
- Vier Bauarten, im Dialog abwechseln (keine über 40 %):
  1. `frage`: beantwortet eine andere Frage **zum selben Gegenstand** (Tee, schwarz oder grün? „Ja, mit Zucker.“).
  2. `kontext`: widerspricht dem, was gerade oder vorher gesagt wurde.
  3. `rolle`: sagt, was nur das Gegenüber sagen könnte.
  4. `bezug`: greift ein Wort der Frage auf, spricht aber über etwas anderes.
- Gegenprobe: Lässt sich eine Lage denken, in der ein vernünftiger Mensch hier so antwortet, ist die Antwort unbrauchbar.
  Bloß unhöfliche, ungewöhnliche oder ausweichende Antworten sind nicht falsch.
- **Themenprobe:** Die Antwort muss zum Gegenstand der Frage gehören und an einer anderen Stelle desselben Gesprächs passen können.
  Unbrauchbar, weil sofort erkennbar: Alter, Geschwister, Wohnung, Telefon oder eine Uhrzeit auf die Frage nach dem Essen.
- Erst beide Proben zusammen genügen: nah genug, um zu locken (Themenprobe), und sicher ausgeschlossen (Gegenprobe).
- Keine Scherzantworten, keine Fangfragen über Endungen oder ähnliche Wörter.
- Jede falsche Antwort trägt Bauart und einen deutschen Satz Begründung. Beides dient nur der Prüfung und kommt nicht in die App.
- Die falsche Antwort darf nicht an der Länge erkennbar sein: Sie ist in höchstens einem Drittel der Knoten die kürzeste und in höchstens einem Drittel die längste.

### Beispieldialog: Im Restaurant (`a1.1-01`, Schritt 2)
Rolle: Gast, allein, mittags. Gegenüber: Kellnerin. Situationswörter etwa: ресторан, меню, столик, замовляти, рахунок, сік, салат, вільний, десерт.
Inhaltliches Gerüst, im Einzelnen frei:
1. Ankunft: Platz am Fenster, draußen oder eine ruhige Ecke. Merker `platz`.
2. Getränk und erste Fragen zur Karte. Merker `trinken`.
3. Gericht: Borschtsch, Fisch oder eine Empfehlung der Kellnerin. Merker `essen`. Gabelung.
4. Zwischenfall, je nach Weg verschieden: Das Gericht ist aus, oder es kommt das falsche. Annehmen, tauschen oder nachfragen. Gabelung.
5. Kurzes Gespräch beim Essen: woher, was man in der Stadt anschaut, wie es schmeckt.
6. Nachtisch, Kaffee oder gleich zahlen. Gabelung bis zu verschiedenen Ausgängen.
7. Rechnung (passt zum Bestellten) und Abschied.

Nicht das Kartenproblem aus Text 03 wiederholen.

### Prüfung
`PRUEFUNG.md` gilt vollständig, zusätzlich:
- Jeden Knoten mit allen vier Antworten lesen, dazu mindestens so viele ganze Durchgänge (`--wege`), dass jede Antwort
  und jeder Ausgang einmal vorkommt. Dabei prüfen, ob jede Erwiderung an die gewählte Antwort anschließt.
- Für jede falsche Antwort die Gegenprobe, für jede passende die Frage, ob sie in jedem Zustand passt.
- Merker: stimmen Gericht, Getränk, Platz und Preis bis zum Schluss?

## B. Format

### Quelle `build/dialoge/NN.txt`
```
# У ресторані
de: Im Restaurant
schritt: 2
tags: Alltag, Essen
info: Ein deutscher Satz, der neugierig macht.
lage: Es ist Mittag. Du kommst allein in ein kleines Restaurant und hast Hunger.
partner: Оксана | Kellnerin

== ankunft
< Добрий день! Де ви хочете сидіти?
+ Біля вікна, будь^1 ласка^1. -> trinken [platz=fenster]
  < Добре. Там тепло і багато світла.
+ А надворі можна? -> trinken [platz=draussen]
  < Звичайно! Сьогодні дуже тепло.
+ Де тут тихо? -> ecke
- Я часто сиджу вдома. !bezug Greift „sitzen“ auf, sagt aber nichts zum Platz.

== essen_kommt
< {essen=borschtsch} Ось ваш борщ.
< {essen=fisch,fleisch} Ось ваша тарілка.
…

== ende_satt
< До побачення!
ende: Satt und zufrieden
```
(Das Beispiel zeigt nur die Schreibweise und ist sprachlich nicht geprüft.)
- Der erste Knoten ist der Anfang. Knotennamen: Kleinbuchstaben, Ziffern, `_`; nach Veröffentlichung nicht mehr umbenennen.
- `<` Äußerung des Gegenübers, je Zeile eine Sprechblase. Eingerückt unter `+`: Erwiderung auf diese Antwort.
- `+` passende Antwort `-> Zielknoten`, wahlweise `[merker=wert, merker2=wert]`. `-` falsche Antwort, dahinter `!bauart Begründung`.
- `{merker=wert,wert2}` vor einer Äußerung: erscheint nur bei diesem Wert. Mehrere Bedingungen mit `;` (und). Bedingungen gelten nur für
  Äußerungen, nicht für Antworten. Der Merker einer Antwort gilt schon für ihre Erwiderung.
- `ende:` macht den Knoten zum Ausgang (keine Antworten); der Text ist die deutsche Bezeichnung.
- Wortmerkmale, Übersetzungen an der Stelle und Einheiten wie in den Texten. Lexikon und `einheiten.txt` sind gemeinsam.

### Ausgabe `data/dialoge/<id>.json`
```json
{"id":"d-a1.1-01","level":"a1.1","step":2,"title":"У ресторані","titleDe":"Im Restaurant","desc":"…","tags":["Alltag"],
 "scene":"Es ist Mittag. …","partner":{"name":"Оксана","role":"Kellnerin"},"start":"ankunft",
 "nodes":{
  "ankunft":{
   "lines":[{"id":"ankunft.0","tokens":[…]}],
   "options":[
    {"id":"ankunft.a","tokens":[…],"ok":true,"to":"trinken","set":{"platz":"fenster"},"reply":[{"id":"ankunft.a.0","tokens":[…]}]},
    {"id":"ankunft.d","tokens":[…],"ok":false}]},
  "essen_kommt":{"lines":[{"id":"essen_kommt.0","if":{"essen":["borschtsch"]},"tokens":[…]}],"options":[…]},
  "ende_satt":{"lines":[…],"end":"Satt und zufrieden"}},
 "idioms":{},"lemmas":{}}
```
`tokens`, `idioms`, `lemmas` wie in `FORMAT.md`; Idiom-IDs sind im ganzen Dialog eindeutig. `set`, `if` und `reply` fehlen, wenn leer.
Antworten stehen in der Reihenfolge der Quelle (Buchstaben a–d); die App mischt.

Verzeichnis: `data/texts.json` erhält neben `texts` das Feld `dialogs` mit
`{"id","level","step","title","titleDe","desc","tags","role","v","turns":[min,max],"ends":[{"id":"ende_satt","name":"Satt und zufrieden"}],"keys":[…]}`.
`turns` ist die kleinste und größte Zahl der Antworten eines Durchgangs, `v` der Prüfwert der Datei. `texts` bleibt unverändert.

### Build (`build/build.py`)
Lexikon, Stufenprüfung, Betonung, `--entwurf`, `--lesen` und `--freigeben` gelten auch für Dialoge (Kennung `d-01`, Eintrag `d-a1.1-01` in `freigabe.json`).
Neu: `--wege d-01` gibt möglichst wenige vollständige Durchgänge aus, die zusammen jede passende Antwort und jeden Ausgang enthalten.
Begründungen der falschen Antworten erscheinen in `--lesen`. `tools/wortdaten.py` und `tools/wiktionary-abgleich.js` müssen die Dialoge einbeziehen.

Der Build durchläuft alle erreichbaren Zustände (Knoten und Merker).
- **Fehler:** nicht genau drei passende und eine falsche Antwort; unbekannter oder nie erreichter Knoten; Schleife; Knoten ohne Ausgang;
  kein Satz des Gegenübers übrig, weil keine Bedingung zutrifft (gilt auch für Erwiderungen); Bedingung auf einen nie gesetzten Merker oder Wert;
  passende Antwort ohne Erwiderung, sofern das Ziel nicht ausschließlich über sie erreichbar ist; gleiche Erwiderung bei zwei Antworten
  eines Knotens; falsche Antwort ohne Bauart und Begründung; mehr als 100 Situationswörter in der Stufe; alles, was schon bei Texten ein Fehler ist.
- **Hinweis:** Abweichung von den Umfängen und Anteilen in Teil A.

Die Prüfung „kommt in keinem Text vor“ für Testfragen und die Grenze von 700 berücksichtigen Dialoge nicht.

## C. App

### Aufbau
- Dritter Reiter „Dialoge“ zwischen „Bibliothek“ und „Wörter“ (`#/dialoge`). Oben Überschrift und dieselbe Stufenauswahl wie in der
  Bibliothek (gemeinsames `S.level`; Stufen ohne Dialog gesperrt; hat die gewählte Stufe keinen Dialog, die erste mit Dialogen zeigen, ohne `S.level` zu ändern).
- Darunter eine schlichte Liste ohne Einbände: ukrainischer Titel, deutscher Titel, `desc`, Stand („14–18 Antworten“, „angefangen“ oder „2 von 4 Ausgängen“).
- Gespräch unter `#/dialog/<id>`, ohne Reiterleiste. Kopf wie im Reader: Zurück, Titel, rechts „Schritt zurück“ und „Aa“.
  „Schritt zurück“ nimmt die letzte Antwort zurück, damit sich andere Wege ausprobieren lassen; am Anfang gesperrt.

### Ablauf
1. Oben steht `scene` auf Deutsch, klein und gedämpft, dazu Name und Rolle des Gegenübers.
2. Äußerungen des Gegenübers links, eigene Antworten rechts als Sprechblasen; Schrift, Größe und Farben aus „Aa“.
3. Die vier Antworten stehen am Ende des Verlaufs, einmal je Knoten gemischt. Nach einer falschen Wahl wird nicht neu gemischt.
4. **Wählen und Nachschlagen sind getrennt:** In jeder Antwort sind die Wörter antippbar wie im Reader. Gewählt wird mit der runden Schaltfläche mit Pfeil
   rechts in der Antwort (Tippfläche mindestens 48 px breit und so hoch wie die Antwort). Ein Tipp neben ein Wort wählt nichts aus.
5. Falsch: roter Rand und leicht roter Grund wie im Verständnistest (`.no`), Schaltfläche gesperrt, die übrigen bleiben wählbar. Keine Begründung, keine Auflösung.
6. Richtig: Die Antwort wandert als eigene Sprechblase in den Verlauf, die anderen verschwinden. Dann Erwiderung, dann die Äußerungen des Zielknotens.
   Ohne künstliche Wartezeit, nur kurz eingeblendet (`prefers-reduced-motion` beachten). So rollen, dass die eigene Antwort oben sichtbar bleibt.
7. Am Ausgang: „Кінець“, Bezeichnung des Ausgangs, „2 von 4 Ausgängen erreicht“ mit den erreichten Bezeichnungen, Schaltflächen „Noch einmal“ und „Zu den Dialogen“.
8. Vorlesen: kleines Tonsymbol an den Äußerungen des Gegenübers, sofern `kannSprechen`. Nie von selbst.

### Wörter
- Blase, Speichern, Grau/Gelb/Grün und Vorrang exakt wie im Reader, im ganzen Verlauf und in den Antworten. Dieselbe zentrale Wortliste.
- Dafür Wortblase und Markierungen aus `reader.js` in ein gemeinsames Modul `js/wort.js` lösen, das einen Kontext erhält
  (Wörter, Elemente, `idioms`, `lemmas`, Kennung der Stelle). Verhalten des Readers bleibt unverändert. Neue Module in `FILES` in `sw.js` eintragen.
- Kennung einer Stelle: `m:<Dialog>:<Zeilen-ID>.<Wortnummer in der Zeile>`. Passt die gespeicherte Grundform dort nicht mehr, nichts anzeigen.
  Die Suche nach dem nächstgelegenen Wort gilt nur für Texte.
- Grün stammt weiterhin nur aus verstandenen Texten. Dialoge erhöhen den Zähler der bekannten Wörter nicht.
- Blase schließen, sobald der Verlauf gerollt wird.

### Speicherstand
- `g:<Dialog>` = `{"v":Prüfwert,"w":[0,2,1,…]}`: gewählte Antworten als Nummern in der Reihenfolge der Datei. Der Verlauf und alle Merker ergeben sich
  allein durch Nachspielen; sonst nichts speichern. Weicht `v` ab, beginnt das Gespräch von vorn. „Noch einmal“ setzt `w` auf `[]`.
- `e:<Dialog>:<Ausgang>` = `1`, sobald der Ausgang erreicht ist; bleibt bei „Noch einmal“ und „Schritt zurück“ erhalten. Nur Ausgänge aus dem Verzeichnis zählen.
- Beides läuft über `put()` und damit über den Gist-Abgleich. Falsche Versuche werden nicht gespeichert.
- Kommt während eines offenen Gesprächs ein Abgleich, nicht neu zeichnen (wie bei `#/test`); auch kein Neuladen bei neuer App-Fassung.
- `vorladen()` holt auch die Dialogdateien, Adresse mit `?v=` wie bei Texten.

### Abnahme
- Schmalstes iPhone (375 px), iPad Mini hoch und quer, größte Schrift 36, alle fünf Hintergründe: kein Überlauf, Antworten vollständig lesbar.
- Falsch wählen, dann richtig; Schritt zurück über eine Gabelung mit Merker; Neuladen mitten im Gespräch; alle Ausgänge.
- Wort in Verlauf und Antwort antippen, speichern, in der Wortliste und in einem Lesetext wiederfinden. Reader danach unverändert.
- Ohne Netz. Danach `tools/version.py`.
