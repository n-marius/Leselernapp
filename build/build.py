"""Baut ../data/texts.json aus lexicon.txt, texts/*.txt und questions.json und prüft Wortschatz und Grammatik.

Aufruf: python3 build/build.py  (-a listet mehrdeutige Formen)
Neue oder geänderte Texte werden erst nach der Prüfung laut PRUEFUNG.md veröffentlicht:
  --entwurf          baut ungeprüfte Texte mit (nur auf dem Arbeitszweig)
  --freigeben 01 02  hält fest, dass diese Texte im jetzigen Stand geprüft sind"""
import json, re, sys, glob, os, hashlib
import pymorphy3
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, '../tools')
from wortdaten import betont, richtig
# Kürzel im Lexikon -> (Schlüsselwortart laut tools/wortdaten.py)
POS = {'S':'NOUN','Name':'PROPN','V':'VERB','A':'ADJ','Pron':'PRON','Num':'NUM','Adv':'ADV','Konj':'CONJ',
       'Präp':'ADP','Part':'PART','Interj':'INTJ','Pred':'PRED'}
CASE = {'n':'Nominativ','a':'Akkusativ','l':'Lokativ','g':'Genitiv','i':'Instrumental'}
GEN = {'m':'m.','f':'f.','n':'n.','p':'Pl.'}
CS = {'n':'Nom.','a':'Akk.','l':'Lok.','g':'Gen.','i':'Instr.'}
PERS = {'1s':'1. Pers. Sg.','2s':'2. Pers. Sg.','3s':'3. Pers. Sg.','1p':'1. Pers. Pl.','2p':'2. Pers. Pl.','3p':'3. Pers. Pl.',
        'inf':'Infinitiv','imp':'Imperativ'}
# A1.1-Grammatik: alles andere darf nur innerhalb einer festen Wendung vorkommen
OK = {'S':{'ns','np','as','ap','ls'}, 'Name':{'n','a','l'}, 'V':set(PERS)-{'imp'}, 'Pron':{'n','a','m','f','n','p'},
      'A':{'m','f','n','p','m.n','m.a','f.a','m.l'}}

def describe(pos, tag):
    if not tag or tag == '-': return ''
    if pos == 'V': return PERS[tag] + ('' if tag in ('inf','imp') else ' Präs.')
    if pos == 'S': return f"{CS[tag[0]]} {'Pl.' if tag[1]=='p' else 'Sg.'}"
    if pos == 'A':
        a = tag.split('.')
        return GEN[a[0]] + (f" {CS[a[1]]}" if len(a)>1 else '')
    if pos == 'Pron' and tag in GEN and tag != 'n': return GEN[tag]  # n = Nominativ; Neutrum hieße 'nt'
    return CS.get(tag, '')

UPOS_CASE = {'n':'nomn','a':'accs','l':'loct','g':'gent','i':'ablt'}
morph = pymorphy3.MorphAnalyzer(lang='uk')
# Handkorrekturen, wo die automatische Betonung fehlt oder falsch ist
AC = '\u0301'
FIX = {f.replace('*', ''): f.replace('*', AC) for f in
       ['му*зика','му*зику','во*ду','по-сво*єму','гли*боко','ко*штує','завжди*','це*ркви','дя*кую','за*раз','тому*','тіка*ють','пра*вий','юне*ско','за*ході','гав-га*в']}

def stressed(w, lemma, pos, tag):
    low = w.lower()
    case = UPOS_CASE.get(tag[-1] if pos=='A' else tag[:1]) if pos in ('S','Name','A') else None
    ps = morph.parse(low)
    ps.sort(key=lambda p: (p.normal_form != lemma.lower(), case is not None and p.tag.case != case,
                           pos=='S' and len(tag)>1 and (p.tag.number=='plur') != (tag[1]=='p')))
    s = FIX.get(low) or betont(low, ps[0].tag if ps else None)
    s = richtig(f"{lemma}|{POS[pos]}", s)
    # Großschreibung der Vorlage übernehmen
    it = iter(w)
    return ''.join(c if c=='\u0301' else next(it) for c in s)

