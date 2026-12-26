"""Baut ../data/texts.json (Verzeichnis) und ../data/texts/<id>.json aus lexicon.txt, einheiten.txt,
texts/*.txt und questions.json und prüft Wortschatz, Grammatik, Wortgruppen und Umfang (STUFEN.md).

Geschützte Artikel (GESCHUETZT.md) kommen aus dem privaten Ordner und werden nur verschlüsselt ausgegeben.
Aufruf: python3 build/build.py  (-a listet mehrdeutige Formen)
  --lesen 01 02      gibt Texte zur Prüfung aus: betonter Text, darunter je Wort Übersetzung und Form
Neue oder geänderte Texte werden erst nach der Prüfung laut PRUEFUNG.md veröffentlicht:
  --entwurf          baut ungeprüfte Texte mit (nur auf dem Arbeitszweig)
  --wege d-01        möglichst wenige Durchgänge durch einen Dialog (Format: DIALOGE.md)
  --freigeben 01 d-01  hält fest, dass diese Texte im jetzigen Stand geprüft sind"""
import json, re, sys, glob, os, hashlib
import pymorphy3
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, '../tools')
from wortdaten import betont, richtig, eintrag as woerterbucheintrag
import schloss
# Privater Ordner mit derselben Gliederung: texts/*.txt, questions.json, lexicon.txt, einheiten.txt, freigabe.json
GEHEIM = sorted(glob.glob(str(schloss.PRIV.resolve() / 'texts' / '*.txt')))
def zeilen(name):
    pfade = [name] + ([str(schloss.PRIV.resolve() / name)] if (schloss.PRIV / name).exists() else [])
    return [z for p in pfade for z in open(p, encoding='utf-8').read().split('\n')]
def privat_json(name):
    p = schloss.PRIV / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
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
ARTEN_A11 = {'gespraech':(100,350,15), 'artikel':(120,400,25), 'geschichte':(200,900,25), 'buch':(1500,4000,60)}
MAX_VOKABELFORMEN = .05  # Anteil der mit "!" zugelassenen Formen je Text
# A1.1: Anteil der Nomen/Adjektive/Zahlen außerhalb Nominativ, Akkusativ, Vokativ (nur feste Wendungen) und der Imperative
KASUS_ALT = .06          # Text 01 und 03 (Maßstab, Stand vor dem 26.12.2026)
KASUS_NEU = .05          # alle neuen Texte
KASUS_FREI = {'гривень'} # Preisangaben

def kasus_pruefen(tid, words, grenze):
    # nach Ziffern (8 хвилин, 1996 року) sind die Formen frei
    nach_zahl = {id(words[n]) for n in range(1, len(words)) if words[n-1]['k'].endswith('|NUM')}
    schwer = [t['t'] for t in words if id(t) not in nach_zahl and 'i' not in t and t['t'].lower() not in KASUS_FREI and (
        t['k'].endswith(('|NOUN','|PROPN','|ADJ','|NUM')) and re.search(r'(Gen|Dat|Instr|Lok)\.', t.get('m',''))
        or 'Imperativ' in t.get('m',''))]
    if len(schwer) > grenze * len(words):
        errors.append(f"{tid}: {len(schwer)/len(words):.1%} schwere Formen (höchstens {grenze:.0%}): {', '.join(schwer)}")

# Abschließende Grundwortlisten je Stufe (wortlisten/*.txt), jede Stufe enthält die vorigen
VARIANTEN = [('вже','уже'),('весь','все','усе','всі','усі','увесь'),('вдома','удома'),('ввечері','увечері'),('зранку','уранці','вранці'),
             ('вночі','уночі'),('вдень','удень'),('іти','йти'),('нічого','ніщо'),('вчора','учора')]
MAX_THEMENWOERTER, MAX_THEMENWOERTER_DIALOG = 5, 25
# Stufen, die noch nicht freigegeben sind: Die App zeigt sie nicht an, behält sie aber (Lesestand, bekannte Wörter).
VERBORGEN = {'a2'}
def klein(w): return w.replace('\u0301','').replace('’',"'").lower()
def wortlisten():
    out, bisher = {}, set()
    for stufe in ('a1.1','a1.2','a1.3'):
        bisher = bisher | {w for l in open(f'wortlisten/{stufe}.txt', encoding='utf-8') if not l.startswith('#') for w in klein(l).split()}
        out[stufe] = bisher.union(*[v for v in VARIANTEN if bisher & set(v)])
    return out
