"""Baut ../data/texts.json (Verzeichnis) und ../data/texts/<id>.json aus lexicon.txt, einheiten.txt,
texts/*.txt und questions.json und prüft Wortschatz, Grammatik, Wortgruppen und Umfang (STUFEN.md).

Aufruf: python3 build/build.py  (-a listet mehrdeutige Formen)
  --lesen 01 02      gibt Texte zur Prüfung aus: betonter Text, darunter je Wort Übersetzung und Form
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
GEN = {'m':'m.','f':'f.','n':'n.','p':'Pl.'}
CS = {'n':'Nom.','a':'Akk.','l':'Lok.','g':'Gen.','d':'Dat.','i':'Instr.','v':'Vok.'}
PERS = {'1s':'1. Pers. Sg.','2s':'2. Pers. Sg.','3s':'3. Pers. Sg.','1p':'1. Pers. Pl.','2p':'2. Pers. Pl.','3p':'3. Pers. Pl.',
        'inf':'Infinitiv','imp':'Imperativ'}
# A1.1-Grammatik (STUFEN.md). Formen darüber nur, wenn sie im Lexikon mit "!" als Vokabel zugelassen sind.
OK = {'S':{'ns','np','as','ap','ls','vs'}, 'Name':{'n','a','l','v'}, 'V':set(PERS)-{'imp'},
      'Pron':{'n','a','g','d','l','m','f','nt','p','m.n','m.a','m.l','f.a','f.l','nt.l','p.a'},
      'A':{'m','f','n','p','m.n','m.a','m.l','f.a','f.l','n.l','p.a'}}
# Textart -> (Wörter von, bis, höchstens neue Grundformen)
ARTEN = {'gespraech':(120,350,25), 'artikel':(300,700,35), 'geschichte':(500,1500,45), 'buch':(3000,6000,130)}
MAX_VOKABELFORMEN = .05  # Anteil der mit "!" zugelassenen Formen je Text
MAX_GRUNDFORMEN = 700    # Wortschatz der ganzen Stufe

def describe(pos, tag):
    if not tag or tag == '-': return ''
    if pos == 'V': return PERS[tag] + ('' if tag in ('inf','imp') else ' Präs.')
    if pos == 'S': return f"{CS[tag[0]]} {'Pl.' if tag[1]=='p' else 'Sg.'}"
    if pos == 'A':
        a = tag.split('.')
        return GEN[a[0]] + (f" {CS[a[1]]}" if len(a)>1 else '')
    if pos == 'Pron' and (tag == 'nt' or '.' in tag or tag in GEN and tag != 'n'):  # n = Nominativ, nt = Neutrum
        g, _, c = tag.partition('.')
        return {**GEN,'nt':'n.'}[g] + (f" {CS[c]}" if c else '')
    return CS.get(tag, '')

UPOS_CASE = {'n':'nomn','a':'accs','l':'loct','g':'gent','d':'datv','i':'ablt','v':'voct'}
morph = pymorphy3.MorphAnalyzer(lang='uk')
# Handkorrekturen, wo die automatische Betonung fehlt oder falsch ist
AC = '\u0301'
FIX = {f.replace('*', ''): f.replace('*', AC) for f in
       ['му*зика','му*зику','во*ду','по-сво*єму','гли*боко','ко*штує','завжди*','це*ркви','дя*кую','за*раз','тому*','тіка*ють','пра*вий','юне*ско','за*ході','гав-га*в',
        'висо*ко','ма*ми','ніко*ли','ма*ю','ніку*ди','му*рчик','му*рчика','му*рчику','тіка*є','па*рку','бу*ти','гро*ші','гро*шей','мабу*ть','ді*вчино','ді*вчини','ро*ків','ле*вів','виси*ть','сидимо*','сама*','о*лю','о*ля','сьо*му','плачу*','ре*чення','па*хне','куща*х','коро*бки','коробо*к','ба*ба','ведмі*дь-набрі*дь','прокида*ється','нічо*го','усі*','усе*','коли*','імена*']}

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

lex, forms, erlaubt = {}, {}, set()
for line in open('lexicon.txt', encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    lemma, pos, g, de, *rest = line.rstrip('\n').split('|', 4)
    key = f"{lemma}|{POS[pos]}"
    lex[key] = de
    spec = rest[0] if rest else ''
    entries = re.findall(r'(\S+?):([^\s:]+)(?::(.*?))?(?=\s+\S+:|$)', spec)
    if not entries: entries = [(lemma, {'S':'ns','Name':'n'}.get(pos,'-'), '')]
    for f, tags, gl in entries:
        for t in tags.split('/'):
            if t.endswith('!'): erlaubt.add((f.lower(), key, t[:-1]))
        tags = tags.replace('!', '')
        forms.setdefault(f.lower(), []).append((key, pos, g, tags.split('/'), gl or de))

einheiten = {}
for line in open('einheiten.txt', encoding='utf-8'):
    if line.strip() and not line.startswith('#'):
        w, de, info = (line.rstrip('\n').split('|') + [''])[:3]
        einheiten[w] = (de, info)

errors, hinweise, ambiguous = [], [], []
TOK = re.compile(r"(?P<w>[А-Яа-яЄєІіЇїҐґ0-9'-]*[А-Яа-яЄєІіЇїҐґ0-9])(?P<o><[^>]*>)?(?P<i>\^\d)?|(?P<p>\s+|.)")

def sentence_tokens(line, where, prefix=''):
    toks, groups, sonder = [], {}, 0
    for m in TOK.finditer(line.strip()):
        if m['p']:
            if toks and isinstance(toks[-1], str): toks[-1] += m['p']
            else: toks.append(m['p'])
            continue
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
            if pos in OK and tg != '-' and tg not in OK[pos]:
                if (w.lower(), key, tg) in erlaubt: sonder += 1
                else: errors.append(f"{where}: '{w}' ({tg}) liegt über A1.1 und ist nicht als Vokabelform (!) zugelassen")
            tok = {'t':w,'k':key,'de':gl or de}
            s = stressed(w, key.split('|')[0], pos, tg)
            if w.lower() in ('тебе','мене') and len(toks) > 1 and toks[-1] == ' ' and isinstance(toks[-2], dict) and toks[-2]['t'].lower() in ('у','в','до','з','від','для','без','біля'):
                s = w[:2] + '\u0301' + w[2:]
            # "у мене", "в тебе": die Präposition heißt hier "bei"
            if pos == 'Pron' and tg == 'g' and len(toks) > 1 and toks[-1] == ' ' and isinstance(toks[-2], dict) and toks[-2]['t'].lower() in ('у','в'):
                toks[-2]['de'] = 'bei'
            # тепло: Adverb те́пло, Substantiv тепло́
            if w.lower() == 'тепло':
                nomen = tg == 'as' or any(isinstance(t, dict) and t['t'].lower() == 'моє' for t in toks[-2:])
                s = w + '\u0301' if nomen else w[:2] + '\u0301' + w[2:]
            if s != w: tok['s'] = s
            d = describe(pos, tg)
            if d: tok['m'] = d
        if idn:
            tok['i'] = prefix + idn
            groups.setdefault(prefix + idn, []).append(w.lower())
        toks.append(tok)
    out = {}
    for i, ws in groups.items():
        name = ' '.join(ws)
        if name not in einheiten: errors.append(f"{where}: '{name}' steht nicht in einheiten.txt; Wörter einzeln lassen"); continue
        de, info = einheiten[name]
        out[i] = {'de':de, **({'info':info} if info else {})}
    return toks, out, sonder

# Schreibübungen (uebungen/NN.txt, Format und Regeln in SCHREIBEN.md): [Wort|=auch richtig|~orange:Hinweis|-rot:Hinweis],
# {Wort} ist erst in der Wiederholung eine Lücke
LUECKE = re.compile(r'([\[{])([^\]}|]+)((?:\|[^\]}]*)?)[\]}]')
def luecken(line, where, prefix):
    marken, roh, ende = {}, '', 0
    for m in LUECKE.finditer(line):
        roh += line[ende:m.start()]; ende = m.end()
        gap = {'g': 1 if m[1] == '[' else 2}
        for zusatz in m[3].split('|')[1:]:
            feld = {'=':'auch', '~':'weich', '-':'nicht'}.get(zusatz[:1])
            wort, _, hinweis = zusatz[1:].partition(':')
            if not feld or not wort or (feld != 'auch' and not hinweis): errors.append(f"{where}: '{zusatz}' in der Lücke nicht lesbar"); continue
            gap.setdefault(feld, []).append(wort if feld == 'auch' else [wort, hinweis])
        marken[sum(1 for t in TOK.finditer(roh) if t['w'])] = gap
        roh += m[2]
    toks, idi, _ = sentence_tokens(roh + line[ende:], where, prefix)
    woerter = [t for t in toks if isinstance(t, dict)]
    for n, gap in marken.items():
        if n < len(woerter): woerter[n].update(gap)
    return toks, idi

def uebungen(tid, nr):
    """Liest uebungen/NN.txt; jede Übung: {id, art, vor?, tokens, idioms?}. Absätze der Nacherzählung trennt "\\n"."""
    pfad = f'uebungen/{nr}.txt'
    if not os.path.exists(pfad): return []
    aus, art, vor = [], None, None
    for n, line in enumerate(open(pfad, encoding='utf-8'), 1):
        line, wo = line.strip(), f"{tid}:Ü{n}"
        if not line or line.startswith('# '): continue
        if line.startswith('## '):
            art, vor = line[3:], None
            if art not in ('frage','person','nacherzaehlen'): errors.append(f"{wo}: Übungsart '{art}' unbekannt")
            continue
        if line[0] in '?>':
            toks = sentence_tokens(line[1:], wo)[0]
            fragewoerter.extend((wo, t) for t in toks if isinstance(t, dict))
            vor = ''.join(t if isinstance(t, str) else t.get('s', t['t']) for t in toks)
            continue
        toks, idi = luecken(line, wo, f"u{n}_")
        fragewoerter.extend((wo, t) for t in toks if isinstance(t, dict))
        if not any(isinstance(t, dict) and t.get('g') == 1 for t in toks): errors.append(f"{wo}: keine Lücke [ ]")
        if art == 'nacherzaehlen' and aus and aus[-1]['art'] == art:
            aus[-1]['tokens'] += ['\n', *toks]; aus[-1].setdefault('idioms', {}).update(idi)
        else:
            if art != 'nacherzaehlen' and not vor: errors.append(f"{wo}: Frage (?) oder Vorlage (>) fehlt")
            aus.append({'art': art, **({'vor': vor} if vor else {}), 'tokens': toks, 'idioms': idi})
        vor = None
    for x in aus:
        if not x['idioms']: del x['idioms']
        # Kennung aus dem Wortlaut: ändert sich die Übung, beginnt ihr Lernstand von vorn
        text = x['art'] + ''.join(t if isinstance(t, str) else f"[{t['t']}]" if t.get('g') == 1 else t['t'] for t in x['tokens'])
        x['id'] = hashlib.sha256(text.encode()).hexdigest()[:6]
    if len({x['id'] for x in aus}) < len(aus): errors.append(f"{tid}: doppelte Übung")
    return aus

questions = json.load(open('questions.json', encoding='utf-8'))
texts, used, total, gesehen, fragewoerter = [], set(), 0, set(), []
for path in sorted(glob.glob('texts/*.txt')):
    nr = os.path.basename(path)[:-4]
    tid = 'a1.1-' + nr
    lines = [l.rstrip() for l in open(path, encoding='utf-8').read().split('\n') if l.strip()]
    title, kopf, lines = lines[0][2:], {}, lines[1:]
    while lines and (m := re.match(r'(de|art|schritt|tags|info|quelle): *(.*)', lines[0])):
        kopf[m[1]] = m[2]; lines.pop(0)
    art = kopf.get('art')
    if art not in ARTEN: errors.append(f"{tid}: 'art:' muss eine von {', '.join(ARTEN)} sein"); continue
    if missing := {'de','schritt','tags','info'} - set(kopf): errors.append(f"{tid}: Kopfzeile fehlt: {', '.join(missing)}"); continue
    blocks, idioms, sonder = [], {}, 0
    for n, line in enumerate(lines, 1):
        h = line.startswith('## ')
        toks, idi, so = sentence_tokens(line[3:] if h else line, f"{tid}:{n}", f"i{n}_")
        blocks.append({'type':'h' if h else 'p','tokens':toks}); idioms.update(idi); sonder += so
    q = questions.get(tid, [])
    if not 4 <= len(q) <= 8 or any(len(o) != 4 for _, o in q): errors.append(f"{tid}: Fragen unvollständig")
    words = [t for x in blocks for t in x['tokens'] if isinstance(t, dict)]
    # Fragen: gleiche Wortschatz- und Grammatikprüfung wie der Text, keine zusätzlichen Grundwörter
    def satz(line, wo):
        toks = sentence_tokens(line, wo)[0]
        fragewoerter.extend((wo, t) for t in toks if isinstance(t, dict))
        return ''.join(t if isinstance(t, str) else t.get('s', t['t']) for t in toks)
    q = [[satz(f, f"{tid}:F{n}"), [satz(a, f"{tid}:F{n}") for a in o]] for n, (f, o) in enumerate(q, 1)]
    neu = {t['k'] for t in words if not t['k'].endswith(('|PROPN','|NUM'))} - gesehen
    gesehen |= neu
    von, bis, maxneu = ARTEN[art]
    if not von <= len(words) <= bis: hinweise.append(f"{tid}: {len(words)} Wörter, für {art} vorgesehen {von}-{bis}")
    if len(neu) > maxneu and nr not in ('01','02','03','04'): hinweise.append(f"{tid}: {len(neu)} neue Grundformen, höchstens {maxneu}")
    if art in ('geschichte','buch'):
        selten = [k for k in sorted(neu) if sum(t['k']==k for t in words) < (3 if art=='geschichte' else 4)]
        if len(selten) > len(neu)*.3: hinweise.append(f"{tid}: zu selten wiederholte neue Wörter: {', '.join(k.split('|')[0] for k in selten)}")
    if sonder > max(3, len(words)*MAX_VOKABELFORMEN): hinweise.append(f"{tid}: {sonder} Formen oberhalb der Stufe ({sonder/len(words):.0%})")
    if art == 'buch' and sum(b['type']=='h' for b in blocks) < 6: hinweise.append(f"{tid}: Buch braucht mindestens 6 Kapitel (## Überschrift)")
    ueb = uebungen(tid, nr)
    total += len(words); used |= {t['k'] for t in words}
    texts.append({'id':tid,'level':'a1.1','kind':art,'step':int(kopf['schritt']),'title':title,'titleDe':kopf['de'],'desc':kopf['info'],
                  'tags':[t.strip() for t in kopf['tags'].split(',')], **({'source':kopf['quelle']} if 'quelle' in kopf else {}),
                  'blocks':blocks,'idioms':idioms,'questions':[{'q':f,'options':o} for f,o in q],
                  **({'exercises':ueb} if ueb else {}),
                  'lemmas':{t['k']:lex.get(t['k'],t['de']) for t in words}})
for wo, t in fragewoerter:
    if t['k'] not in gesehen and not t['k'].endswith(('|PROPN','|NUM')):
        errors.append(f"{wo}: '{t['t']}' kommt in keinem Text vor")
if len(gesehen) > MAX_GRUNDFORMEN: errors.append(f"{len(gesehen)} Grundformen, für A1.1 höchstens {MAX_GRUNDFORMEN}")

if '--lesen' in sys.argv:
    for x in texts:
        if x['id'][5:] in sys.argv:
            print(f"\n=== {x['id']} {x['title']} | {x['titleDe']} | {x['desc']}")
            for b in x['blocks']:
                print('\n' + ''.join(t if isinstance(t,str) else t.get('s',t['t']) for t in b['tokens']))
                print('   ' + ' · '.join(f"{t['t']}={t['de']}" + (f" ({t['m']})" if t.get('m') else '') + (f" [{x['idioms'][t['i']]['de']}]" if t.get('i') in x['idioms'] else '')
                                     for t in b['tokens'] if isinstance(t,dict)))
            for u in x.get('exercises', []):
                zeig = lambda t: t if isinstance(t,str) else ('[%s]' if t.get('g')==1 else '{%s}' if t.get('g') else '%s') % t.get('s',t['t'])
                print('\nÜ', u['id'], u.get('vor',''), '→', ''.join(map(zeig, u['tokens'])))
                print('   ' + ' · '.join(f"{t['t']}={t['de']}" + (f" ({t['m']})" if t.get('m') else '') + ''.join(f" {z}{f if isinstance(f,str) else ': '.join(f)}" for z,n in (('=','auch'),('~','weich'),('-','nicht')) for f in t.get(n,[]))
                                         for t in u['tokens'] if isinstance(t,dict)))
            for q in x['questions']: print('?', q['q'], '|', ' / '.join(q['options']))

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
for h in hinweise: print('HINWEIS', h)
if '-a' in sys.argv: print('\n'.join(ambiguous))
print(len(texts),'Texte,', total,'Wörter,', len(used),'Grundformen,', len(errors),'Fehler')
if not errors:
    old = json.load(open('../data/texts.json', encoding='utf-8'))
    os.makedirs('../data/texts', exist_ok=True)
    for f in glob.glob('../data/texts/a1.1-*.json'):
        if os.path.basename(f)[:-5] not in stand: os.remove(f)
    index = []
    for x in texts:
        roh = json.dumps(x, ensure_ascii=False, separators=(',',':'))
        open(f"../data/texts/{x['id']}.json",'w',encoding='utf-8').write(roh)
        toks = [t for b in x['blocks'] for t in b['tokens']]
        index.append({**{k:v for k,v in x.items() if k not in ('blocks','idioms','questions','lemmas','exercises')},
            'v':hashlib.sha256(roh.encode()).hexdigest()[:10],
            'words':sum(isinstance(t,dict) for t in toks), 'chars':sum(len(t if isinstance(t,str) else t['t']) for t in toks),
            **({'exercises':len(x['exercises'])} if x.get('exercises') else {}),
            'chapters':sum(b['type']=='h' for b in x['blocks']),
            'keys':sorted({t['k'] for t in toks if isinstance(t,dict)})})
    andere = [t for t in old['texts'] if t['level'] != 'a1.1']
    json.dump({**old,'texts':index+andere}, open('../data/texts.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
sys.exit(bool(errors))
