#!/usr/bin/env python3
"""Erzeugt data/woerterbuch.json aus allen Schlüsseln "Grundform|Wortart" der Textdateien.

Aufruf im Projektordner:  python3 tools/wortdaten.py
Läuft offline. Handkorrekturen: data/woerterbuch-korrekturen.json (ersetzt ganze Felder).
Quellen: pymorphy3-dicts-uk (Daten aus dem Projekt dict_uk), ukrainian-word-stress (lang-uk).
"""
import argparse
import hashlib
import json
import re
import sys
from functools import partial
from pathlib import Path

import pymorphy3
from ukrainian_word_stress import stressify_ as stress

ACUTE = "\u0301"
KEY = re.compile(r"^([^|]+)\|(NOUN|PROPN|VERB|ADJ|ADV|PRON|NUM|ADP|CONJ|PART|INTJ|PRED|DET)$")
# Wortart im Schlüssel -> zulässige pymorphy-Wortarten
POS = {"NOUN": {"NOUN"}, "PROPN": {"NOUN"}, "VERB": {"VERB"}, "ADJ": {"ADJF", "NPRO", "NUMR"},
       "ADV": {"ADVB"}, "PRON": {"NPRO"}, "DET": {"NPRO"}, "NUM": {"NUMR", "ADJF"}, "ADP": {"PREP"},
       "CONJ": {"CONJ"}, "PART": {"PRCL"}, "INTJ": {"INTJ"}, "PRED": {"PRED"}}
WORTART = {"NOUN": "Substantiv", "PROPN": "Eigenname", "VERB": "Verb", "ADJ": "Adjektiv", "ADV": "Adverb",
           "PRON": "Pronomen", "DET": "Pronomen", "NUM": "Zahlwort", "ADP": "Präposition",
           "CONJ": "Konjunktion", "PART": "Partikel", "INTJ": "Interjektion", "PRED": "Prädikativ"}
CASES = [("nomn", "Nominativ", "Nom"), ("gent", "Genitiv", "Gen"), ("datv", "Dativ", "Dat"),
         ("accs", "Akkusativ", "Acc"), ("ablt", "Instrumental", "Ins"), ("loct", "Lokativ", "Loc"),
         ("voct", "Vokativ", "Voc")]
GENDERS = [("masc", "maskulin", "Masc"), ("neut", "neutral", "Neut"), ("femn", "feminin", "Fem")]
# Betonung, die das Lexikon offenlässt: betonter Wortanfang je Eintrag
STAMM = {"брати|VERB": "бра́т", "гроші|NOUN": "гро́ш", "дякувати|VERB": "дя́ку", "зараз|ADV": "за́раз",
         "захід|NOUN": "за́х", "музика|NOUN": "му́зи", "правий|ADJ": "пра́в",
         "прокидатися|VERB": "прокида́", "тікати|VERB": "тіка́"}
# Gegen Wiktionary geprüfte Betonungen; gilt für Texte und Tabellen (je Schreibung nur eine Betonung)
BETONT = {
    "Київ|PROPN": "Ки́їв", "Марко|PROPN": "Марко́ Марка́ Марко́ві Марку́ Марко́м", "Дніпро|PROPN": "Дні́пре",
    "Борщик|PROPN": "Бо́рщика", "великий|ADJ": "вели́ка", "ви|PRON": "ва́ми", "вода|NOUN": "во́ду",
    "все|PRON": "всього́ всьому́", "він|PRON": "його́ йому́ ньо́му", "головний|ADJ": "головні́",
    "добрий|ADJ": "до́брий до́бра до́брі", "дід|NOUN": "діди́ діді́в діда́м діда́ми діда́х",
    "зелений|ADJ": "зеле́не зеле́на зеле́ні", "кабан|NOUN": "кабана́ кабано́ві кабану́ кабано́м кабані́ кабани́ кабані́в кабана́м кабана́ми кабана́х",
    "ліс|NOUN": "ліси́ ліса́м ліса́ми ліса́х", "ми|PRON": "на́ми", "ніхто|PRON": "ніко́го ніко́му ніки́м нікі́м",
    "по-своєму|ADV": "по-сво́єму", "спати|VERB": "спі́те", "хатка|NOUN": "ха́тки ха́ток ха́ткам ха́тками ха́тках",
    "хліб|NOUN": "хлі́ба", "хто|PRON": "кого́",
}
# Plural bei Anfängern unnötig und nicht sicher belegbar
NUR_SG = {"капуста|NOUN", "квасоля|NOUN", "морква|NOUN", "м'ясо|NOUN", "морозиво|NOUN", "часник|NOUN",
          "Незалежність|PROPN", "Незалежність|NOUN", "Ринок|PROPN", "Сонце|PROPN", "Україна|PROPN"}