LISTEN = wortlisten()

def ausserhalb(words, stufe):
    return {klein(t['k'].split('|')[0]) for t in words if not t['k'].endswith(('|PROPN','|NUM'))} - LISTEN[stufe]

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
       ['шко*да','му*зика','му*зику','во*ду','по-сво*єму','гли*боко','ко*штує','завжди*','це*ркви','дя*кую','за*раз','тому*','тіка*ють','пра*вий','юне*ско','за*ході','гав-га*в',
        'висо*ко','ма*ми','ніко*ли','ма*ю','ба*рсик','ніку*ди','му*рчик','му*рчика','му*рчику','тіка*є','па*рку','бу*ти','гро*ші','гро*шей','мабу*ть','ді*вчино','ді*вчини','ро*ків','ро*ки','горо*д','горо*ді','весно*ю','зі*рка','найбі*льший','пра*вил','пра*вило','пра*вила','сади*ти','світи*ти','си*льний','стає*','сірко*','му*рко','ба*нки','птахи*','четве*рте','ле*вів','виси*ть','сидимо*','сама*','о*лю','о*ля','сьо*му','плачу*','ре*чення','па*хне','куща*х','коро*бки','коробо*к','ба*ба','ведмі*дь-набрі*дь','прокида*ється','нічо*го','усі*','усе*','коли*','імена*']}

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
for line in zeilen('lexicon.txt'):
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
for line in zeilen('einheiten.txt'):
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
                if (w.lower(), key, tg) in erlaubt: sonder += not (len(toks) > 1 and isinstance(toks[-2], dict) and toks[-2]['k'].endswith('|NUM'))  # nach Zahlen frei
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
questions.update(privat_json('questions.json'))
oeffentlich, geheime_ids = None, set()
texts, used, total, gesehen, fragewoerter = [], set(), 0, set(), []
gesehen_je = {}  # Stufe -> Grundformen
for path in sorted(glob.glob('texts/*.txt')) + [None] + GEHEIM:
    if path is None: oeffentlich = set(gesehen); continue
    nr = os.path.basename(path)[:-4]
    if path in GEHEIM:
        nr = 'g' + nr.lstrip('g')
        geheime_ids.add('a1.1-' + nr)
    tid = 'a1.1-' + nr
    lines = [l.rstrip() for l in open(path, encoding='utf-8').read().split('\n') if l.strip()]
    title, kopf, lines = lines[0][2:], {}, lines[1:]
    while lines and (m := re.match(r'(de|art|stufe|schritt|tags|info|quelle|themenwoerter): *(.*)', lines[0])):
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
    stufe = kopf.get('stufe', 'a1.1')
    eigene = {t['k'] for t in words if not t['k'].endswith(('|PROPN','|NUM'))}
    neu = eigene - gesehen_je.setdefault(stufe, set())
    gesehen_je[stufe] |= neu
    gesehen |= eigene
    if stufe in LISTEN:
        aussen = ausserhalb(words, stufe)
        themen = {klein(w.strip()) for w in kopf.get('themenwoerter','').split(',') if w.strip()}
        if aussen - themen: errors.append(f"{tid}: nicht auf der Wortliste {stufe.upper()}: {', '.join(sorted(aussen - themen))}")
        if themen - aussen: errors.append(f"{tid}: unnötige Themenwörter: {', '.join(sorted(themen - aussen))}")
        if len(themen) > MAX_THEMENWOERTER: errors.append(f"{tid}: {len(themen)} Themenwörter, höchstens {MAX_THEMENWOERTER}")
    if stufe == 'a1.1': kasus_pruefen(tid, words, KASUS_ALT if nr in ('01','03') else KASUS_NEU)
    von, bis, maxneu = (ARTEN_A11 if stufe == 'a1.1' else ARTEN)[art]
    if not von <= len(words) <= bis: hinweise.append(f"{tid}: {len(words)} Wörter, für {art} vorgesehen {von}-{bis}")
    if len(neu) > maxneu and nr not in ('01','02','03','04'): hinweise.append(f"{tid}: {len(neu)} neue Grundformen, höchstens {maxneu}")
    if art in ('geschichte','buch'):
        selten = [k for k in sorted(neu) if sum(t['k']==k for t in words) < (3 if art=='geschichte' else 4)]
        if len(selten) > len(neu)*.3: hinweise.append(f"{tid}: zu selten wiederholte neue Wörter: {', '.join(k.split('|')[0] for k in selten)}")
    if sonder > max(3, len(words)*MAX_VOKABELFORMEN): hinweise.append(f"{tid}: {sonder} Formen oberhalb der Stufe ({sonder/len(words):.0%})")
    if art == 'buch' and sum(b['type']=='h' for b in blocks) < 6: hinweise.append(f"{tid}: Buch braucht mindestens 6 Kapitel (## Überschrift)")
    ueb = uebungen(tid, nr)
    total += len(words); used |= {t['k'] for t in words}
    texts.append({'id':tid,'level':stufe,'kind':art,'step':int(kopf['schritt']),'title':title,'titleDe':kopf['de'],'desc':kopf['info'],
                  'tags':[t.strip() for t in kopf['tags'].split(',')], **({'source':kopf['quelle']} if 'quelle' in kopf else {}),
                  'blocks':blocks,'idioms':idioms,'questions':[{'q':f,'options':o} for f,o in q],
                  **({'exercises':ueb} if ueb else {}),
                  'lemmas':{t['k']:lex.get(t['k'],t['de']) for t in words}})
