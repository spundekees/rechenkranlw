# Rechenkran für LearningView

Lernspiel für Grundschulkinder. Am Kran hängt eine Kiste mit einer Rechenaufgabe. Die Kinder fahren den Kran über den Laster mit dem richtigen Ergebnis und setzen die Kiste dort ab.

**Online spielen:** https://digiscreen-mtk.de/rechenkran/
Offline genügt es, `index.html` im Browser zu öffnen. Es braucht keine Installation und kein Internet.

## Was man üben kann
**Einmaleins**
- Mal (·) und/oder Geteilt (:)
- 1er- bis 10er-Reihe, einzeln wählbar und frei kombinierbar

**Plus & Minus**
- Plus und/oder Minus
- Zahlenraum bis 10, bis 20, bis 100 oder bis 1000
- Bis 100 gibt es diese Aufgabenarten (frei kombinierbar):
  - Z ± Z (30 + 40)
  - ZE ± Z (34 + 20)
  - ZE ± E (34 + 5)
  - ZE ± ZE (34 + 25)
- Zehnerübergang: ohne, mit oder beides (bis 20 und bei ZE ± E / ZE ± ZE)
- Bis 1000 gibt es diese Aufgabenarten (frei kombinierbar):
  - H/Z ± H/Z (300 + 400, 250 + 30)
  - HZE ± H (456 + 200)
  - HZE ± Z (456 + 30)
  - HZE ± E (456 + 7)
  - HZE ± ZE (456 + 37)
  - HZE ± HZE (456 + 278)
- Übergang bis 1000 in drei frei kombinierbaren Stufen: ohne, mit Zehnerübergang (456 + 37), mit Hunderterübergang (456 + 78). Eine Aufgabe mit beiden Übergängen zählt als Hunderterübergang.

**Jahreszeiten:** Der Hintergrund passt sich automatisch der Jahreszeit an: Frühling mit Kirschblüten, Sommer mit Vögeln, Herbst mit fallendem Laub, Winter mit Schnee und Schneemann. Eine Auswahl gibt es nicht.

Gewählte Aufgabenarten kommen ungefähr gleich oft dran. Dazu wählt man 12, 20, 32 oder 48 Aufgaben. Die Einstellungen werden im Browser gespeichert.

## Spielablauf
Fünf Laster fahren vor. Vier davon zeigen die Ergebnisse der nächsten 4 Aufgaben, einer ist ein Ablenker. Die Kisten mit den Aufgaben liegen im roten Container links neben dem Kran. Man fährt den leeren Haken über den Container, lässt ihn herunter und zieht eine Kiste heraus. Erst dann sieht man die Aufgabe und bringt die Kiste zum passenden Laster. Jede richtig abgesetzte Kiste bleibt auf ihrem Laster liegen. Erst wenn alle 4 Kisten aufgeladen sind, fahren die Laster ab und neue kommen.

## Bedienung
- **Computer:** mit `←` `→` fahren, mit `↓` oder der Leertaste absetzen.
- **iPad:** mit den Knöpfen unter dem Bild steuern. Man kann auch direkt auf einen Laster tippen, dann fährt der Kran dorthin.

## Hilfen
- Bei einem Fehler wird der falsche Laster ausgegraut und es erscheint ein Rechentipp. Beispiele: „Erst bis 40: 38 + 2, dann noch 3“ oder „Denk an die Malaufgabe: ? · 4 = 28“.
- Nach zwei Fehlern leuchtet der richtige Laster.
- Falsch gelöste Aufgaben kommen später noch einmal dran.
- Am Ende gibt es 1 bis 3 Sterne und den Knopf „Fehler üben“.

