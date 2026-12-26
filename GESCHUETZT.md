# Geschützte (lizenzgebundene) Artikel

Das Repository und die App-Seite sind öffentlich. Geschützte Artikel liegen deshalb nur verschlüsselt darin
(`data/geschuetzt.bin`); die App fragt beim ersten Öffnen den Passcode ab und entschlüsselt auf dem Gerät.

## Regel
Klartext, Titel, Übersetzungen, Fragen und Wörterlisten eines geschützten Artikels kommen **nie** ins Repository:
auch nicht in Commit-Texte, PR-Beschreibungen, `build/`, Testdateien oder Bildschirmfotos.
Passcode ebenso wenig. Beides liegt nur im privaten Ordner `/mnt/project-files/leselernapp/geschuetzt/`
(anderer Ort: Umgebungsvariable `LESELERN_GESCHUETZT`).

## Privater Ordner
| Datei | Inhalt |
|---|---|
| `passcode.txt` | der Passcode |
| `texts/01.txt` … | Artikel im selben Format wie `build/texts/`; Kennung wird `a1.1-g01` |
| `questions.json` | Verständnisfragen, Schlüssel `a1.1-g01` |
| `lexicon.txt`, `einheiten.txt` | zusätzliche Einträge, Format wie in `build/` (optional) |
| `freigabe.json` | Prüfstand, schreibt `build.py` selbst |

## Neuen Artikel aufnehmen
1. `pip install -r tools/requirements.txt`
2. Dateien im privaten Ordner anlegen. Neue Wörter in die dortige `lexicon.txt`, nicht in `build/lexicon.txt`.
3. `python3 build/build.py --entwurf --lesen g01`, nach `PRUEFUNG.md` prüfen, dann `--freigeben g01`.
4. `python3 build/build.py` und `data/geschuetzt.bin`, `data/texts.json` committen. `git status` und `git diff`
   vorher ansehen: keine weitere Datei darf etwas aus dem Artikel enthalten.

Geschützte Texte zählen nicht zur Obergrenze von 700 Grundformen. Schreibübungen und Dialoge gibt es für sie noch nicht.
Passcode wechseln: `passcode.txt` ändern (mindestens 16 zufällige Zeichen), `tools/schloss.py --wechsel`,
`build/build.py`. Alte Fassungen im Git-Verlauf bleiben mit dem alten Passcode lesbar.