UNVERAENDERLICH = {"фото|NOUN"}
TIERE = {"звір", "кабан", "зайчик", "жабка"}


# Ergänzungen aus dem Wiktionary-Abgleich (Buch „Де Борщик?“, Märchen)
for _k, _f in {
    "ворона|NOUN": "воро́ни воро́ні воро́нам воро́нами воро́нах",
    "кущ|NOUN": "кущі́ куща́м куща́ куща́ми куща́х",
    "літо|NOUN": "літа́м літа́ми літа́х",
    "повернутися|VERB": "пове́рнемось пове́рнемося пове́рнешся пове́рнетесь пове́рнетеся пове́рнеться",
    "рот|NOUN": "роти́ роті́в рота́м рота́ми рота́х",
    "просити|VERB": "прошу́",
    "берег|NOUN": "бе́резі",
    "боліти|VERB": "болі́ть",
    "вона|PRON": "її́",
    "воно|PRON": "його́ йому́ ньо́му",
    "він|PRON": "ньо́го",
    "вони|PRON": "ни́ми",
    "гроші|NOUN": "грі́шми",
    "гість|NOUN": "госте́й гостя́м гостя́х",
    "дім|NOUN": "доми́",
    "заходити|VERB": "захо́дити захо́джу захо́див захо́дила захо́дило захо́дили",
    "коли|ADV": "коли́",
    "лавка|NOUN": "ла́вки ла́вок ла́вкам ла́вками ла́вках",
    "мати|VERB": "ма́ю",
    "молодий|ADJ": "молоде́ молоді́",
    "нога|NOUN": "нозі́",
    "ніколи|ADV": "ніко́ли",
    "нікуди|ADV": "ніку́ди",
    "ніщо|PRON": "нічо́го нічо́му нічи́м нічі́м",
    "парк|NOUN": "па́рки па́рку па́рків па́ркові па́ркам па́рком па́рками па́рках",
    "поганий|ADJ": "пога́не пога́ні",
    "порожній|ADJ": "поро́жня поро́жні",
    "раз|NOUN": "ра́за",
    "робота|NOUN": "робо́ти робо́там робо́тами робо́тах",
    "рука|NOUN": "руці́",
    "темний|ADJ": "те́мне те́мні",
    "теплий|ADJ": "те́пла те́плі",
    "хтось|PRON": "кого́сь кому́сь ки́мось",
    "цілий|ADJ": "ці́ла",
    "щось|PRON": "чи́мось",
}.items():
    BETONT[_k] = f"{BETONT.get(_k, '')} {_f}".strip()


# Ergänzungen aus dem Wiktionary-Abgleich (Geschichten)
for _k, _f in {
    "Оля|PROPN": "О́ля О́лі О́лям О́лю О́лею О́лями О́лях",
    "адреса|NOUN": "адре́си адре́сам адре́сами адре́сах",
    "висіти|VERB": "ви́сів ви́сіла ви́сіло ви́сіли",
    "вчити|VERB": "вчі́те",
    "готовий|ADJ": "гото́ві",
    "директор|NOUN": "директори́ директорі́в директора́м директора́ми директора́х",
    "дівчина|NOUN": "дівча́т дівча́там дівча́тами дівча́тах",
    "знак|NOUN": "зна́ки зна́ків зна́кові зна́ку зна́кам зна́ком зна́ками зна́ках",
    "любий|ADJ": "лю́ба лю́бі",
    "пахнути|VERB": "па́хнути па́хне па́хнуть па́хнув",
    "плакати|VERB": "пла́чу",
    "платити|VERB": "плачу́",
    "речення|NOUN": "ре́чення ре́чень ре́ченню ре́ченням ре́ченнями ре́ченні ре́ченнях",
    "різний|ADJ": "рі́зне рі́зні",
    "сам|PRON": "сама́ само́го само́ї сами́х само́му самі́й сами́м саме́ саму́ самі́ само́ю сами́ми самі́м",
    "сьомий|ADJ": "сьо́ма сьо́му",
    "шматок|NOUN": "шматки́ шматка́м шматка́ми шматка́х",
}.items():
    BETONT[_k] = f"{BETONT.get(_k, '')} {_f}".strip()

