#!/usr/bin/env python3
"""Setzt die VERSION in sw.js aus dem Inhalt der App-Dateien. Nach jeder Änderung an der App ausführen."""
import hashlib, re
from pathlib import Path
W = Path(__file__).resolve().parent.parent
h = hashlib.sha256()
for f in sorted([W/'index.html', W/'app.css', W/'manifest.webmanifest', *W.glob('js/*.js'), *W.glob('fonts/*'), *W.glob('icons/*')]):
    h.update(f.name.encode()); h.update(f.read_bytes())
sw = W/'sw.js'
s = re.sub(r"const VERSION = '[^']*'", f"const VERSION = '{h.hexdigest()[:10]}'", sw.read_text(encoding='utf-8'))
sw.write_text(s, encoding='utf-8')
print(re.search(r"const VERSION = .*", s)[0])