for wo, t in fragewoerter:
    if t['k'] not in (gesehen if wo.split(':')[0] in geheime_ids else oeffentlich) and not t['k'].endswith(('|PROPN','|NUM')):
        errors.append(f"{wo}: '{t['t']}' kommt in keinem Text vor")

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

# Dialoge (dialoge/NN.txt, Format und Regeln in DIALOGE.md)
BAUARTEN = ('frage','kontext','rolle','bezug')
woertlich = lambda toks: ''.join(t if isinstance(t, str) else t.get('s', t['t']) for t in toks)
nur_woerter = lambda toks: [t for t in toks if isinstance(t, dict)]

OHNE_FLUSS = {'01'}  # vor den Regeln zum Gesprächsfluss geschrieben
fragt = lambda toks: woertlich(toks).rstrip(' »"').endswith('?')

def fluss(did, nodes, graph, z0):
    """Gesprächsfluss (DIALOGE.md, Teil A): eine Nachricht je Zug, Fragen auf beiden Seiten."""
    def h(bed, text):
        if bed: hinweise.append(f"{did}: Fluss: {text}")
    zuege = {}  # Antwort -> größte Zahl Nachrichten danach, endet mit Frage
    for kanten in graph.values():
        for o, _, g in kanten:
            n, f = zuege.get(o['id'], (0, False))
            zuege[o['id']] = (max(n, len(g)), f or fragt(g[-1]['tokens']) if g else f)
    doppelt = [i for i, (n, _) in zuege.items() if n > 1]
    h(len(doppelt) > .15*len(zuege), f"mehrere Nachrichten hintereinander nach {len(doppelt)} von {len(zuege)} Antworten: {', '.join(doppelt)}")
    for i, (n, _) in zuege.items(): h(n > 2, f"{i}: {n} Nachrichten hintereinander")
    ok = [o for k in nodes.values() for o in k['options'] if o['ok']]
    eigene = [o for o in ok if fragt(o['tokens'])]
    h(len(eigene) < len(ok)/3, f"nur {len(eigene)} von {len(ok)} passenden Antworten sind Fragen")
    mit = [k for k in nodes.values() if k['options']]
    n = sum(any(o['ok'] and fragt(o['tokens']) for o in k['options']) for k in mit)
    h(n < len(mit)/2, f"nur in {n} von {len(mit)} Knoten kann man etwas fragen")
    gegen = [o['id'] for o in eigene if zuege.get(o['id'], (0, False))[1]]
    h(len(gegen) > len(eigene)/3, f"{len(gegen)} von {len(eigene)} Fragen mit Gegenfrage beantwortet: {', '.join(gegen)}")
    # ungünstigster Weg: Anteil und Folge der Nachrichten, die mit einer Frage enden
    memo, folge = {}, {}
    def ueber(z):
        if z not in memo: memo[z] = max((bool(g) and fragt(g[-1]['tokens'])) - .45 + ueber(ziel) for _, ziel, g in graph[z]) if graph[z] else 0
        return memo[z]
    def reihe(z):  # (Fragen in Folge ab hier, längste Folge)
        if z not in folge:
            a = b = 0
            for _, ziel, g in graph[z]:
                x, y = reihe(ziel); x = x + 1 if g and fragt(g[-1]['tokens']) else 0
                a, b = max(a, x), max(b, x, y)
            folge[z] = (a, b)
        return folge[z]
    h(ueber(z0) > 0, "auf mindestens einem Weg enden über 45 % der Nachrichten mit einer Frage")
    h(reihe(z0)[1] > 2, f"{reihe(z0)[1]} Nachrichten in Folge enden mit einer Frage")