# Ergänzungen aus dem Wiktionary-Abgleich (Artikel 05, 07)
for _k, _f in {
    "Торонто|PROPN": "торо́нта торо́нту торо́нтом торо́нті",
    "виходити|VERB": "вихо́дити вихо́джу вихо́димо вихо́диш вихо́дите вихо́дить вихо́дять вихо́див вихо́дила вихо́дило вихо́дили",
    "правий|ADJ": "пра́вому",
    "пробувати|VERB": "про́бувати про́бував про́бувала про́бувало про́бували",
    "роль|NOUN": "ро́лі ро́ле",
    "саме|PRON": "са́ме",
    "синій|ADJ": "си́ній",
    "транспорт|NOUN": "тра́нспорт тра́нспорти тра́нспорту тра́нспортів тра́нспортові тра́нспортам тра́нспортом тра́нспортами тра́нспортах тра́нспорте",
}.items():
    BETONT[_k] = f"{BETONT.get(_k, '')} {_f}".strip()


# Ergänzungen aus dem Wiktionary-Abgleich (Texte 10-12)
for _k, _f in {
    "баба|NOUN": "ба́ба ба́би ба́бам ба́бами ба́бах",
    "дорогий|ADJ": "дорога́",
    "йти|VERB": "йді́те",
    "лист|NOUN": "листу́ листо́м листо́ві",
    "хата|NOUN": "ха́ти хата́м хата́ми хата́х",
}.items():
    BETONT[_k] = f"{BETONT.get(_k, '')} {_f}".strip()


def richtig(key, form):
    """Geprüfte Betonung einsetzen, Groß- und Kleinschreibung der Vorlage behalten."""
    for soll in BETONT.get(key, "").split():
        if soll.replace(ACUTE, "").lower() == form.replace(ACUTE, "").lower():
            zeichen = iter(form.replace(ACUTE, ""))
            return "".join(c if c == ACUTE else next(zeichen) for c in soll)
    return form


# Formen, die für Anfänger irreführend sind
WEG = {"друг|NOUN": {"друга"}, "мама|NOUN": {"ма", "мамів"}}
# Zellen, die pymorphy bei den Personalpronomen unvollständig füllt (Formen mit н- stehen nach Präpositionen)
ZELLEN = {("він|PRON", "Genitiv"): "його́ / ньо́го", ("вона|PRON", "Genitiv"): "її́ / не́ї", ("вона|PRON", "Akkusativ"): "її́ / не́ї",
          ("він|PRON", "Akkusativ"): "його́ / ньо́го", ("вони|PRON", "Instrumental"): "ни́ми"}
# Verben, deren Formen pymorphy auf zwei Grundformen verteilt
ZWILLING = {"іти": "йти"}
UPOS = {"NOUN": "NOUN", "VERB": "VERB", "ADJF": "ADJ", "NPRO": "PRON", "NUMR": "NUM", "ADVB": "ADV"}

morph = pymorphy3.MorphAnalyzer(lang="uk")
trie = stress._load_dictionary()


def grams(tag):
    return set(re.split(r"[ ,]", str(tag)))


