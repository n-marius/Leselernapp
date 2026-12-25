# Schreiben: Entwurf der Schreibfunktion

Ziel (Marius, 25.12.2026): Ausdrucksvermögen stärken. Selbst schreiben statt auswählen, rein deterministisch ohne KI,
Antworten eindeutig, harte Fehler rot, weiche orange. Verfügbar, sobald ein Text als verstanden markiert ist.
Testweise nur für Text 01.

## Lernidee

| Grundsatz | Umsetzung |
|---|---|
| Aus dem Gedächtnis abrufen statt wiedererkennen | Es wird immer getippt, nie ausgewählt; der Text ist nicht sichtbar. |
| In der Sprache bleiben | Aufgabe und Antwort auf Ukrainisch. Der Inhalt ist aus dem Text bekannt, deshalb braucht es keine deutsche Vorlage. Deutsch erscheint nur auf Wunsch als Hilfe. |
| Selbst umformen | „Я живу“ wird „Анна живе“: Die Form steht nirgends, sie muss gebildet werden. |
| Erst selbst verbessern, dann Lösung | Nach dem ersten Fehler nur ein Hinweis auf die Art des Fehlers, dann ein zweiter Versuch. |
| Gerüst abbauen | Ab der zweiten Wiederholung fehlt fast der ganze Satz statt eines Worts. |
| Verteilt wiederholen | Wachsende Abstände: 1, 3, 7, 21, 60 Tage. |

## Drei Übungsarten

1. **Antworten** (`frage`): Frage zum Text, Antwortsatz mit einer Lücke. `Де живе Анна?` → `Вона живе в ____.`
2. **Andere Person** (`person`): Aussage einer Figur, darunter der Bericht darüber (oder umgekehrt).
   `Анна: «Я живу в Києві.»` → `Анна ____ в Києві.`
3. **Nacherzählen** (`nacherzaehlen`): der ganze Text in wenigen Sätzen, etwa jedes siebte Wort fehlt.

## Eindeutigkeit

- Bezugspunkt ist immer der Text, nicht die Welt. Die Umgebung der Lücke muss alle anderen sinnvollen Wörter ausschließen
  (Aufzählung, Folgesatz, Vorlage). Geht das nicht: Satz ändern, nicht auf Glück hoffen.
- Echte Varianten (у/в, йде/іде, звати/звуть, бачити/побачити) sind hinterlegt und gelten als richtig.
- Die Lösung einer Lücke darf nicht an anderer Stelle derselben Übung stehen (auch nicht in anderer Form), außer in der Vorlage.
- Keine Lücke für Bindewörter, bei denen mehrere passen (але/а/та), außer mit hinterlegten Varianten.
- Zwei vertauschbare Lücken in einem Satz (спить/їсть) sind unzulässig.

## Bewertung (js/pruefung.js)

Groß- und Kleinschreibung, Betonungszeichen, Art des Apostrophs und Satzzeichen zählen nicht. Reihenfolge der Prüfung:

| Nr. | Fall | Ergebnis | Beispiel |
|---|---|---|---|
| 1 | Lösung oder hinterlegte Variante | grün | |
| 2 | mehrere Wörter, lateinische Buchstaben | keine Wertung, Hinweis | |
| 3 | hinterlegt als orange oder rot | wie hinterlegt | їдуть statt йдуть: rot |
| 4 | andere Form derselben Grundform (Beugungstabelle) | orange | Київ statt Києві, живу statt живе |
| 5 | nur Verwechslungen і/и, з/с, ш/щ, ь | orange, immer | Боршик, зметана, любит |
| 6 | nur Verwechslungen г/х/ґ, і/ї/й, а/я, у/ю, е/є, е/и, ж/ш, Apostroph, Doppelkonsonant, ы/э/ё | orange, wenn kein anderes Wort des Wortschatzes entsteht | дла, харне, суббота |
| 7 | bekannter Stamm mit unpassender Endung, auch ohne Lautwandel; dazu höchstens ein Schreibfehler | orange | кіта, Київі, любю, могє |
| 8 | anderes Wort des Wortschatzes | rot, mit Angabe des Worts | до statt для |
| 9 | ab 6 Buchstaben: einer fehlt, zu viel oder zwei vertauscht | orange | прогаміст |
| 10 | alles Übrige | rot | |

Bei 5 und 6 höchstens zwei Verwechslungen, in längeren Wörtern eine je drei Buchstaben. Regel 7 kommt ohne Liste der
Lautwandel aus: Die Beugungstabelle enthält alle Stämme eines Worts (кіт-/кот-, люб-/любл-), jeder davon darf mit
jeder Endung der Wortart stehen. Grenze: Wörter außerhalb des Wortschatzes erkennt Regel 6 nicht als „anderes Wort“.
Selbst ergänzt (nicht von Marius vorgegeben): die Paare in 6 außer г/х und а/я, sowie Regel 9.

## Oberfläche