def dialog(path, grundstock):
    nr = os.path.basename(path)[:-4]
    did = 'd-a1.1-' + nr
    kopf, nodes, idioms, sonder, gruende = {}, {}, {}, 0, {}
    node = opt = title = None
    def satz(text, wo, prefix):
        nonlocal sonder
        toks, idi, so = sentence_tokens(text, wo, prefix)
        idioms.update(idi); sonder += so
        return toks
    for n, line in enumerate(open(path, encoding='utf-8'), 1):
        line, wo = line.rstrip(), f"{did}:{n}"
        if not line.strip(): continue
        roh = line.strip()
        if node is None and not roh.startswith('=='):
            if roh.startswith('# '): title = roh[2:]
            elif m := re.match(r'(de|stufe|schritt|tags|info|lage|partner): *(.*)', roh): kopf[m[1]] = m[2]
            else: errors.append(f"{wo}: Kopfzeile nicht lesbar")
            continue
        if roh.startswith('=='):
            name = roh[2:].strip()
            if not re.fullmatch(r'[a-z0-9_]+', name) or name in nodes: errors.append(f"{wo}: Knotenname '{name}' ungültig oder doppelt")
            node, opt = {'lines':[], 'options':[]}, None
            nodes[name] = node
        elif roh.startswith('<'):
            if not (m := re.match(r'< *((?:\{[^}]*\} *)?)(.*)', roh)): continue
            bed = {}
            for teil in filter(None, (t.strip() for t in m[1].strip(' {}').split(';'))):
                k, _, v = teil.partition('=')
                bed[k.strip()] = [x.strip() for x in v.split(',')]
            eingerueckt = line[0] in ' \t'
            if eingerueckt and not (opt and opt['ok']): errors.append(f"{wo}: Erwiderung ohne passende Antwort"); continue
            ziel = opt.setdefault('reply', []) if eingerueckt else node['lines']
            lid = f"{opt['id']}.{len(ziel)}" if eingerueckt else f"{name}.{len(ziel)}"
            ziel.append({'id':lid, **({'if':bed} if bed else {}), 'tokens':satz(m[2], wo, f"{lid}_")})
        elif roh[0] in '+-':
            oid = f"{name}.{'abcdefgh'[len(node['options'])]}"
            if roh[0] == '+':
                m = re.match(r'\+ *(.*?) *-> *([a-z0-9_]+) *(?:\[([^\]]*)\])? *$', roh)
                if not m: errors.append(f"{wo}: '+ Antwort -> knoten [merker=wert]' erwartet"); continue
                setzt = dict(tuple(x.strip() for x in t.split('=', 1)) for t in (m[3] or '').split(',') if '=' in t)
                opt = {'id':oid, 'tokens':satz(m[1], wo, f"{oid}_"), 'ok':True, 'to':m[2], **({'set':setzt} if setzt else {})}
            else:
                m = re.match(r'- *(.*?) *!(\w+) +(.+)$', roh)
                if not m or m[2] not in BAUARTEN: errors.append(f"{wo}: falsche Antwort braucht '!bauart Begründung'"); continue
                opt = {'id':oid, 'tokens':satz(m[1], wo, f"{oid}_"), 'ok':False}
                gruende[oid] = (m[2], m[3])
            node['options'].append(opt)
        elif roh.startswith('ende:'): node['end'] = roh[5:].strip()
        else: errors.append(f"{wo}: Zeile nicht lesbar")
    if missing := {'de','schritt','tags','info','lage','partner'} - set(kopf) or not title:
        errors.append(f"{did}: Kopfzeile fehlt: {missing}"); return None

    # Struktur
    for name, k in nodes.items():
        ok = [o for o in k['options'] if o['ok']]
        if 'end' in k:
            if k['options']: errors.append(f"{did}:{name}: Ausgang mit Antworten")
        elif len(ok) != 3 or len(k['options']) != 4: errors.append(f"{did}:{name}: braucht drei passende und eine falsche Antwort")
        erw = [woertlich([t for z in o.get('reply', []) for t in z['tokens']]) for o in ok]
        if len({e for e in erw if e}) < len([e for e in erw if e]): errors.append(f"{did}:{name}: gleiche Erwiderung bei zwei Antworten")
    alle = [o for k in nodes.values() for o in k['options'] if o['ok']]
    for o in alle:
        if o['to'] not in nodes: errors.append(f"{did}:{o['id']}: unbekannter Knoten '{o['to']}'")
        elif not o.get('reply') and sum(p['to'] == o['to'] for p in alle) > 1: errors.append(f"{did}:{o['id']}: Erwiderung fehlt")
    if any(o['to'] not in nodes for o in alle): return None
    start = next(iter(nodes))
    farbe, ordnung = {}, []
    def tiefe(name):
        farbe[name] = 1
        for o in nodes[name]['options']:
            if not o['ok']: continue
            if farbe.get(o['to']) == 1: errors.append(f"{did}:{o['id']}: Schleife")
            elif o['to'] not in farbe: tiefe(o['to'])
        farbe[name] = 2; ordnung.append(name)
    tiefe(start)
    for name in nodes:
        if name not in farbe: errors.append(f"{did}: Knoten '{name}' nie erreicht")
    if any('Schleife' in e for e in errors): return None
    werte = {}
    for o in alle:
        for k, v in o.get('set', {}).items(): werte.setdefault(k, set()).add(v)
    genutzt = {}
    for k in nodes.values():
        for z in k['lines'] + [z for o in k['options'] for z in o.get('reply', [])]:
            for m, vs in z.get('if', {}).items():
                genutzt[m] = genutzt.get(m, 0) + 1
                if m not in werte or set(vs) - werte[m]: errors.append(f"{did}:{z['id']}: Bedingung auf nie gesetzten Merker oder Wert")

    # alle erreichbaren Zustände
    gilt = lambda zeilen, st: [z for z in zeilen if all(st.get(m) in vs for m, vs in z.get('if', {}).items())]
    zust = lambda name, st: (name, tuple(sorted(st.items())))
    graph, offen = {}, [zust(start, {})]
    while offen:
        z = offen.pop()
        if z in graph: continue
        name, st = z[0], dict(z[1]); k = nodes[name]; graph[z] = []
        hoer = gilt(k['lines'], st)
        if not hoer and name == start: errors.append(f"{did}:{name}: kein Satz im Zustand {st}")
        if 'end' not in k and not any(o['ok'] for o in k['options']): errors.append(f"{did}:{name}: Knoten ohne Ausgang")
        for o in k['options']:
            if not o['ok']: continue
            neu = {**st, **o.get('set', {})}
            antw = gilt(o.get('reply', []), neu)
            if o.get('reply') and not antw: errors.append(f"{did}:{o['id']}: keine Erwiderung im Zustand {neu}")
            ziel = zust(o['to'], neu)
            danach = gilt(nodes[o['to']]['lines'], neu)
            if not danach and not antw: errors.append(f"{did}:{o['to']}: kein Satz im Zustand {neu}")
            graph[z].append((o, ziel, antw + danach)); offen.append(ziel)

    # Umfänge (A1.1)
    memo = {}
    def mass(z):
        if z not in memo:
            if not graph[z]: memo[z] = (0, 0, 0, 0)
            else:
                xs = []
                for o, ziel, gehoert in graph[z]:
                    w = len(nur_woerter(o['tokens'])) + sum(len(nur_woerter(l['tokens'])) for l in gehoert)
                    t0, t1, w0, w1 = mass(ziel); xs.append((t0+1, t1+1, w0+w, w1+w))
                memo[z] = (min(x[0] for x in xs), max(x[1] for x in xs), min(x[2] for x in xs), max(x[3] for x in xs))
        return memo[z]
    z0 = zust(start, {})
    t0, t1, w0, w1 = mass(z0)
    anfang = sum(len(nur_woerter(l['tokens'])) for l in gilt(nodes[start]['lines'], {}))
    w0, w1 = w0 + anfang, w1 + anfang
    ends = [{'id':n, 'name':k['end']} for n, k in nodes.items() if 'end' in k]
    def h(bed, text):
        if bed: hinweise.append(f"{did}: {text}")
    h(t0 < 14 or t1 > 20, f"{t0}-{t1} Antworten je Durchgang, vorgesehen 14-20")
    h(not 30 <= len(nodes) <= 50, f"{len(nodes)} Knoten, vorgesehen 30-50")
    h(not 3 <= len(ends) <= 5, f"{len(ends)} Ausgänge, vorgesehen 3-5")
    h(w0 < 200 or w1 > 450, f"{w0}-{w1} Wörter je Durchgang, vorgesehen 200-450")
    h(len([m for m in genutzt if genutzt[m] >= 2]) < 2, f"Merker zu selten aufgegriffen: {genutzt}")
    for z, kanten in graph.items():
        for o, ziel, gehoert in kanten:
            for block in (gehoert,):
                n = len([x for x in re.split(r'[.!?…]+', woertlich([t for l in block for t in l['tokens']] )) if x.strip()])
                if n > 6: hinweise.append(f"{did}:{o['id']}: {n} Sätze am Stück")
    if nr not in OHNE_FLUSS: fluss(did, nodes, graph, z0)
    for name, k in nodes.items():
        for o in k['options']:
            if not 2 <= len(nur_woerter(o['tokens'])) <= 9: hinweise.append(f"{did}:{o['id']}: {len(nur_woerter(o['tokens']))} Wörter in der Antwort")
    falsch = [(o, k['options']) for k in nodes.values() for o in k['options'] if not o['ok']]
    if falsch:
        for b in BAUARTEN:
            a = sum(g[0] == b for g in gruende.values()) / len(falsch)
            h(a > (.5 if b == 'kontext' else .4), f"Bauart {b}: {a:.0%}")
        lang = lambda o: len(woertlich(o['tokens']).replace('\u0301', ''))
        kurz = sum(lang(o) < min(lang(x) for x in os_ if x is not o) for o, os_ in falsch) / len(falsch)
        laengst = sum(lang(o) > max(lang(x) for x in os_ if x is not o) for o, os_ in falsch) / len(falsch)
        h(kurz > 1/3, f"falsche Antwort in {kurz:.0%} die kürzeste"); h(laengst > 1/3, f"falsche Antwort in {laengst:.0%} die längste")
    toks = []
    for k in nodes.values():
        for l in k['lines']: toks += l['tokens']
        for o in k['options']:
            toks += o['tokens']
            for l in o.get('reply', []): toks += l['tokens']
    woerter = nur_woerter(toks)
    stufe = kopf.get('stufe', 'a1.1')
    if stufe in LISTEN and len(aussen := ausserhalb(woerter, stufe)) > MAX_THEMENWOERTER_DIALOG:
        errors.append(f"{did}: {len(aussen)} Wörter nicht auf der Wortliste {stufe.upper()}, höchstens {MAX_THEMENWOERTER_DIALOG}: {', '.join(sorted(aussen))}")
    h(sonder > max(3, len(woerter)*MAX_VOKABELFORMEN), f"{sonder} Formen oberhalb der Stufe ({sonder/len(woerter):.0%})")
    name_, _, rolle = kopf['partner'].partition('|')
    daten = {'id':did,'level':stufe,'step':int(kopf['schritt']),'title':title,'titleDe':kopf['de'],'desc':kopf['info'],
             'tags':[t.strip() for t in kopf['tags'].split(',')],'scene':kopf['lage'],'partner':{'name':name_.strip(),'role':rolle.strip()},
             'start':start,'nodes':{n:{k:v for k,v in x.items() if not (k == 'options' and 'end' in x)} for n, x in nodes.items()},
             'idioms':idioms,'lemmas':{t['k']:lex.get(t['k'],t['de']) for t in woerter}}
    return {'daten':daten, 'gruende':gruende, 'graph':graph, 'start':z0, 'gilt':gilt, 'turns':[t0, t1], 'ends':ends,
            'aussen':ausserhalb(woerter, stufe) if stufe in LISTEN else set(), 'keys':sorted({t['k'] for t in woerter}), 'woerter':len(woerter)}