def betont(word, tag=None, infinitiv=False):
    """Betonungszeichen setzen; bei mehrdeutiger Betonung entscheidet die grammatische Form."""
    feats, upos = [], ""
    if tag is not None:
        g = grams(tag)
        upos = UPOS.get(tag.POS, "")
        feats += [f"Case={u}" for c, _, u in CASES if c in g]
        # Plural- und Pronomenformen tragen kein Genus; dann jedes zulassen
        feats += [f"Gender={u}" for c, _, u in GENDERS if c in g] or [f"Gender={u}" for _, _, u in GENDERS]
        if "plur" not in g and "infn" not in g and not infinitiv:
            feats.append("Number=Sing")
        if "plur" in g:
            feats.append("Number=Plur")
    if infinitiv or (tag is not None and "infn" in grams(tag)):
        feats.append("VerbForm=Inf")
    parts = word.split("-")
    for i, part in enumerate(parts):
        pos = stress.find_accent_positions(trie, {"text": part, "upos": upos, "feats": "|".join(feats)},
                                           stress.OnAmbiguity.Skip)
        for p in sorted(pos, reverse=True):
            part = part[:p] + ACUTE + part[p:]
        parts[i] = part
    return "-".join(parts)


def veraltet(form, g):
    """Veraltete und umgangssprachliche Nebenformen, die Lernende nur verwirren."""
    return ("Arch" in g
            or ("infn" in g and re.search(r"ть(ся)?$", form))
            or (g & {"ADJF", "NPRO"} and re.search(r"(ая|ую|еє|ії)$", form))
            or form in {"мойму", "мойому", "мому"})


def formen(lexeme, *need, ohne=(), gross=False):
    """Alle gebräuchlichen Formen mit den verlangten Merkmalen, betont, höchstens zwei."""
    kasus = {c for c, _, _ in CASES}
    hits = [f for f in lexeme if set(need) <= grams(f.tag) | (set() if kasus & grams(f.tag) else {"nomn"}) and not set(ohne) & grams(f.tag)
            and not veraltet(f.word, grams(f.tag))]
    words = [f.word for f in hits]
    out = []
    for f in hits:
        # Kurzformen (чита, читаєм) weglassen, wenn die Vollform vorhanden ist
        if any(w != f.word and w.startswith(f.word) and len(w) - len(f.word) <= 2
               and w[len(f.word):] in ("є", "о") for w in words):
            continue
        # Nebenformen wie говоре (neben говорить) und зелен (neben зелений)
        if "3per" in grams(f.tag) and f.word.endswith("е") and any(w.endswith("ить") for w in words):
            continue
        if f.word + "ий" in words:
            continue
        s = betont(f.word[:1].upper() + f.word[1:] if gross else f.word, f.tag)
        if s not in out:
            out.append(s)
    # Neben einer betonten Variante ist eine unbetonte, mehrsilbige meist ein Homonym
    if any(ACUTE in s for s in out):
        out = [s for s in out if ACUTE in s or len(re.findall("[аеєиіїоуюя]", s, re.I)) < 2]
    return " / ".join(out[:2]) or "–"


def tabelle(titel, spalten, zeilen):
    zeilen = [{"name": n, "formen": f} for n, f in zeilen if any(x != "–" for x in f)]
    if not zeilen:
        return None
    keep = [i for i in range(len(spalten)) if any(z["formen"][i] != "–" for z in zeilen)]
    for z in zeilen:
        z["formen"] = [z["formen"][i] for i in keep]
    return {"titel": titel, "spalten": [spalten[i] for i in keep], "zeilen": zeilen}


