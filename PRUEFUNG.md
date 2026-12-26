# Prüfung vor jeder Veröffentlichung

Gilt für jeden neuen oder geänderten Text und Dialog (Vorgabe Marius); für Dialoge zusätzlich „Prüfung“ in `DIALOGE.md`. Alle Sätze prüfen, keine Stichproben.

## Ablauf
1. `python3 build/build.py --entwurf`, dann `python3 tools/wortdaten.py`.
2. Jeden Text vollständig mit `python3 build/build.py --entwurf --lesen 01 …` lesen (betonter Text, je Wort
   Übersetzung und Formangabe), nicht nur die Quelldatei. Bücher kapitelweise:
   - Ukrainisch richtig und natürlich; keine verschluckten oder in die Idiomdefinition gerutschten Sätze.
   - Übersetzung passt an dieser Stelle (Präpositionen!), Fall und Person stimmen.
     Nach `у, в, до, з` stehen Pronomen im Genitiv (`ме́не, те́бе`).
   - Wortgruppen nur nach der Regel in `STUFEN.md`; Stufe eingehalten, Hinweise des Builds abgearbeitet.
   - Handlung schlüssig, Namen, Orte und Tatsachen über alle Kapitel hinweg gleich; Artikel gegen die Quellen geprüft.
   - Verdeckte Fehler: maskuline Akkusative, die wie der Nominativ aussehen (`хочу чай<as>`), `вас` als „Sie/Ihnen“ statt „euch“,
     `з` als „mit/aus/seit“, gleichlautende Wörter (`друга` = Freund oder zweite). Der Build erkennt sie nicht.
   - Betonung jeder mehrsilbigen Form. Namen und Ortsnamen besonders.
   - Fragen: genau eine richtige Antwort, aus dem Text belegbar.
   - Schreibübungen (`Ü` in der Ausgabe): Regeln in `SCHREIBEN.md`. Jede Lücke auf andere sinnvolle Wörter prüfen
     (Synonyme, у/в, й/і, Aspekt, Kosename) und diese hinterlegen oder den Satz ändern. Dann
     `node tools/pruefung-test.mjs --liste`: listet Wörter anderer Grundform, die nicht rot würden.
3. Zweig pushen, `tools/wiktionary-abgleich.js` ausführen (Anleitung im Skript). Abweichungen in
   `BETONT` bzw. `tools/wortdaten.py` beheben. Automatik (Wörterbücher, Betonungsbibliothek) ist
   nicht verlässlich; im Zweifel zweite Quelle, sonst offen benennen.
4. `python3 build/build.py --freigeben 01 …`, erst dann in den veröffentlichten Zweig übernehmen.

## Offen (Stand 23.12.2026)
- Keine muttersprachliche Gegenlesung.
- Nicht in Wiktionary belegt: Арсенальна, Борщик, Майдан, Незалежність, Ринок, гав-гав,
  ескалатор, жабка (auch Plural жа́бки), смачно, спочатку, справа, список, йдемо́.
- Gespräche d-a1.1-01, -02 und -03 (Stand 26.12.2026): neue Betonungen nur offline gegen das Paket `ukrainian-word-stress`
  geprüft, aus dem sie stammen. Keine unabhängige Kontrolle; Wiktionary-Abgleich offen.
- Grammatiksammlung (`js/grammatik.js`, 26.12.2026): Formen und Betonungen nur offline gegen pymorphy3 und das
  Wörterbuch von `ukrainian-word-stress` geprüft und von Hand durchgesehen; Wiktionary-Abgleich offen.
- 26.12.2026, Wortlisten: geänderte Texte 13, 14, 16 neu gelesen, verschobene Texte inhaltlich unverändert.
- 26.12.2026, Texte 20–22: Sätze, Glossen und Fragen gelesen; Betonungen offline geprüft, Wiktionary-Abgleich offen. In 20 bleibt der Hinweis zu selten wiederholten Wörtern bewusst stehen (Grundwortschatz).
- 26.12.2026, Texte 13–19: alle Sätze, Glossen und Formangaben gelesen; neue Betonungen offline gegen
  das Wörterbuch von `ukrainian-word-stress` geprüft. Wiktionary-Abgleich offen.
