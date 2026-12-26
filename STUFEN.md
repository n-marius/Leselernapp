# Inhaltsvorgaben

Ziel je Text: etwa 60–80 % der Wörter verstehen, den Rest aus dem Zusammenhang erschließen.
Die Stufung ist eine eigene Setzung. Der ukrainische Standard „Українська мова як іноземна“ (2024) war im
Wortlaut nicht abrufbar und ist nicht abgeglichen.

## Stufen

| | A1.1 | A1.2 | A1.3 |
|---|---|---|---|
| Grundformen, neu auf der Stufe | 373 | +423 | +471 |
| Grundformen gesamt (abschließende Liste) | 373 | 796 | 1267 |
| Fälle | Nominativ, Akkusativ, Vokativ; andere nur in festen Wendungen | Genitiv, Instrumental mit з, Lokativ | alle Fälle in Sg. und Pl. |
| Verb | Präsens; Infinitiv nach хотіти, могти, любити, можна, треба | Präteritum, Imperativ | Futur, Aspektpaare, Bewegungsverben, Konditional mit б |
| Adjektiv, Zahl | Kongruenz in den A1.1-Fällen; Zahlen nur in Angaben | Zahlen mit Nomen, Uhrzeit, Datum | Komparativ, Superlativ |
| Satzbau | Hauptsätze mit і, а, але, або, тому що; Fragen | бо, коли, де, що | який, щоб, якщо |

## Wortlisten (abschließend)

`build/wortlisten/a1.1.txt`, `a1.2.txt`, `a1.3.txt`; jede Stufe umfasst die vorigen. Quellen und Lizenz: `build/wortlisten/QUELLEN.md`.

Auswahl:
- Grundmenge sind die 1225 Einzelwörter, die im Ukrainischen Wortschatzprofil PULS als A1 geführt sind oder im
  Lexikalischen Minimum A1 (Borodin/Turkevych) stehen.
- A1.1: Funktionswörter, Grundverben und die alltagsnahen A1-Themenfelder (Person, Familie, Wohnen, Stadt, Essen,
  Zeit, Zahlen, Eigenschaften, Natur). Die Zuordnung zu A1.1 ist eine eigene Auswahl, keine der Quellen
  untergliedert A1. Wenige feste Wendungen und Wörter gehen über die Quellen hinaus (`будь ласка`, `добраніч`).
- A1.2: die 400 nächsten, zuerst Wörter aus beiden Quellen, dann nach Häufigkeit (UberText). A1.3: der Rest.
- Zusätzlich fester Grundwortschatz am Ende der Datei, eigene Auswahl über die A1-Quellen hinaus: Wirtschaft in A1.2
  (17 neue, 6 aus A1.3 vorgezogen), Jura in A1.3 (25). Die Ausnahmen je Text bleiben unverändert.

Der Build bricht ab:
- Text: ein Grundwort steht nicht auf der Liste seiner Stufe und nicht in `themenwoerter:` (höchstens 5 je Text).
- Dialog: mehr als 25 Grundwörter außerhalb der Liste (Dialoge sind durch die Verzweigungen etwa achtmal so lang).
- Ausgenommen sind Eigennamen und Ziffern: Sie sind ohne Wortkenntnis verständlich oder nur im Zusammenhang
  zu lernen. Zahlwörter müssen auf der Liste stehen.
- Themenwörter erlauben es, über ein Thema überhaupt zu schreiben; die kleine Grenze verhindert Fachtexte.

A2 und höher haben noch keine Liste.

### A1.1 im Einzelnen
- **Vorgabe Marius (26.12.2026):** grundsätzlich nur Nominativ und Akkusativ, wenige spezielle Wörter. Maßstab: Text `01` („Привіт! Це я“)
  und das Restaurantgespräch `d-a1.1-01`. A1.1 braucht viele Texte; lieber denselben Grundwortschatz oft wiederholen als neue Wörter häufen.
- Andere Fälle und der Imperativ nur in festen Alltagswendungen (`вдома`, `у місті`, `в Україні`, `у мене є`, `чашка кави`, `будь ласка`).
  Neue Texte: höchstens 5 % der Wörter; der Build bricht darüber ab (Texte `01`, `03`: 6 %; `гривень` in Preisen zählt nicht).
  Formen direkt nach einer Zahl (`1000 років`) zählen ebenfalls nicht.
- Sätze bis etwa 8 Wörter. Keine Fachwörter, für die es keine deutliche Stütze gibt (internationales Wort, Zahl, Wiederholung).
- Längen und neue Grundformen in A1.1: Gespräch 100–350 Wörter, bis 15 neu; Artikel 120–400, bis 25; Geschichte 200–900, bis 25.
- Kopfzeile `stufe:` verschiebt einen Text in eine höhere Stufe. Die Kennung (`a1.1-NN`) bleibt, damit gespeicherte Wörter und
  „verstanden“-Markierungen erhalten bleiben. Nach A2 verschoben (26.12.2026, Wortschatz weit über A1): `02`, `04`–`12`, `15`, `17`, `18`, Dialog `d-a1.1-02`.
