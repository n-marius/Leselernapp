# Читай – Ukrainisch lesen

PWA ohne Build-Schritt. Datenformat: `FORMAT.md`, Inhaltsvorgaben: `STUFEN.md`, simulierte Gespräche: `DIALOGE.md`. Grammatiksammlung: `js/grammatik.js`. Passcode und geschützte Artikel: `GESCHUETZT.md`.

## Veröffentlichen (einmalig, GitHub Pages)
1. https://github.com/n-marius/Leselernapp/settings/pages öffnen.
2. Unter „Build and deployment“ bei *Source* „Deploy from a branch“ wählen.
3. Bei *Branch* `main` und Ordner `/ (root)` wählen, „Save“.
4. Nach ein bis zwei Minuten läuft die App unter https://n-marius.github.io/Leselernapp/

## Auf iPhone und iPad installieren
1. Die Adresse in **Safari** öffnen.
2. Teilen-Symbol (Quadrat mit Pfeil) antippen, „Zum Home-Bildschirm“, „Hinzufügen“.
3. Die App einmal über das neue Symbol mit Internet öffnen. Danach funktioniert sie offline.

## iPhone und iPad synchronisieren (GitHub-Gist)
Schlüssel einmal anlegen:
1. In der App auf „Synchronisieren und sichern“ (Regler-Symbol oben rechts in der Bibliothek), dort „Schlüssel bei GitHub erstellen“ antippen und bei GitHub anmelden.
2. Prüfen: *Expiration* „No expiration“ (oder ein Datum, dann muss der Schlüssel später erneuert werden), *Repository access* „Public repositories“, unter *Permissions* → *Account* nur „Gists: Read and write“.
3. „Generate token“ antippen und den Schlüssel (`github_pat_…`) kopieren. GitHub zeigt ihn nur einmal, daher in der Passwörter-App ablegen.

Auf iPhone und iPad jeweils in der App: Regler-Symbol, Schlüssel einfügen, „Verbinden“. Den Gist legt das erste Gerät an, das zweite findet ihn selbst.
Danach läuft der Abgleich beim Öffnen und kurz nach Änderungen. Je Eintrag gilt der jüngere Stand; Änderungen beider Geräte bleiben erhalten.

Der Schlüssel steht nur im Speicher des Geräts, nie im Repository. Widerrufen: https://github.com/settings/personal-access-tokens
Der Gist ist geheim, also nicht gelistet, aber für jeden lesbar, der seine Adresse kennt. Er enthält nur Wortliste und Lesestand.
Ohne Schlüssel geht es weiter von Hand über „Sichern“ und „Einlesen“.

Für die Vorlesefunktion muss ggf. eine ukrainische Stimme geladen sein:
Einstellungen → Bedienungshilfen → Vorlesen & Sprechen (bzw. „Gesprochene Inhalte“) → Stimmen → Ukrainisch.

## Nach Änderungen an der App
`python3 tools/version.py` ausführen, sonst behalten die Geräte die alte Fassung. Für Texte und Wortdaten ist das nicht nötig.
