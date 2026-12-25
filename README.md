# Karteikarten

Vokabel-App für das iPhone als Web-App. Sie läuft offline und plant die Wiederholungen mit FSRS-6. Alle Lerndaten bleiben auf dem Gerät, im Repository liegt nur der App-Code.

**App:** https://fritzmlr.github.io/karteikarten/

## Auf dem iPhone einrichten
1. Den Link oben in **Safari** öffnen.
2. Unten auf „Teilen“ und dann „Zum Home-Bildschirm“ tippen.
3. Ab jetzt nur über das neue Symbol öffnen. Safari und die Home-Bildschirm-App haben getrennte Speicher.
4. In der App unten auf „CSV importieren“ tippen und die Vokabel-Datei wählen.
5. Ab und zu unter Einstellungen → „Alles exportieren“ ein Backup in iCloud Drive sichern. Die App erinnert daran.

## Bedienung
- Karte antippen oder „Aufdecken“ wählen, dann bewerten: Nochmal / Schwer / Gut / Leicht. Auf jedem Knopf steht, wann die Karte wiederkommt.
- Wischen nach dem Aufdecken: nach rechts = Gut, nach links = Nochmal.
- Der Rückgängig-Knopf sitzt unten links neben „Aufdecken“.
- Lautsprecher-Knopf neben dem Wort und neben dem Beispielsatz: liest die Aussprache vor. Es nutzt die eingebaute Sprachausgabe des iPhones, offline und kostenlos, standardmäßig mit australischer Stimme. Unter Einstellungen → Aussprache lassen sich Stimme und Tempo wählen und das automatische Vorlesen einschalten.
- Ist alles Fällige erledigt, holt „Weiter üben“ 20 neue Karten oder zieht die nächsten Wiederholungen vor. Das geht beliebig oft.

## Sprachen und Stapel-Bibliothek
- Jeder Stapel hat eine Sprache (🇬🇧 Englisch, 🇪🇸 Spanisch, 🇫🇷 Französisch) und wird mit passender Stimme vorgelesen. Beim Import errät die App die Sprache am Namen oder an Zeichen wie ñ, ¿ und ¡. Unter Einstellungen → Stapel lässt sie sich ändern.
- **Bibliothek:** Das „+“ auf der Startseite zeigt fertige Stapel aus dem Ordner `decks/`, die sich mit einem Tipp laden lassen (zurzeit „Spanisch A1“, 217 Karten). Neue Stapel: CSV in `decks/` legen und in `decks/index.json` eintragen.

## XP, Level, Quests und Abzeichen
- **XP** belohnen echtes Lernen: neue Wörter 12, fällige Wiederholungen 10 (auch „Nochmal“ zählt 4 – Mühe lohnt sich), Rückwärts-Karten +2, Kombo-Zuschlag bis +5. Vorgezogene Karten bringen nur 3 XP, damit sich „Punkte farmen“ nicht lohnt.
- **Level** mit Titeln (Frischling, Backpacker, Farmhand, Irrigator, Roadtripper, … Legende); jedes Level braucht 50 XP mehr als das davor.
- **3 Tages-Quests**, jeden Tag andere (z. B. 15 neue Wörter, 3 Runden mit Pause dazwischen, 10 einmal vergessene Karten richtig). Sind alle geschafft, gibt es eine **Überraschungs-Truhe** (XP oder selten einen Joker).
- **33 Abzeichen** (Statistik), **Rundenbilanz** nach jeder Lernrunde, „+XP“-Anzeige bei jeder Karte.
- Abschaltbar unter Einstellungen → Motivation → „XP, Quests & Abzeichen“.
- Das Backup enthält seit Dezember 2026 auch Serie, Joker, Zieltage und Spielstand.

## Lernrichtung
- Pro Stapel unter Einstellungen → Stapel: **Fremdsprache → Deutsch**, **Deutsch → Fremdsprache** oder **⇄ beide**. Bei „beide“ bekommt jedes Wort eine eigene Rückwärts-Karte mit eigenem Lernstand.
- Beide Richtungen eines Worts kommen nie am selben Tag: Ist eine Richtung heute schon dran gewesen, wartet die andere bis morgen.
- Abgeschaltete Richtungen werden nur pausiert, der Lernstand bleibt erhalten. Bei Rückwärts-Karten sitzt der Lautsprecher auf der Antwort, damit er nichts verrät.