- Erzählt wird im Präsens, auch in Geschichten, Märchen und Büchern.
- Personalpronomen in allen vorkommenden Formen (мене, тебе, його, її, нас, вас, їх, мені, тобі, йому, їй) gelten als Vokabeln.
- Akkusativ belebt (Анна бачить кота) und Vokativ (Марку, мамо) sind frei: ohne sie klingen Gespräche falsch.
- Andere Formen oberhalb der Stufe (Genitiv, Instrumental, Dativ der Nomen, Imperativ) nur, wenn sie im
  Lexikon mit `!` als Vokabel zugelassen sind (`карткою:is!:mit Karte`). Höchstens 5 % der Wörter eines Texts. Formen direkt nach einer Zahl (`80 гривень`) zählen nicht. Lieber umformulieren.
- Schritt 1, 2, 3 in der Kopfzeile ordnet innerhalb der Stufe: 1 = Einstieg (Sätze bis etwa 7 Wörter, viele
  internationale Wörter), 2 = Sätze bis etwa 10 Wörter, 3 = längere Geschichten und Bücher.

**Vorgemerkt für A2 (Marius, 26.12.2026):** Diese Texte entsprechen A2 noch nicht. Vor der Freigabe von A2 werden sie so überarbeitet, dass sie tatsächlich A2 entsprechen (Wortliste, Grammatik, Prüfung nach PRUEFUNG.md). Bis dahin zeigt die App sie nicht an: `VERBORGEN` in `build/build.py` setzt im Verzeichnis `hidden`; Lesestand, gespeicherte und bekannte Wörter bleiben erhalten.

## Textarten und Längen

Eine A6-Seite hat in der App 1000 Zeichen, das sind rund 180 Wörter.

Die Tabelle gilt ab A1.2; die Werte für A1.1 stehen oben.

| `art:` | Wörter | A6-Seiten | neue Grundformen | Fragen |
|---|---|---|---|---|
| `gespraech` | 120–350 | 1–2 | bis 25 | 4–5 |
| `artikel` | 300–700 | 2–4 | bis 35 | 5–6 |
| `geschichte` (auch Märchen) | 500–1500 | 3–8 | bis 45 | 5–7 |
| `buch` | 3000–6000, 8–12 Kapitel zu 300–600 | 17–33 | bis 130, je Kapitel bis 15 | 8 |

- Innerhalb der Spannen richtet sich die Länge nach dem Stoff; die Texte sollen sich deutlich unterscheiden.
- Zielbestand A1.1 (Stand vor dem 26.12.2026, vorhandene Texte bleiben): 3–4 Gespräche, 5–6 Artikel, 6–8 Geschichten, 2 Bücher.
- Neue Wörter in Geschichten mindestens dreimal, in Büchern viermal verwenden, möglichst in wechselnden Sätzen.
  Eigennamen und Zahlen zählen nicht als neue Wörter.
- Ab etwa 600 Wörtern Zwischenüberschriften (`## …`). Im Buch ist jede Überschrift ein Kapitel.

## Gewichtung neuer Texte (Vorgabe Marius, 26.12.2026)

- Schwerpunkt auf `artikel`. Innerhalb der Artikel vor allem Naturwissenschaft, Wirtschaft und Jura (Schlagwörter `Naturwissenschaft`,
  `Wirtschaft`, `Jura`), nur mit Wörtern und Grammatik der Stufe.
- Artikel dürfen aus echten Artikeln abgewandelt oder überarbeitet sein. Sie sollen beim Lesen Wissen vermitteln.
- Präzisierung (Marius, 26.12.2026), gilt sobald die Stufe das trägt: Artikel aus Naturwissenschaft, Wirtschaft und Jura
  beruhen auf Vorlagen und behandeln vor allem aktuelle Erkenntnisse und Entwicklungen, im Stil von Spektrum der
  Wissenschaft oder LTO. Die abschließenden Wortlisten gelten weiter.
- Erfundene Gesprächstexte ohne echten Spannungsbogen nachrangig. Geschichten brauchen einen Spannungsbogen (Märchen eignen sich).
- Gilt für neue Texte; die vorhandenen bleiben. Der Lernmodus „Dialoge“ ist davon nicht berührt.

### Vorlagen und Fakten
Das Repository ist öffentlich. Unverschlüsselte Texte: als Vorlage nur gemeinfreie oder frei lizenzierte Quellen
(Lizenzbedingungen und Quellenangabe in `quelle:` beachten), sonst nur die Fakten in eigener Formulierung.
Lizenzgebundene Vorlagen ausschließlich über den verschlüsselten Weg nach GESCHUETZT.md; Quelle und Klartext nie ins
Repository. Jede Sachaussage an Quellen prüfen, Rechtsangaben gegen die geltende ukrainische Fassung.
(Setzung des Koordinators, nicht von Marius.)

## Qualität

- Geschichte: eine Figur will etwas, etwas steht im Weg, es gibt eine Wendung und einen Schluss. Keine Aneinanderreihung
  von Alltagssätzen und keine verkleideten Vokabellisten („Hier ist ein Tisch, ein Stuhl, ein Bett“).
