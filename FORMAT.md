# Gemeinsames Datenformat

## Zuständigkeiten
| Pfad | Thread |
|---|---|
| `index.html`, `app.*`, `sw.js`, `manifest.webmanifest`, `icons/` | App |
| `data/texts.json` (Quellen und Generator frei wählbar, z. B. unter `build/`), `STUFEN.md` | Texte und Stufenkonzept |
| `data/woerterbuch.json`, `tools/wortdaten.py` | Wortdaten |

`tools/wortdaten.py` erzeugt das Wörterbuch aus allen Schlüsseln `k` in `data/texts.json`.
Die Beispieldateien in `data/` dienen der App-Entwicklung und dürfen überschrieben werden.

## data/texts.json
```json
{
 "levels": [{"id":"a1.1","name":"A1.1","group":"A1","desc":"…"}],
 "texts": [{
   "id":"a1.1-01", "level":"a1.1", "title":"Привіт!", "titleDe":"Hallo!", "tags":["Alltag"],
   "blocks": [
     {"type":"h", "tokens":[…]},
     {"type":"p", "tokens":["— ", {"t":"Мене","s":"Мене́","k":"я|PRON","de":"mich","m":"Akk.","i":"i1"}, " ", …]}
   ],
   "idioms": {"i1":{"de":"ich heiße","info":"wörtl. „mich nennen“"}},
   "questions": [{"q":"Хто Марко?","options":["richtig","falsch","falsch","falsch"]}]
 }]
}
```
- `tokens`: Strings sind wörtlicher Text (Leerzeichen, Satzzeichen), Objekte sind antippbare Wörter.
- `t` Form im Text, `s` mit Betonungszeichen (optional), `k` Schlüssel `Grundform|Wortart`.
- `m` Formangabe an dieser Stelle (deutsch, z. B. `Akk. Sg.`), optional.
- `de` Übersetzung an dieser Stelle, Pflicht (z. B. `liest`, `die Zeitung`). Bei Idiom-Tokens darf sie die wörtliche Bedeutung nennen.
- `i` Idiom-ID; alle Tokens eines Blocks/Texts mit gleicher ID gehören zusammen, auch getrennt stehende.
- Die erste Antwortoption ist die richtige; die App mischt.

## data/woerterbuch.json
```json
{"кава|NOUN": {
  "lemma":"кава", "betont":"ка́ва", "wortart":"Substantiv",
  "eigenschaften":[["Geschlecht","feminin"],["Belebtheit","unbelebt"]],
  "tabellen":[{"titel":"Deklination","spalten":["Singular","Plural"],
               "zeilen":[{"name":"Nominativ","formen":["ка́ва","ка́ви"]}]}]
}}
```
1 bis 4 Spalten; unveränderliche Wörter: `"tabellen": []`.