def wege(d):
    """Möglichst wenige Durchgänge, die zusammen jede passende Antwort und jeden Ausgang enthalten."""
    graph, out = d['graph'], []
    fehlt = {o['id'] for k in graph.values() for o, _, _ in k} | {e['id'] for e in d['ends']}
    while fehlt:
        memo = {}
        def best(z):
            if z not in memo:
                if not graph[z]: memo[z] = (int(z[0] in fehlt), [])
                else:
                    memo[z] = max(((best(ziel)[0] + (o['id'] in fehlt), [(o, ziel, g)] + best(ziel)[1]) for o, ziel, g in graph[z]), key=lambda x: x[0])
            return memo[z]
        n, weg = best(d['start'])
        if not n: break
        out.append(weg)
        fehlt -= {o['id'] for o, _, _ in weg} | {weg[-1][1][0]}
    return out

dialoge = []
for path in sorted(glob.glob('dialoge/*.txt')):
    if d := dialog(path, oeffentlich):
        dialoge.append(d)

def glossen(toks):
    return ' · '.join(f"{t['t']}={t['de']}" + (f" ({t['m']})" if t.get('m') else '') for t in toks if isinstance(t, dict))
def zeige(zeile, marke='<'):
    bed = ''.join(f"{{{m}={','.join(v)}}} " for m, v in zeile.get('if', {}).items())
    print(f"{marke} {bed}{woertlich(zeile['tokens'])}\n     {glossen(zeile['tokens'])}")