- Buch: durchgehende Handlung, jedes Kapitel endet mit offener Frage oder neuer Lage. Wiederkehrende Figuren.
- Artikel: eine Leitfrage, konkrete Tatsachen, mindestens zwei Quellen (`quelle:`), Zahlen und aktuelle Angaben nachgeschlagen.
- Märchen: überlieferte Handlung vollständig erzählen, mit den typischen Wiederholungen. Eigene Fassung, nicht abschreiben.
- Natürliches Ukrainisch geht vor. Klingt ein Satz nur wegen der Stufe hölzern, den Inhalt ändern.
- `info:` ein deutscher Satz, der neugierig macht und das Ende nicht verrät.
- Fragen und Antworten auf Ukrainisch (Vorgabe Marius): Wortschatz und Grammatik wie im Text, nur Grundwörter, die
  in den Texten vorkommen; der Build prüft das und setzt die Betonungen.
- Fragen über den ganzen Text verteilt, zu Handlung, Gründen und Zusammenhängen. Alle Antworten ähnlich lang
  und aus der Welt des Texts; keine Scherzantworten, keine Fangfragen, keine nebensächlichen Einzelheiten.

## Wann Wörter eine Einheit bilden

Grundsatz (Vorgabe Marius): Jedes Wort ist einzeln antippbar.

Eine Einheit gibt es nur, wenn die Einzelübersetzungen nebeneinandergelegt den Sinn **nicht** ergeben.
- Einheit: `тому що` (deshalb + dass = weil), `будь ласка` (sei + Güte = bitte).
- Keine Einheit: `його звати` (ihn + heißen/nennen), `у мене є` (bei + mir + ist), `добрий день`, `як справи`, `двісті гривень`,
  `Майдан Незалежності`, `лягати спати`, `все добре`. Auch einzelne Wörter sind nie eine Einheit.
- Eine Form oberhalb der Stufe ist kein Grund für eine Einheit; dafür gibt es `!` im Lexikon.
- Die Einzelübersetzung muss an der Stelle passen (`в тебе` = bei dir). Abweichungen mit `<:bei>` am Wort angeben.
- Zugelassene Einheiten stehen in `build/einheiten.txt`; für alles andere bricht der Build ab.

## Neue Texte anlegen

`build/texts/NN.txt`:
```
# Де Борщик?
de: Wo ist Borschtschyk?
art: buch
stufe: a1.2 (nur wenn nicht A1.1)
themenwoerter: höchstens 5, nur wenn nötig
schritt: 3
tags: Alltag, Krimi
info: Ein Satz auf Deutsch.
quelle: nur bei Artikeln, mehrere mit Semikolon
## Kapitelüberschrift
Absatz je Zeile. Mehrdeutige Form<as> mit Merkmal, Übersetzung an der Stelle<:hier>, Einheit: тому^1 що<:dass>^1.
```
Neue Wörter in `build/lexicon.txt`, Fragen in `build/questions.json` (richtige Antwort zuerst). Der Build bricht bei
unbekannten Formen, Formen oberhalb der Stufe und nicht zugelassenen Einheiten ab und meldet Umfang, neue und zu
selten wiederholte Wörter als `HINWEIS`. Hinweise abarbeiten. Danach gilt `PRUEFUNG.md`.

## Themenschwerpunkt Wirtschaft und Jura (Vorgabe Marius, etwas vorgezogen)

Lesart der Vorgabe vom 26.12.2026: A1.1 bleibt unverändert, Wirtschaft beginnt in einfacher Form ab A1.2, Jura ab A1.3.

Naturwissenschaft (Wetter, Körper, Tiere und Pflanzen, Wasser, Weltall) kommt als dritter Schwerpunkt hinzu und ist teils schon in A1.1 möglich.

Vorschlag nach sprachlicher Tragfähigkeit; Schlagwörter `Wirtschaft` und `Jura`.

| Stufe | Wirtschaft | Jura | dafür tragende Sprache |
|---|---|---|---|
| A1.2 | Einkaufen und Preise, Bank und Karte, Arbeitstag, Stellenanzeige, Wohnungssuche | noch keine | Genitiv (Mengen, Verneinung), Dativ (кому), Vergangenheit, Zahlen |
| A1.3 | kleiner Betrieb (Café-Gründung), Angebot und Bestellung, Gehalt, Steuern in Grundzügen | Regeln im Alltag, Ausweis, Kauf, Miete, Reklamation, ein Streit unter Nachbarn | Instrumental (Vertragspartner, Zahlungsmittel), Aspekt, Futur, Imperativ, „якщо“-Sätze |
| A2 und höher | Nachrichten zur Wirtschaft, Unternehmen, Wiederaufbau, Handel mit der EU | Verfassung, Gerichte, Vertrags- und Deliktsfälle, EU-Beitritt | längere Nebensätze, Passiv und unpersönliche Formen (-но, -то), Nominalstil |

Rechtsangaben in Sachtexten gegen die geltende ukrainische Fassung prüfen (zakon.rada.gov.ua), Quelle angeben.