def tabellen(parse, gross=False):
    lx, pos = parse.lexeme, parse.tag.POS
    zwilling = ZWILLING.get(parse.normal_form)
    if zwilling:
        lx = lx + [f for p in morph.parse(zwilling) if p.normal_form == zwilling and p.tag.POS == pos
                   for f in p.lexeme]
    form = partial(formen, gross=gross)
    g = grams(parse.tag)
    if pos == "VERB":
        persons = [("1. Person", "1per"), ("2. Person", "2per"), ("3. Person", "3per")]
        sp = ["Singular", "Plural"]
        out = [tabelle(titel, sp, [(n, [form(lx, t, p, "sing"), form(lx, t, p, "plur")]) for n, p in persons])
               for titel, t in (("Präsens", "pres"), ("Futur", "futr"))]
        out.append(tabelle("Vergangenheit", ["Form"], [(n, [form(lx, "past", c)]) for n, c in
                   (("er", "masc"), ("sie", "femn"), ("es", "neut"), ("Plural", "plur"))]))
        out.append(tabelle("Imperativ", ["Form"], [(n, [form(lx, "impr", *m)]) for n, m in
                   (("du", ("2per", "sing")), ("wir", ("1per", "plur")), ("ihr", ("2per", "plur")))]))
    elif pos in ("NOUN", "NPRO", "NUMR", "ADJF"):
        all_g = set().union(*(grams(f.tag) for f in lx))
        if pos != "NOUN" and {"masc", "femn"} <= all_g and "pers" not in g:
            spalten = ["maskulin", "neutral", "feminin", "Plural"]
            filt = [("masc",), ("neut",), ("femn",), ("plur",)]
        elif pos == "NOUN":
            spalten, filt = ["Singular", "Plural"], [("sing",), ("plur",)]
        else:
            spalten, filt = ["Form"], [()]
        zeilen = []
        for c, name, _ in CASES:
            if pos == "NOUN":
                # Singular ist bei pymorphy nur durch das Fehlen von "plur" erkennbar
                row = [form(lx, c, ohne=("plur",)), form(lx, c, "plur")]
            else:
                row = [form(lx, c, *f) for f in filt]
            zeilen.append((name, row))
        out = [tabelle("Deklination", spalten, zeilen)]
    else:
        out = []
    return [t for t in out if t]


def eigenschaften(parse, wortart):
    g, out = grams(parse.tag), []
    if wortart in ("NOUN", "PROPN"):
        if "Pltm" in g:
            out.append(["Numerus", "nur Plural"])
        else:
            out += [["Geschlecht", n] for c, n, _ in GENDERS if c in g]
        out += [["Belebtheit", "belebt" if "anim" in g else "unbelebt"]] if g & {"anim", "inan"} else []
        if "Fixd" in g:
            out.append(["Deklination", "unveränderlich"])
    if wortart == "VERB":
        if g & {"perf", "impf"}:
            out.append(["Aspekt", "vollendet" if "perf" in g else "unvollendet"])
        if "Refl" in g:
            out.append(["Art", "reflexiv"])
    return out


def lookup(lemma, wortart):
    cands = [p for p in morph.parse(lemma)
             if p.normal_form == lemma.lower() and p.tag.POS in POS[wortart] and p.is_known]
    if not cands and wortart == "PROPN":
        # Namen in Adjektivform, z. B. die Station Арсенальна
        cands = [p for p in morph.parse(lemma) if p.word == lemma.lower() and p.tag.POS == "ADJF"]
    # Grundform im Nominativ, keine veralteten Lesarten, Eigennamen nur bei PROPN
    def rang(p):
        g = grams(p.tag)
        name = bool(g & {"Name", "Surn", "Patr", "Geox"})
        return ("Arch" in g, "Fixd" in g, name != (wortart == "PROPN"), not g & {"nomn", "infn"} and bool(g & {c for c, _, _ in CASES} or p.tag.POS == "VERB") and p.tag.POS in ("NOUN", "VERB"))
    if not cands:
        return None
    def voll(p):
        return (lemma in TIERE and "anim" not in grams(p.tag), rang(p), not any("plur" in grams(f.tag) for f in p.lexeme))
    return min(cands, key=voll)