for d in dialoge:
    kurz, x = 'd-' + d['daten']['id'][-2:], d['daten']
    if '--lesen' in sys.argv and kurz in sys.argv:
        print(f"\n=== {x['id']} {x['title']} | {x['titleDe']} | {x['desc']}\n{x['scene']} | {x['partner']}")
        for name, k in x['nodes'].items():
            print(f"\n== {name}" + (f"  [Ausgang: {k['end']}]" if 'end' in k else ''))
            for l in k['lines']: zeige(l)
            if not k['lines']:
                for o in (o for y in x['nodes'].values() for o in y.get('options', []) if o.get('to') == name):
                    for l in o.get('reply', []): print(f"  davor [{o['id']}] {woertlich(l['tokens'])}")
            for o in k.get('options', []):
                zusatz = f"-> {o['to']} {o.get('set','')}" if o['ok'] else 'FALSCH !%s %s' % d['gruende'][o['id']]
                print(f"{'+' if o['ok'] else '-'} {woertlich(o['tokens'])}  {zusatz}\n     {glossen(o['tokens'])}")
                for l in o.get('reply', []): zeige(l, '    <')
    if '--wege' in sys.argv and kurz in sys.argv:
        for i, weg in enumerate(wege(d), 1):
            print(f"\n##### {x['id']} Durchgang {i}")
            for l in d['gilt'](x['nodes'][x['start']]['lines'], {}): print('<', woertlich(l['tokens']))
            for o, ziel, gehoert in weg:
                print(f"   > {woertlich(o['tokens'])}   [{o['id']}]")
                for l in gehoert: print('<', woertlich(l['tokens']))
            print('Ausgang:', x['nodes'][weg[-1][1][0]]['end'])