lex, forms = {}, {}
for line in open('lexicon.txt', encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    lemma, pos, g, de, *rest = line.rstrip('\n').split('|', 4)
    key = f"{lemma}|{POS[pos]}"
    lex[key] = de
    spec = rest[0] if rest else ''
    entries = re.findall(r'(\S+?):([^\s:]+)(?::(.*?))?(?=\s+\S+:|$)', spec)
    if not entries: entries = [(lemma, {'S':'ns','Name':'n'}.get(pos,'-'), '')]
    for f, tags, gl in entries:
        forms.setdefault(f.lower(), []).append((key, pos, g, tags.split('/'), gl or de))

errors, ambiguous = [], []
TOK = re.compile(r"(?P<w>[А-Яа-яЄєІіЇїҐґ0-9'-]*[А-Яа-яЄєІіЇїҐґ0-9])(?P<o><[^>]*>)?(?P<i>\^\d)?|(?P<p>\s+|.)")

def sentence_tokens(line, where, prefix=''):
    body, _, idi = line.partition('||')
    defs = dict(x.strip().split('=',1) for x in idi.split('|') if x.strip())
    toks, groups = [], {}
    for m in TOK.finditer(body.strip()):
        if m['p']: toks.append(m['p']) if not toks or not isinstance(toks[-1], str) else toks.__setitem__(-1, toks[-1]+m['p']); continue
        w, ov, idn = m['w'], (m['o'] or '')[1:-1], (m['i'] or '')[1:]
        if w.isdigit():
            tok = {'t':w,'k':w+'|NUM','de':w}
        else:
            cands = forms.get(w.lower())
            if not cands: errors.append(f"{where}: unbekannte Form '{w}'"); continue
            tag, _, gl = ov.partition(':')
            if tag == 'name': cands = [c for c in cands if c[1]=='Name'] or cands
            elif tag:
                match = [c for c in cands if tag in c[3]]
                if not match: errors.append(f"{where}: Formangabe '{tag}' für '{w}' fehlt im Lexikon")
                cands = match or cands
            key, pos, g, tags, de = cands[0]
            tg = tag if tag in tags else tags[0]
            if (len(cands)>1 or len(tags)>1) and not ov: ambiguous.append(f"{where}: {w} -> {key} {tg}")
            if pos in OK and tg != '-' and tg not in OK[pos] and not idn and w!='України' or (pos=='V' and tg=='imp' and not idn):
                errors.append(f"{where}: '{w}' ({tg}) liegt über A1.1")
            tok = {'t':w,'k':key,'de':gl or de}
            s = stressed(w, key.split('|')[0], pos, tg)
            if w.lower() in ('тебе','мене') and toks and any(t == ' ' for t in toks[-1:]) and isinstance(toks[-2], dict) and toks[-2]['t'].lower() in ('у','в','до','з'):
                s = w[:2] + '\u0301' + w[2:]
            if s != w: tok['s'] = s
            d = describe(pos, tg)
            if d: tok['m'] = d
        if idn:
            if idn not in defs: errors.append(f"{where}: Wendung {idn} ohne Übersetzung")
            tok['i'] = prefix + idn
            groups[prefix + idn] = {'de':defs.get(idn,'')}
        toks.append(tok)
    return toks, groups

questions = json.load(open('questions.json', encoding='utf-8'))
texts, used, total = [], set(), 0
for path in sorted(glob.glob('texts/*.txt')):
    nr = os.path.basename(path)[:-4]
    tid = 'a1.1-' + nr
    lines = [l for l in open(path, encoding='utf-8').read().split('\n') if l.strip()]
    title, titlede, tags = lines[0][2:], lines[1][4:], lines[2].split(':',1)[1].split(',')
    blocks, idioms = [], {}
    for n, line in enumerate(lines[3:], 1):
        toks, idi = sentence_tokens(line, f"{tid}:{n}", f"i{n}_")
        blocks.append({'type':'p','tokens':toks}); idioms.update(idi)
    q = questions.get(tid, [])
    if not 4 <= len(q) <= 8 or any(len(o) != 4 for _, o in q): errors.append(f"{tid}: Fragen unvollständig")
    words = [t for x in blocks for t in x['tokens'] if isinstance(t, dict)]
    total += len(words); used |= {t['k'] for t in words}
    texts.append({'id':tid,'level':'a1.1','title':title,'titleDe':titlede,'tags':[t.strip() for t in tags],
                  'blocks':blocks,'idioms':idioms,'questions':[{'q':f,'options':o} for f,o in q]})

# Freigabe: der Prüfwert umfasst Text, Übersetzungen, Formangaben, Betonungen und Fragen
frei = json.load(open('freigabe.json', encoding='utf-8')) if os.path.exists('freigabe.json') else {}
stand = {x['id']: hashlib.sha256(json.dumps(x, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16] for x in texts}
if '--freigeben' in sys.argv and not errors:
    for nr in sys.argv[sys.argv.index('--freigeben')+1:]:
        frei['a1.1-'+nr] = stand['a1.1-'+nr]
    json.dump(frei, open('freigabe.json','w',encoding='utf-8'), indent=1, sort_keys=True)
offen = [t for t in stand if frei.get(t) != stand[t]]
if offen and '--entwurf' not in sys.argv:
    errors.extend(f"{t}: nicht geprüft (PRUEFUNG.md), vorab nur mit --entwurf" for t in offen)

for e in errors: print('FEHLER', e)
if '-a' in sys.argv: print('\n'.join(ambiguous))
print(len(texts),'Texte,', total,'Wörter,', len(used),'Grundformen,', len(errors),'Fehler')
if not errors:
    old = json.load(open('../data/texts.json', encoding='utf-8'))
    json.dump({'levels':old['levels'],'texts':texts}, open('../data/texts.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
sys.exit(bool(errors))