def eintrag(key):
    lemma, wortart = KEY.match(key).groups()
    parse = lookup(lemma.replace("’", "'"), wortart)
    e = {"lemma": lemma, "betont": betont(lemma, parse.tag if parse else None, wortart == "VERB"),
         "wortart": WORTART[wortart], "eigenschaften": [], "tabellen": []}
    if parse:
        e["eigenschaften"] = eigenschaften(parse, wortart)
        if "Fixd" not in grams(parse.tag):
            e["tabellen"] = tabellen(parse, gross=lemma[:1].isupper())
    # Unveränderliche Wortarten brauchen keine Formen; ihr Fehlen ist kein Fehler
    if key in NUR_SG:
        for t in e["tabellen"]:
            t["spalten"] = t["spalten"][:1]
            for z in t["zeilen"]:
                z["formen"] = z["formen"][:1]
    if key in UNVERAENDERLICH:
        e["tabellen"] = []
        e["eigenschaften"].append(["Deklination", "unveränderlich"])
    korrigieren(key, e)
    return e, parse is not None or lemma.isdigit() or wortart in ("ADV", "ADP", "CONJ", "PART", "INTJ", "PRED")


def korrigieren(key, e):
    """Doppelte Betonungszeichen auflösen, fehlende ergänzen, irreführende Formen streichen."""
    stamm = STAMM.get(key)

    def wort(w):
        if w.count(ACUTE) > 1 and "-" not in w:
            # Varianten: die erste gilt, bei рік die Endbetonung (роки́)
            i = w.rindex(ACUTE) if key == "рік|NOUN" else w.index(ACUTE)
            w = w[:i].replace(ACUTE, "") + ACUTE + w[i + 1:].replace(ACUTE, "")
        if stamm and ACUTE not in w:
            kurz = stamm.replace(ACUTE, "")
            if w.lower().startswith(kurz.lower()):
                i = stamm.index(ACUTE)
                w = w[:i] + ACUTE + w[i:]
        return richtig(key, w)

    def ohne_weg(varianten):
        # nur streichen, wenn eine andere Variante übrig bleibt
        return [w for w in varianten if w.replace(ACUTE, "") not in WEG.get(key, ())] or varianten

    e["betont"] = wort(e["betont"])
    for t in e["tabellen"]:
        for z in t["zeilen"]:
            z["formen"] = [" / ".join(dict.fromkeys(map(wort, ohne_weg(zelle.split(" / "))))) for zelle in z["formen"]]
            if (key, z["name"]) in ZELLEN:
                z["formen"] = [ZELLEN[key, z["name"]]]


def sammeln(node, keys):
    if isinstance(node, dict):
        for k, v in node.items():
            sammeln(k, keys)
            sammeln(v, keys)
    elif isinstance(node, list):
        for v in node:
            sammeln(v, keys)
    elif isinstance(node, str) and KEY.match(node):
        keys.add(node)


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("quellen", nargs="*", type=Path, default=[Path("data/texts.json")],
                    help="JSON-Dateien oder Ordner (Standard: data/texts.json)")
    ap.add_argument("-o", "--ziel", type=Path, default=Path("data/woerterbuch.json"))
    ap.add_argument("-k", "--korrekturen", type=Path, default=Path("data/woerterbuch-korrekturen.json"))
    args = ap.parse_args()
    keys = set()
    for q in args.quellen:
        for f in sorted(q.rglob("*.json")) if q.is_dir() else [q]:
            if f.resolve() != args.ziel.resolve():
                sammeln(json.loads(f.read_text(encoding="utf-8")), keys)
    if not keys:
        sys.exit("Keine Schlüssel der Form Grundform|Wortart gefunden.")
    fix = json.loads(args.korrekturen.read_text(encoding="utf-8")) if args.korrekturen.exists() else {}
    out, fehlt = {}, []
    for key in sorted(keys):
        out[key], ok = eintrag(key)
        if not ok and key not in fix:
            fehlt.append(key)
        out[key].update(fix.get(key, {}))
    args.ziel.parent.mkdir(parents=True, exist_ok=True)
    args.ziel.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    # Prüfwert ins Verzeichnis, damit die App eine neue Fassung lädt
    index = args.ziel.parent / "texts.json"
    if index.exists():
        d = json.loads(index.read_text(encoding="utf-8"))
        d["dictV"] = hashlib.sha256(args.ziel.read_bytes()).hexdigest()[:10]
        index.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(out)} Einträge -> {args.ziel}")
    if fehlt:
        print("Nicht im Wörterbuch (Grundform/Wortart prüfen oder Korrektur anlegen):", ", ".join(fehlt))


if __name__ == "__main__":
    main()