## Einbindung in LearningView
Diese Version ist an die [Embed API von LearningView](https://learningview.org/embed-api.php) angebunden. Außerhalb von LearningView funktioniert sie wie die normale Version, nur ohne Datenübertragung.

**Einrichten**
1. `index.html` herunterladen und in LearningView als HTML-Inhalt an eine Aufgabe anhängen.
2. Als Abgabeform der Aufgabe **„keine“** wählen. Sonst stehen Speicherstand und Klassenübersicht nicht zur Verfügung.
3. Im Aufgaben-Editor auf **„Einstellungen“** klicken und die Übung wählen: Einmaleins (Reihen, Mal/Geteilt) oder Plus & Minus (Zahlenraum, Aufgabenarten, Zehnerübergang) sowie die Anzahl der Aufgaben. Außerdem lässt sich festlegen:
   - **🔒 Übung fest:** Die Kinder rechnen genau diese Übung.
   - **🔓 Kinder dürfen ändern:** Die Übung ist voreingestellt, die Kinder können sie anpassen.
   
   Die Einstellungen werden automatisch gespeichert und gelten für diese Aufgabe. So lassen sich z. B. verschiedene Aufgaben für verschiedene Niveaus anlegen.

**Was gespeichert wird**
- Pro Kind jede gespielte Runde: Datum, Übung, Anzahl Aufgaben, Fehler, sofort richtig gelöste Aufgaben, Dauer und die falsch gerechneten Aufgaben.
- Abgebrochene Runden werden ebenfalls gespeichert und als „abgebrochen“ markiert.
- An LearningView gemeldet wird der Anteil der sofort richtig gelösten Aufgaben der letzten Runde. Er erscheint als Prozentwert auf der Aufgabenkachel.

**Übung per Link vorgeben:** Mit `?rows=7,8&ops=mul,div&count=20` in der Adresse startet der Rechenkran direkt mit dieser Übung (Einmaleins, Reihen, Mal/Geteilt, Anzahl 12/20/32/48). Die Kinder können sie dann nicht ändern.

**Ansicht für Lehrpersonen**
- **Einzelne Schülerlösung:** alle Runden des Kindes mit Übung, Fehlern und den falsch gerechneten Aufgaben.
- **Klassenübersicht** (Aufgabe im Kurs ohne ausgewählte Person öffnen): eine Tabelle mit allen Kindern, nämlich Runden, Aufgaben, Fehler, Anteil sofort richtig und die zuletzt gespielte Übung. Ein Tipp auf einen Namen zeigt alle Runden. LearningView fragt beim ersten Mal um Zustimmung, die Klassendaten anzuzeigen.

---

# 1 · 1 Test und Plus-Minus-Test für LearningView (`einmaleins-test.html`)

Ein schlichter Einmaleins-Test mit großen Antwortknöpfen und hohem Kontrast, gedacht auch für Kinder, die schlecht sehen. Die Lehrkraft bekommt eine **Auswertung nach Reihen**.

**Für die Kinder**
- Sehr große Aufgaben und vier große Antwortknöpfe mit dicken Rahmen, ohne Animationen.
- Knöpfe „Dunkel“ (gelb auf schwarz) und „A+ Größer“. Die Wahl wird im Speicherstand gemerkt.
- Bedienbar per Antippen oder mit den Tasten 1–4. Die Aufgaben werden für Bildschirmleser angesagt.
- Keine sichtbare Zeit und kein Zeitdruck. Die Zeit wird nur für die Auswertung gemessen.
- Ein angefangener Test kann später fortgesetzt werden.

**Einstellungen der Lehrkraft** (im Aufgaben-Editor über „Einstellungen“)
- **Testart:** Einmaleins (Mal/Geteilt, Auswertung nach Reihen) **oder** Plus & Minus (Auswertung nach Bereichen).
- Plus & Minus: Bereiche *bis 10 · bis 20 ohne/mit Übergang · ZE ± E ohne/mit Übergang · ZE ± ZE ohne/mit Übergang*, Plus und/oder Minus, 10/5/3 Aufgaben je Bereich. Was als Übergang zählt, ist genau wie im Rechenkran.
- Reihen 1–10, Mal und/oder Geteilt.
- Aufgaben je Reihe: alle 10, 5 zufällige oder 3 zufällige.
- Den Test einmal oder beliebig oft machen lassen.
- Rückmeldung nach jeder Aufgabe (richtig/falsch) oder keine, also als echter Test.
- Das Ergebnis am Ende zeigen oder nicht.

**Auswertung**
- **Einzelne Schülerlösung:** jeder Testdurchgang mit einer Tabelle je Reihe: Mal und Geteilt (richtig/gesamt), Median der Antwortzeit und die Fehler samt Antwort des Kindes (z. B. „7 · 8 → 54“).
- **Klassenübersicht:** Kinder × Reihen als farbige Tabelle (grün ab 90 %, gelb 70–89 %, rot unter 70 %) mit Gesamtwert, Zeit und Datum, dazu eine Zeile „Klasse“ und die häufigsten Fehler in der Klasse. Ein Tipp auf einen Namen öffnet die Einzelauswertung.
- An die Aufgabenkachel wird der Anteil richtiger Antworten gemeldet.

**Ergebnis und Übungsempfehlung für das Kind**
- Am Ende sieht das Kind den Gesamtwert und jede Reihe mit Anzahl und Prozent. Dazu gibt es eine Rückmeldung: grün (ab 90 %) mit Lob, gelb (70–89 %) mit wohlwollendem Lob und dem Hinweis auf kleine Lücken, rot (unter 70 %) mit „Hier musst du noch üben.“
- Über **„Jetzt üben“** zeigt ein Übergabe-Dialog, was das Kind üben soll. Danach startet er den Rechenkran genau mit diesen Reihen und Rechenarten: zuerst die roten Reihen, sonst die gelben, sonst alle gemischt. Abschaltbar in den Einstellungen („Nach dem Test üben“).
- Der Rechenkran wird dafür vom Server der Schule in Deutschland geöffnet (Hetzner): `https://digiscreen-mtk.de/rechenkran/?rows=7,8&ops=mul,div&count=20&from=test`. Die Übung dort wird nicht in LearningView gespeichert. Hochladen: siehe `deploy/LIESMICH.txt`.


📄 **Anleitung für Lehrkräfte (PDF):** [Anleitung-Einmaleins-Test.pdf](Anleitung-Einmaleins-Test.pdf)

Die Einrichtung ist gleich wie beim Rechenkran: Datei an eine Aufgabe anhängen, Abgabeform **„keine“** wählen, dann über „Einstellungen“ den Test festlegen. Direkt geöffnet (ohne LearningView) erscheinen erst die Einstellungen, dann kann man den Test ohne Speichern ausprobieren.

---

## Entwicklung, Qualität und Sicherheit

| Thema | Dokument |
|---|---|
| Architektur und Technologie-Entscheidung | [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md) |
| Logging und Debug-Modus (`?debug=1` oder Strg+Alt+D) | [docs/LOGGING.md](docs/LOGGING.md) |
| Sicherheitsprüfung und OWASP Top 10 | [docs/SICHERHEIT.md](docs/SICHERHEIT.md) |
| Datenschutz (DSGVO) und Löschkonzept | [docs/DATENSCHUTZ.md](docs/DATENSCHUTZ.md) |
| Tests und Prüfbefehle | [docs/TESTS.md](docs/TESTS.md) |
| Projektvorgaben für die Entwicklung | [CLAUDE.md](CLAUDE.md) |

---

# Rechentest – Browser-Version (`rechentest-browser.html`)

Eigenständige Version des Tests **ohne LearningView**: einfach die Datei im Browser öffnen (auch offline). Die
LearningView-Version (`einmaleins-test.html`) bleibt davon unberührt.

- **Erster Start:** Eine erwachsene Person legt eine **PIN** (4–8 Ziffern) fest, trägt die **Vornamen der Kinder** ein und richtet den Test ein (Einmaleins oder Plus & Minus, gleiche Einstellungen wie in LearningView).
- **Kinder:** wählen bei „Wer rechnet?“ ihren Namen und machen den Test – gleiche Darstellung wie in LearningView (große Knöpfe, „Dunkel“, „Größer“, Ergebnis mit Rückmeldung, „Jetzt üben“).
- **Lehrkräfte und Eltern** (Knopf „🔒 Für Erwachsene“, mit PIN): Übersicht aller Kinder, **Auswertung für die Eltern** als Druckansicht (auch „als PDF speichern“), Namen verwalten, Ergebnisse löschen, PIN ändern, alles zurücksetzen.
- **Speicherung:** nur im Browser dieses Geräts (`localStorage`). Andere Geräte sehen die Ergebnisse nicht; wer die Browserdaten löscht, löscht auch die Ergebnisse. In privaten Fenstern speichern manche Browser nichts – die Datei weist dann darauf hin.
- **Pflege:** Die Datei wird mit `python3 scripts/browser-version.py` aus `einmaleins-test.html` erzeugt, damit Aufgaben und Auswertung in beiden Versionen gleich bleiben.