# Freigabe: der Prüfwert umfasst Text, Übersetzungen, Formangaben, Betonungen und Fragen
frei = json.load(open('freigabe.json', encoding='utf-8')) if os.path.exists('freigabe.json') else {}
frei.update(privat_json('freigabe.json'))
stand = {x['id']: hashlib.sha256(json.dumps(x, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16] for x in texts + [d['daten'] for d in dialoge]}
if '--freigeben' in sys.argv and not errors:
    for nr in sys.argv[sys.argv.index('--freigeben')+1:]:
        k = 'd-a1.1-'+nr[2:] if nr.startswith('d-') else 'a1.1-'+nr
        if k in stand: frei[k] = stand[k]
    json.dump({k:v for k,v in frei.items() if k not in geheime_ids}, open('freigabe.json','w',encoding='utf-8'), indent=1, sort_keys=True)
    if geheime_ids:
        json.dump({k:v for k,v in frei.items() if k in geheime_ids}, open(schloss.PRIV/'freigabe.json','w',encoding='utf-8'), indent=1, sort_keys=True)
offen = [t for t in stand if frei.get(t) != stand[t]]
if offen and '--entwurf' not in sys.argv:
    errors.extend(f"{t}: nicht geprüft (PRUEFUNG.md), vorab nur mit --entwurf" for t in offen)

for e in errors: print('FEHLER', e)
for h in dict.fromkeys(hinweise): print('HINWEIS', h)
if '-a' in sys.argv: print('\n'.join(ambiguous))
for d in dialoge: print(d['daten']['id'], len(d['daten']['nodes']), 'Knoten,', d['turns'], 'Antworten,', d['woerter'], 'Wörter,', len(d['aussen']), 'Wörter außerhalb der Liste,', len(d['graph']), 'Zustände')
print(len(texts),'Texte,', total,'Wörter,', len(gesehen_je.get('a1.1', ())), 'Grundformen in A1.1,', len(errors),'Fehler')
if not errors:
    old = json.load(open('../data/texts.json', encoding='utf-8'))
    os.makedirs('../data/texts', exist_ok=True)
    for f in glob.glob('../data/texts/a1.1-*.json'):
        if os.path.basename(f)[:-5] not in stand or os.path.basename(f)[:-5] in geheime_ids: os.remove(f)
    index, geheim = [], []
    for x in texts:
        roh = json.dumps(x, ensure_ascii=False, separators=(',',':'))
        if x['id'] not in geheime_ids: open(f"../data/texts/{x['id']}.json",'w',encoding='utf-8').write(roh)
        toks = [t for b in x['blocks'] for t in b['tokens']]
        (geheim if x['id'] in geheime_ids else index).append({**{k:v for k,v in x.items() if k not in ('blocks','idioms','questions','lemmas','exercises')},
            'v':hashlib.sha256(roh.encode()).hexdigest()[:10],
            **({'hidden':True} if x['level'] in VERBORGEN else {}),
            'words':sum(isinstance(t,dict) for t in toks), 'chars':sum(len(t if isinstance(t,str) else t['t']) for t in toks),
            **({'exercises':len(x['exercises'])} if x.get('exercises') else {}),
            'chapters':sum(b['type']=='h' for b in x['blocks']),
            'keys':sorted({t['k'] for t in toks if isinstance(t,dict)})})
        if x['id'] in geheime_ids: geheim[-1] = {'meta':geheim[-1], 'text':x}
    os.makedirs('../data/dialoge', exist_ok=True)
    for f in glob.glob('../data/dialoge/d-a1.1-*.json'):
        if os.path.basename(f)[:-5] not in stand: os.remove(f)
    dindex = []
    for d in dialoge:
        x = d['daten']
        roh = json.dumps(x, ensure_ascii=False, separators=(',',':'))
        open(f"../data/dialoge/{x['id']}.json",'w',encoding='utf-8').write(roh)
        dindex.append({**{k:x[k] for k in ('id','level','step','title','titleDe','desc','tags')}, 'role':x['partner']['role'],
                       **({'hidden':True} if x['level'] in VERBORGEN else {}),
                       'v':hashlib.sha256(roh.encode()).hexdigest()[:10], 'turns':d['turns'], 'ends':d['ends'], 'keys':d['keys']})
    dindex += [t for t in old.get('dialogs', []) if not t['id'].startswith('d-a1.1-')]
    andere = [t for t in old['texts'] if not t['id'].startswith('a1.1-')]
    json.dump({**old,'texts':index+andere,'dialogs':dindex}, open('../data/texts.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
    # Ohne privaten Ordner bleibt die verschlüsselte Datei, wie sie ist
    if geheim:
        k = '../data/woerterbuch-korrekturen.json'
        fix = json.load(open(k, encoding='utf-8')) if os.path.exists(k) else {}
        keys = sorted({k for g in geheim for k in g['meta']['keys'] if not k.endswith('|NUM')})
        schloss.versiegeln({'texts':geheim, 'dict':{k:{**woerterbucheintrag(k)[0], **fix.get(k, {})} for k in keys}})
sys.exit(bool(errors))
