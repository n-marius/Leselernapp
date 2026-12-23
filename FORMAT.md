# Gemeinsames Datenformat

## Zuständigkeiten
| Pfad | Thread |
|---|---|
| `index.html`, `app.*`, `sw.js`, `manifest.webmanifest`, `icons/` | App |
| `build/texts/**`, `build/lexicon.txt`, `STUFEN.md` | Texte und Stufenkonzept |
| `build/build.py`, `build/requirements.txt` | Wortdaten |
| `data/texts.json`, `data/dictionary.json` | nur von `build.py` erzeugt |

Die Beispieldateien in `data/` dienen der App-Entwicklung und dürfen überschrieben werden.

## data/texts.json
```json
{
 "levels": [{"id":"a1.1","name":"A1.1","group":"A1","desc":"…"}],
 "texts": [{
   "id":"a1.1-01", "level":"a1.1", "title":"Привіт!", "titleDe":"Hallo!", "tags":["Alltag"],
   "blocks": [
     {"type":"h", "tokens":[…]},
     {"type":"p", "tokens":["— ", {"t":"Мене","s":"Мене́","k":"я|pron","m":"Akk.","i":"i1"}, " ", …]}
   ],
   "idioms": {"i1":{"de":"ich heiße","info":"wörtl. „mich nennen“"}},
   "questions": [{"q":"Хто Марко?","options":["richtig","falsch","falsch","falsch"]}]
 }]
}
```
- `tokens`: Strings sind wörtlicher Text (Leerzeichen, Satzzeichen), Objekte sind antippbare Wörter.
- `t` Form im Text, `s` mit Betonungszeichen (optional), `k` Schlüssel `Grundform|Wortart`.
- `m` Formangabe an dieser Stelle (deutsch, z. B. `Akk. Sg.`), optional.
- `de` Übersetzung an dieser Stelle, falls abweichend vom Wörterbuch (z. B. `liest`), optional.
- `i` Idiom-ID; alle Tokens eines Blocks/Texts mit gleicher ID gehören zusammen, auch getrennt stehende.
- Die erste Antwortoption ist die richtige; die App mischt.

## data/dictionary.json
```json
{"кава|n": {
  "lemma":"кава", "s":"ка́ва", "pos":"n", "de":"der Kaffee", "info":"feminin",
  "tables":[{"title":"Deklination","cols":["Singular","Plural"],
             "rows":[["Nominativ","ка́ва","ка́ви"]]}]
}}
```
- `pos`: `n v a adv pron num prep conj part intj name x`. `name` zählt nicht als bekannte Vokabel.
- `info`: feste Eigenschaften (Genus, Belebtheit, Aspekt …).
- `tables`: optional; `rows[i]` = Zeilenbeschriftung, dann je Spalte eine Form (`"–"` wenn keine).