**Einstieg.** Schlussseite des Texts, unter „Verständnistest“: Knopf `Schreiben` mit Zusatz `10 Übungen`, `7 fällig` oder
`wieder am 28. Dezember`. Nur bei Texten mit `exercises`. Ist der Text nicht als verstanden markiert: ausgegraut, Zusatz
`nach dem Verstehen`. In der Bibliothek ersetzt `7× schreiben` die Angabe „verstanden“, wenn Wiederholungen fällig sind.

**Seite** `#/write/<id>`, Aufbau wie der Test (Kopfzeile mit Zurück, `.page.schmal`, ohne Tableiste). Eine Übung je Bild:
- oben schmaler Fortschrittsbalken (`.fort`), darunter klein die Übungsart auf Deutsch;
- `vor` in der Buchschrift, gedämpft; darunter der Satz groß (Leseschrift, mind. 24 px), Lücken als Eingabefelder in der Zeile;
- unten ein Knopf `Prüfen`, daneben unauffällig `Hilfe`.
- Betonungszeichen im festen Text nur bei eingeschalteter Einstellung, in der Lösung immer.
- Feste Wörter sind nicht antippbar (sonst verrät die Blase Formen).

**Eingabefeld.** Nur Unterstreichung, kein Kasten. Breite einheitlich (etwa 5 em) und mitwachsend, damit sie die Länge nicht verrät.
`lang="uk" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next|done"`,
`user-select:text`, mindestens 16 px (sonst zoomt iOS). Eingabetaste springt zur nächsten leeren Lücke, in der letzten prüft sie.
Das erste Feld erhält den Fokus im selben Tipp wie „Weiter“, sonst öffnet iOS die Tastatur nicht. Das Feld muss über der
Tastatur sichtbar bleiben (`visualViewport`).

**Ablauf je Übung**
1. `Prüfen` bewertet alle Lücken. Leere Lücke oder `urteil: null`: `text` zeigen, nicht werten.
2. Alles grün: Lösungssatz mit Betonungen, Lautsprecher (`speak`), Knopf `Weiter`.
3. Sonst: Feld rot oder orange (Linie, leicht getönter Grund), darunter `text`. Grüne Felder werden gesperrt. Knöpfe
   `Noch einmal` (Feld wieder frei, Eingabe bleibt stehen) und `Lösung`.
4. Zweiter Versuch falsch oder `Lösung`: richtige Form unter der eigenen Eingabe, Buchstaben aus `stellen` fett, dazu `m`
   (z. B. „Lok.“). Dann `Weiter`.
- `Hilfe` je aktiver Lücke: erster Tipp zeigt `de`, zweiter den Anfangsbuchstaben.
- Farbe nie allein: zusätzlich steht immer der Hinweistext. Rot und Grün wie im Test, Orange `#d9822b` (dunkle Themen heller).

**Wertung der Übung** ist die schlechteste Lücke im ersten Versuch; `Hilfe` zählt wie orange.

| Ergebnis | in dieser Runde | Lernstand `st` | nächster Termin |
|---|---|---|---|
| grün | erledigt | +1 (höchstens 5) | nach neuem `st`: 1, 3, 7, 21, 60 Tage |
| orange | erledigt | unverändert | morgen |
| rot | kommt am Ende der Runde noch einmal (zählt dann nicht mehr) | −1 (mindestens 0) | morgen |

**Runde:** fällige Übungen zuerst, dann neue in der Reihenfolge der Datei; höchstens 10. Die Nacherzählung zählt als eine Übung und steht am Ende.
Ab `st` ≥ 2 sind auch die Lücken mit `g: 2` offen. Abschluss: `6 richtig · 3 fast · 1 falsch`, darunter die eigenen Fehler
mit Lösung, Knöpfe `Nächste Runde` (falls etwas neu oder fällig ist) und `Zur Bibliothek`.

**Speichern:** `put('s:<Text>:<Übung>', { st, f: 'JJJJ-MM-TT' })`, sofort nach jeder Übung. Läuft damit ohne Weiteres durch den Gist-Abgleich.
Datum in Ortszeit. Keine Punkte, Serien oder Abzeichen.

## Code

```js
import { pruefer } from './pruefung.js';
const pruefe = pruefer(DICT);        // einmal beim ersten Öffnen, nicht beim App-Start
pruefe('Київі', token);              // {urteil:'weich', art:'endung', text:'…', stellen:[2]}
```
Neues Modul `js/schreiben.js`; `schreiben` und `pruefung` in die Dateiliste von `sw.js` aufnehmen, dann `tools/version.py`.

## Übungen anlegen

`build/uebungen/NN.txt`, Beispiel `01.txt`. Wortschatz und Grammatik prüft der Build wie bei den Texten.
```
## frage
? Де живе Анна?
Вона {живе} {в|=у} [Києві].
```
`[Lücke]` immer, `{Lücke}` erst ab Lernstand 2. Zusätze: `|=auch richtig`, `|~orange:Hinweis`, `|-rot:Hinweis`.
Formangaben wie im Text (`[рибу<as>]`). `>` statt `?` leitet die Vorlage bei `person` ein. Umfang: 8–10 Fragen, 6–8 Umformungen,
eine Nacherzählung mit 8–12 Lücken. Danach `PRUEFUNG.md`.
