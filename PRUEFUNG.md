# Prüfung vor jeder Veröffentlichung

Gilt für jeden neuen oder geänderten Text (Vorgabe Marius). Alle Sätze prüfen, keine Stichproben.

## Ablauf
1. `python3 build/build.py --entwurf`, dann `python3 tools/wortdaten.py`.
2. Jeden Text vollständig anhand von `data/texts.json` lesen (mit Betonung, Übersetzung, Formangabe
   je Wort), nicht nur die Quelldatei:
   - Ukrainisch richtig und natürlich; keine verschluckten oder in die Idiomdefinition gerutschten Sätze.
   - Übersetzung passt an dieser Stelle (Präpositionen!), Fall und Person stimmen.
     Nach `у, в, до, з` stehen Pronomen im Genitiv (`ме́не, те́бе`).
   - Idiome vollständig markiert; Stufe eingehalten (`STUFEN.md`).
   - Betonung jeder mehrsilbigen Form. Namen und Ortsnamen besonders.
   - Fragen: genau eine richtige Antwort, aus dem Text belegbar.
3. Zweig pushen, `tools/wiktionary-abgleich.js` ausführen (Anleitung im Skript). Abweichungen in
   `BETONT` bzw. `tools/wortdaten.py` beheben. Automatik (Wörterbücher, Betonungsbibliothek) ist
   nicht verlässlich; im Zweifel zweite Quelle, sonst offen benennen.
4. `python3 build/build.py --freigeben 01 …`, erst dann in den veröffentlichten Zweig übernehmen.

## Offen (Stand 23.12.2026)
- Keine muttersprachliche Gegenlesung.
- Nicht in Wiktionary belegt: Арсенальна, Борщик, Майдан, Незалежність, Ринок, гав-гав,
  ескалатор, жабка (auch Plural жа́бки), смачно, спочатку, справа, список, йдемо́.