## Tagesziel und Motivation
- **Tagesziel je Sprache** (Standard 🇬🇧 100, 🇪🇸 50; 0 = kein Ziel). Jede Bewertung zählt für die Sprache ihres Stapels, auch Bonus-Karten. Ein Tag zählt für die Serie, wenn alle Ziele erreicht sind; ist nur ein Teil geschafft, ist der Tag in der Wochenleiste halb gefüllt.
- **Startseite:** Ring mit „x von 100“, Begrüßung, wie viele Karten noch fehlen und wie lange das ungefähr dauert. Dazu eine Wochenleiste mit Häkchen für jeden Tag mit erreichtem Ziel.
- **Serie** 🔥: Tage am Stück mit erreichtem Ziel. Ab 18 Uhr warnt die App, wenn die Serie heute noch fehlt.
- **Joker** 🧊: Für 7 Tage am Stück gibt es einen Joker, höchstens 2. Er rettet automatisch einen verpassten Tag. Reichen die Joker für eine Lücke nicht, werden keine verschwendet.
- **Unterwegs:** Fortschrittsbalken zum Tagesziel, Meilensteine (Viertel, Halbzeit, „Nur noch 10!“), Kombo für richtige Antworten in Folge, gelegentliches Lob. Ist ein Stapel vor dem Ziel leer, startet automatisch die nächste Runde.
- **Ziel erreicht:** Konfetti, Ton (abschaltbar), Serie und Joker im Überblick. Neue Tagesrekorde werden gemeldet.
- Optional: Name für die Begrüßung, Zahl am App-Symbol mit den noch fehlenden Karten.

## Persönliche Parameter
Ab 512 Wiederholungen mit mindestens einem Tag Abstand (Grenze wie in py-fsrs) kann die App die 21 FSRS-Parameter an dich anpassen (Einstellungen → Lernplanung, oder Hinweis auf der Startseite). Sie sagt für jede deiner Wiederholungen vorher, ob du die Karte noch wusstest, und optimiert die Parameter (Adam, Grenzen wie in py-fsrs, höchstens 64 Wiederholungen je Karte). Jede 5. Karte wird zurückgehalten und nur zum Prüfen benutzt: Die neuen Werte werden nur übernommen, wenn sie dort besser vorhersagen. Danach wird der Gedächtnisstand aller Karten aus dem Verlauf neu berechnet; geplante Termine bleiben. Alles rechnet auf dem Gerät, nichts wird hochgeladen. „Standardwerte verwenden“ setzt zurück.

## Eselsbrücken und Karten bearbeiten
Nach dem Aufdecken öffnet der Stift oben rechts die Karte: Eselsbrücke notieren oder Tippfehler beheben. Der Lernstand bleibt, wie er ist, und beide Richtungen eines Worts teilen sich den Text. Die Statistik zeigt unter „Deine schwierigsten Wörter“, wo sich eine Eselsbrücke lohnt.

## Verteilung der Termine
Abstände ab 3 Tagen dürfen leicht schwanken (Spielraum wie beim „Fuzz“ von FSRS). Die App wählt darin den Tag mit den wenigsten fälligen Karten. So entstehen keine Berge.

## Reihenfolge der Wiederholungen
Fällige Karten kommen nach FSRS-Empfehlung in der Reihenfolge ihrer Abrufwahrscheinlichkeit: zuerst die, die am ehesten vergessen sind. Das gilt auch beim Vorziehen. Die Statistik zeigt unter „Fällig in den nächsten 14 Tagen“, wie viele Wiederholungen anstehen.

## Hochrechnung (Statistik)
- **🏁 Alle Karten gesehen:** Aus deinem Tempo (neue Karten pro Tag im Schnitt der letzten 7 Tage) rechnet die App aus, in wie vielen Tagen jede Karte mindestens einmal dran war, mit Datum.
- **🌱 Alle gefestigt:** Die App spielt mit FSRS durch, wann jede Karte bei „Gut“ eine Stabilität von 21 Tagen erreicht.
- **Diagramm:** bisheriger Verlauf (durchgezogen), Prognose (gestrichelt), Steigungsdreieck mit deinem Tempo, Zielmarken. Dazu: „Mit 10 neuen Karten mehr pro Tag: x Tage früher“.
- Auf der Startseite steht kurz, wie viele Tage du noch durchziehen musst.

