# Gemeinsames Datenformat

## Zuständigkeiten
| Pfad | Thread |
|---|---|
| `index.html`, `app.*`, `sw.js`, `manifest.webmanifest`, `icons/` | App |
| `data/texts.json`, `data/texts/`, `build/` | Texte |
| `data/woerterbuch.json`, `tools/wortdaten.py` | Wortdaten |

`tools/wortdaten.py` erzeugt das Wörterbuch aus allen Schlüsseln `k` in `data/texts.json`.
Die Beispieldateien in `data/` dienen der App-Entwicklung und dürfen überschrieben werden.

## data/texts.json (Verzeichnis)
```json
{
 "levels": [{"id":"a1.1","name":"A1.1","group":"A1","desc":"…"}],
 "texts": [{"id":"a1.1-01","level":"a1.1","kind":"gespraech|artikel|geschichte|buch","step":1,
   "title":"Привіт!","titleDe":"Hallo!","desc":"…","tags":["Alltag"],"source":"nur Artikel",
   "v":"Prüfwert der Textdatei","words":67,"chars":355,"chapters":0,"keys":["я|PRON", …]}]
}
```
`keys` sind die Grundformen des Texts (für den Zähler). Der Text selbst wird erst beim Öffnen geladen.

## data/texts/<id>.json
```json
{"id":"a1.1-01", …,
 "blocks": [
   {"type":"h", "tokens":[…]},
   {"type":"p", "tokens":["— ", {"t":"Мене","s":"Мене́","k":"я|PRON","de":"mich","m":"Akk."}, " ", …]}
 ],
 "idioms": {"i1_1":{"de":"weil","info":"тому = deshalb, що = dass"}},
 "lemmas": {"я|PRON":"ich"},
 "questions": [{"q":"Wer ist Marko?","options":["richtig","falsch","falsch","falsch"]}]
}
```
`lemmas` ist die Bedeutung der Grundform für die Wortliste. `"type":"h"` ist eine Überschrift, in Büchern der Kapitelanfang.
- `tokens`: Strings sind wörtlicher Text (Leerzeichen, Satzzeichen), Objekte sind antippbare Wörter.
- `t` Form im Text, `s` mit Betonungszeichen (optional), `k` Schlüssel `Grundform|Wortart`.
- `m` Formangabe an dieser Stelle (deutsch, z. B. `Akk. Sg.`), optional.
- `de` Übersetzung an dieser Stelle, Pflicht (z. B. `liest`, `die Zeitung`). Bei Idiom-Tokens darf sie die wörtliche Bedeutung nennen.
- `i` ID der Wortgruppe; alle Tokens mit gleicher ID gehören zusammen, auch getrennt stehende. Regel: `STUFEN.md`.
- Die erste Antwortoption ist die richtige; die App mischt.

### Schreibübungen (`exercises`, optional; Quelle `build/uebungen/NN.txt`)
```json
{"id":"4582ee","art":"frage|person|nacherzaehlen","vor":"Де живе́ А́нна?","idioms":{},
 "tokens":[{"t":"Вона",…}," ",{"t":"в",…,"g":2,"auch":["у"]}," ",
           {"t":"Києві","s":"Ки́єві","k":"Київ|PROPN","de":"Kyjiw","m":"Lok.","g":1},"."]}
```
Wort-Tokens wie im Text; `g` macht sie zur Lücke (1 immer, 2 erst ab Lernstand 2). `auch` = ebenfalls richtig,
`weich`/`nicht` = `[[Wort, Hinweis]]` für orange/rot. `"\n"` trennt Absätze. In `texts.json` steht nur die Anzahl.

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

## Dialoge
Verzeichnisfeld `dialogs` und `data/dialoge/<id>.json`: siehe `DIALOGE.md`, Teil B.
