#!/usr/bin/env python3
"""Verschlüsselt geschützte Artikel nach data/geschuetzt.bin (AES-256-GCM, Schlüssel per PBKDF2 aus dem Passcode).
Passcode und Klartext liegen nur im privaten Ordner (GESCHUETZT.md), nie im Repository.

  python3 tools/schloss.py --neu      erzeugt einen Passcode und ein leeres Schloss
  python3 tools/schloss.py --wechsel  verschlüsselt mit dem jetzigen Inhalt von passcode.txt neu
                                      (danach build/build.py ausführen)
Inhalte verschlüsselt build/build.py selbst."""
import base64, hashlib, json, os, secrets, sys
from pathlib import Path
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

W = Path(__file__).resolve().parent.parent
PRIV = Path(os.environ.get('LESELERN_GESCHUETZT', '/mnt/project-files/leselernapp/geschuetzt/'))
INDEX, BLOB = W/'data/texts.json', W/'data/geschuetzt.bin'
ITER = 600_000
ZEICHEN = 'abcdefghjkmnpqrstuvwxyz23456789'  # ohne verwechselbare i, l, o, 0, 1
PROBE = b'chytay'
b64 = lambda b: base64.b64encode(b).decode()

def passcode():
    # wie in js/schloss.js: Groß- und Kleinschreibung, Leerzeichen und Bindestriche zählen nicht
    return ''.join((PRIV/'passcode.txt').read_text(encoding='utf-8').lower().split()).replace('-', '')

def zu(aes, klar):
    iv = secrets.token_bytes(12)
    return iv + aes.encrypt(iv, klar, None)

def auf(aes, geheim):
    return aes.decrypt(geheim[:12], geheim[12:], None)

def versiegeln(inhalt, wechsel=False):
    """Schreibt inhalt verschlüsselt; unveränderter Inhalt lässt die Dateien unberührt."""
    index = json.loads(INDEX.read_text(encoding='utf-8'))
    s = None if wechsel else index.get('schutz')
    salt = base64.b64decode(s['salt']) if s else secrets.token_bytes(16)
    aes = AESGCM(hashlib.pbkdf2_hmac('sha256', passcode().encode(), salt, s['iter'] if s else ITER, 32))
    klar = json.dumps(inhalt, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    if s:
        try: auf(aes, base64.b64decode(s['probe']))
        except InvalidTag: sys.exit('passcode.txt passt nicht zum Schloss. Gewollter Wechsel: tools/schloss.py --wechsel')
        if BLOB.exists() and auf(aes, BLOB.read_bytes()) == klar: return
    BLOB.write_bytes(zu(aes, klar))
    index['schutz'] = {'salt': b64(salt), 'iter': s['iter'] if s else ITER,
                       'probe': s['probe'] if s else b64(zu(aes, PROBE)), 'v': hashlib.sha256(BLOB.read_bytes()).hexdigest()[:10]}
    INDEX.write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

if __name__ == '__main__':
    if '--neu' in sys.argv:
        datei = PRIV/'passcode.txt'
        if datei.exists() or 'schutz' in json.loads(INDEX.read_text(encoding='utf-8')): sys.exit('Es gibt schon einen Passcode.')
        PRIV.mkdir(parents=True, exist_ok=True)
        datei.write_text('-'.join(''.join(secrets.choice(ZEICHEN) for _ in range(4)) for _ in range(4)) + '\n', encoding='utf-8')
    elif '--wechsel' not in sys.argv:
        sys.exit(__doc__)
    versiegeln({'texts': [], 'dict': {}}, wechsel=True)
    print('Schloss geschrieben.')