## Lernrunden und Lernhilfen
- **Lernrunden:** Nach 20 Karten (einstellbar, 0 = aus) kommt eine kurze Bilanz mit „Noch eine Runde“ oder „Fertig“, dazu die Wörter, die gleich wiederkommen.
- **Beispielsatz:** Das gelernte Wort ist im Satz unterstrichen (auch bei Beugungen wie „comer“ → „Como“).
- **Lückensatz:** Bei Karten Deutsch → Fremdsprache kann der Beispielsatz mit Lücke als Tipp eingeblendet werden.
- **Schwierige Wörter:** Ab 4× vergessen erscheint der Hinweis, sich eine Eselsbrücke oder einen eigenen Satz zu überlegen.
- **Ruhige Rückmeldung:** Nur wenige Meldungen (Halbzeit, noch 10, Ziele, Abzeichen); Level steht als schmale Zeile in der Ziel-Karte.

## Tests
- `node tests/run-tests.mjs`: Lernlogik (FSRS, Abgleich mit py-fsrs, Optimierer, CSV, XP, Quests); mit `TZ=Australia/Sydney` zusätzlich die Zeitumstellung in NSW.
- Browser-Tests (Playwright, iPhone-Ansicht) prüfen Lernen, Wischen, Import, Backup, Offline-Start, Update ohne Datenverlust, Ziele, Richtungen und Spiel-Elemente. Im Dezember 2026 kam ein unabhängiger Code-Check dazu; seine fünf Funde sind behoben.

## Dateien
- `index.html`: die ganze App (Oberfläche, Logik, Speicher)
- `sw.js`: Service Worker für den Offline-Betrieb
- `manifest.webmanifest`, `icon.svg`, `icon-*.png`: App-Name und Symbol
- `tests/run-tests.mjs`: Tests der Lernlogik (`node tests/run-tests.mjs`)

## Updates
Geänderte Dateien in `main` hochladen. GitHub Pages veröffentlicht sie nach etwa einer Minute. Die App lädt die neue Version im Hintergrund und zeigt sie beim nächsten Start. Bei jedem Update in `sw.js` die Versionsnummer (zurzeit `karteikarten-v19`) erhöhen: Dann holt sich die App die neuen Dateien sicher. Die Lerndaten bleiben dabei erhalten, sie liegen in der Datenbank auf dem Gerät.

## So plant FSRS (Kurzfassung)
- **Abrufwahrscheinlichkeit:** R(t, S) = (1 + F · t / S)^(−w20), mit F = 0,9^(−1/w20) − 1. Nach S Tagen ist R genau 90 %.
- **Nächstes Intervall:** I = S / F · (r^(−1/w20) − 1), mit r = Zielbehaltensrate. Bei 90 % gilt I = S.
- **Start:** S₀ = w[Bewertung−1], D₀ = w4 − e^(w5·(G−1)) + 1.
- **Schwierigkeit:** D' = D − w6·(G−3)·(10−D)/9, danach Rückkehr zum Mittel mit w7. Begrenzt auf 1 bis 10.
- **Richtig erinnert:** S' = S · (1 + e^w8 · (11−D) · S^(−w9) · (e^(w10·(1−R)) − 1) · Schwer-Faktor w15 · Leicht-Bonus w16).
- **Vergessen:** S' = min(w11 · D^(−w12) · ((S+1)^w13 − 1) · e^(w14·(1−R)), S / e^(w17·w18)).
- **Gleicher Tag:** S' = S · e^(w17·(G−3+w18)) · S^(−w19), bei Schwer, Gut und Leicht mindestens S.
- **Lernschritte:** neue Karten 1 Min und 10 Min, vergessene Karten 10 Min.
- **Geprüft:** Die Tests vergleichen 24.000 zufällige Bewertungen mit einer Zeile für Zeile übertragenen Fassung von py-fsrs 6. Alle Ergebnisse sind identisch. Zwei bewusste Unterschiede: Die Knöpfe sind immer Schwer < Gut < Leicht (wie in Anki), und es gibt keine zufällige Streuung der Termine (Fuzzing).
