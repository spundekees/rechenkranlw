# Datenschutz (DSGVO)

> Diese Übersicht ist eine technische Beschreibung als Grundlage für die Schule bzw. den Datenschutzbeauftragten.
> Sie ersetzt keine rechtliche Prüfung.

## Welche Daten wo gespeichert werden

| Daten | Wo | Wer sieht sie | Personenbezug |
|---|---|---|---|
| Speicherstand Rechenkran: je Runde Datum, Übung, Anzahl Aufgaben, Fehler, sofort richtig, Dauer, falsch gerechnete Aufgaben, Sterne | LearningView (`answerData`, pro Kind und Aufgabe) | das Kind selbst, die Lehrkraft | ja, über die Zuordnung in LearningView |
| Speicherstand 1·1-Test: je Durchgang die Aufgaben, die gewählten Antworten, Antwortzeiten, Datum | LearningView (`answerData`) | das Kind selbst, die Lehrkraft | ja, über die Zuordnung in LearningView |
| Ansicht „Dunkel“/„Größer“ (1·1-Test) | im Speicherstand des Kindes | das Kind | ja, kann auf eine Sehbeeinträchtigung hindeuten (siehe unten) |
| Einstellungen der Lehrkraft | LearningView (`appTemplate`, pro Aufgabe) | alle in der Aufgabe | nein |
| Ergebnis in Prozent | LearningView (Aufgabenkachel) | Kind, Lehrkraft | ja |
| Einstellungen (Reihen, Ton) bei Nutzung **ohne** LearningView | `localStorage` des Geräts | nur auf diesem Gerät | nein |
| Namen und IDs der Kinder | **nur in LearningView**. Die Anwendungen erhalten sie in der Klassenübersicht nach Zustimmung der Lehrkraft, zeigen sie an und **speichern sie nicht** | Lehrkraft | ja |

**Datensparsamkeit:** In den Speicherständen stehen keine Namen und keine IDs. Die Logs enthalten keine
personenbezogenen Daten (siehe [LOGGING.md](LOGGING.md)).

## Weitergabe an Dritte

| Dienst | Wann | Welche Daten |
|---|---|---|
| **LearningView** (PH Schwyz) | immer in LearningView | alle Speicherstände; Verantwortung und Vertrag wie bei der übrigen Nutzung von LearningView |
| **Hetzner** (Webserver `digiscreen-mtk.de`, Deutschland) | wenn ein Kind im 1·1-Test auf **„Jetzt üben“** tippt bzw. den Rechenkran unter `https://digiscreen-mtk.de/rechenkran/` öffnet | Beim Laden der Seite übermittelt der Browser technisch die **IP-Adresse** und Browserdaten an den Webserver. Es werden **keine** Ergebnisse oder Namen übertragen; die Adresse enthält nur die zu übenden Reihen (z. B. `?rows=7,8&ops=mul`). Die Seite lädt nichts von anderen Servern und gibt keine Herkunftsadresse weiter (`deploy/.htaccess`). |
| **GitHub Pages** (GitHub Inc. / Microsoft, USA) | nur noch, wenn jemand die alte Adresse `spundekees.github.io/rechenkranlw` direkt aufruft. Der 1·1-Test verweist seit Dezember 2026 nicht mehr dorthin. | IP-Adresse und Browserdaten an GitHub. Empfehlung: GitHub Pages für dieses Repo abschalten, sobald der Hetzner-Server läuft. |

🗓️ **Umzug (Dezember 2026):** „Jetzt üben“ führt auf den **Hetzner-Server** `https://digiscreen-mtk.de/rechenkran/`
(Deutschland, keine Übermittlung in ein Drittland). Voraussetzungen, die die Schule sicherstellen muss:
1. **Auftragsverarbeitungsvertrag (AVV)** mit Hetzner (Art. 28 DSGVO).
2. **Server-Logs:** IP-Adressen kürzen bzw. kurze Löschfrist (z. B. 7 Tage) einstellen.
3. **HTTPS** aktivieren und erzwingen.
4. Eintrag im Verarbeitungsverzeichnis der Schule.

Wer ganz ohne Webserver auskommen will, wählt in den Einstellungen des 1·1-Tests **„Nach dem Test üben: nicht
anbieten“** oder lädt den Rechenkran zusätzlich als eigene Aufgabe in LearningView hoch.

## Löschkonzept

| Daten | Löschung |
|---|---|
| Speicherstände in LearningView | über LearningView (Löschen der Aufgabe bzw. des Kurses, Löschfristen von LearningView). Die Anwendungen speichern nichts außerhalb von LearningView. |
| Begrenzung innerhalb des Speicherstands | Rechenkran: ältere Runden werden entfernt, wenn der Speicher (1 MiB) knapp wird. 1·1-Test: höchstens 200 Durchgänge werden ausgewertet. |
| `localStorage` (nur ohne LearningView) | Browserdaten des Geräts löschen. Enthält nur Einstellungen. |
| Logs | nur im Arbeitsspeicher des Browsers; weg beim Schließen. Heruntergeladene Log-Dateien löscht, wer sie gespeichert hat. |
| Webserver-Logs Hetzner (IP-Adressen) | Löschfrist bzw. IP-Kürzung im Hetzner-Panel einstellen (siehe oben). |
| GitHub-Server-Logs (IP-Adressen) | liegen bei GitHub; Löschung nach deren Richtlinien, nicht durch die Schule steuerbar. |

## Besondere Kategorien (Art. 9 DSGVO)

Die Wahl von „Dunkel“/„Größer“ im 1·1-Test kann Rückschlüsse auf eine **Sehbeeinträchtigung** zulassen
(Gesundheitsdaten). Gespeichert wird sie nur im Speicherstand des Kindes in LearningView und **nicht** in der
Auswertung angezeigt. Soll auch das vermieden werden, kann die Speicherung dieser Ansicht entfernt werden
(dann muss das Kind sie bei jedem Öffnen neu wählen).

## Browser-Version (`rechentest-browser.html`)

| Daten | Wo | Wer sieht sie |
|---|---|---|
| Vornamen der Kinder, Einstellungen, Testergebnisse (Aufgaben, Antworten, Antwortzeiten), Ansicht „Dunkel/Größer“ | `localStorage` dieses Browsers auf diesem Gerät | alle, die das Gerät benutzen; Auswertung in der App nur mit PIN |
| PIN | nur als Hash (PBKDF2-SHA-256, 600.000 Durchläufe, Zufalls-Salt) | – |

- Es werden **keine Daten übertragen** (keine Server, keine Analyse). Ausnahme wie in LearningView: „Jetzt üben“ öffnet den Rechenkran auf `digiscreen-mtk.de` (IP-Adresse an den Webserver, keine Namen/Ergebnisse).
- **Datensparsamkeit:** Vornamen genügen; Speicherung nur so lange wie nötig.
- **Löschkonzept:** In der App unter „Kinder“ (Ergebnisse eines Kindes / Kind entfernen) und „PIN & Daten“ (alle Ergebnisse löschen, alles zurücksetzen); außerdem durch Löschen der Browserdaten.
- **Hinweis:** Die PIN schützt vor versehentlichem Zugriff durch Kinder. Wer Zugriff auf das Gerät und die Entwicklerwerkzeuge des Browsers hat, kann die Daten im `localStorage` lesen. Auf gemeinsam genutzten Geräten deshalb nur Vornamen verwenden und Ergebnisse nach der Auswertung löschen.
