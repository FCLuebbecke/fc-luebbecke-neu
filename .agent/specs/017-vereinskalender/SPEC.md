---
modules: inhalte, seiten, mcp, infra
station: Doing
ready: true
branch: spec/017-vereinskalender
needs_human: true
angelegt: 2026-12-06
---

# Vereinskalender: Jahresplanung auf /termine, gepflegt per Private AI

## Why

Der Verein plant das Jahr im Voraus: Weihnachtsfeier, Saisonabschluss,
Aufräumaktion, Versammlungen, Turniere. Bisher steht das nirgends auf der
Webseite. Die Komponente `Termine.astro` gibt es zwar, sie enthält aber nur
Platzhalter und ist auf keiner Seite eingebaut. Die Termine sollen, wie die
Beiträge (Spec 007/013), im Chat über Private AI gepflegt werden, ohne Code
und ohne Studio.

## What

Im Umfang:
- **Neue Sammlung `termine`** (`src/content/termine/*.json`, eine Datei pro
  Termin) mit diesen Feldern: `titel`, `datum` (JJJJ-MM-TT), optional
  `bis` (Enddatum bei mehrtägigen Terminen), optional `uhrzeit` (z. B.
  „19:00“ oder „ab 11:00“), `ort`, `sparte` (fussball · badminton · darts ·
  verein), optional `beschreibung` (kurz, ≤ 300 Zeichen), optional `link`.
  Die Regeln stehen in `src/content/schemas.mjs`, damit Build und MCP-Server
  dieselben nutzen.
- **Neue Seite `/termine`** („Termine & Jahresplanung“): alle kommenden
  Termine als Liste, nach Monat gruppiert (Monatsüberschrift, Datumsblock,
  Titel, Sparten-Etikett, Ort · Uhrzeit, ggf. Beschreibung), im Stil des
  bestehenden `Termine.astro`. Vergangene Termine fallen automatisch weg. Ohne
  Termine erscheint ein freundlicher Hinweis.
- **Startseite:** Block „Nächste Termine“ (claude.md Abschnitt 6.5) mit den
  nächsten 4 Terminen aus derselben Sammlung und „Alle Termine →“. Die
  Platzhalter in `Termine.astro` entfallen. Ohne kommende Termine wird der
  Block nicht angezeigt.
- **Kalender-Abo:** `/termine.ics` (iCalendar, statisch erzeugt) mit allen
  Terminen, auch vergangenen (Decision 7). Auf `/termine` steht ein Link „Kalender abonnieren“
  (`webcal://`) und daneben „.ics herunterladen“.
- **Einzelne Termine in den Kalender** (Ergänzung 2026-12-06): an jedem
  Termin auf `/termine` ein Knopf „In Kalender“ (`/termine/<id>.ics`, nur
  dieser Termin) und ein Link „Google Kalender ↗“ (fertig ausgefüllt). Oben
  zusätzlich „In Google Kalender abonnieren ↗“ für Android; die
  Gesamtdatei bleibt als Textlink erreichbar.
- **Navigation:** „Termine“ im Untermenü „Verein“ (neben Aktuelles,
  100 Jahre) und im Footer.
- **Pflege per Private AI:** `termine` kommt in `SAMMLUNGEN`, damit die
  vorhandenen Inhalts-Werkzeuge des MCP-Servers die Sammlung lesen,
  anlegen, ändern und löschen können. Die Anleitung des Servers bekommt einen
  Absatz zu Terminen (Fakten erfragen, Datum prüfen, Vorschlag zeigen, nach
  „ok“ speichern). Änderungen laufen wie bisher über die Vorschau
  (`preview`) und gehen mit „veröffentlichen“ live.
- `INHALTE.md` beschreibt die neue Sammlung.

Nicht im Umfang:
- Fußball-Spiele: die kommen live von fußball.de (`/fussball/spielplan`)
  und werden nicht doppelt gepflegt.
- Interne bzw. nur für Mitglieder sichtbare Termine, Login (Decision 3).
- Monatsraster / Kalenderblatt-Ansicht (Decision 2).
- Wiederkehrende Termine (z. B. jeden Mittwoch Training): Trainingszeiten
  stehen auf den Sparten-Seiten.
- Archiv vergangener Termine.

## Acceptance

- Wenn in `src/content/termine/` ein Termin mit fehlendem Titel oder
  falschem Datum liegt, dann bricht der Build mit verständlicher Meldung ab.
- Wenn `/termine` geöffnet wird, dann stehen alle Termine ab heute
  aufsteigend nach Datum, nach Monat gruppiert. Termine von gestern sind
  nicht mehr dabei (nach dem nächsten Build).
- Wenn die Startseite lädt und es kommende Termine gibt, dann zeigt
  „Nächste Termine“ höchstens 4 davon und verlinkt auf `/termine`. Gibt es
  keine, fehlt der Block.
- Wenn `/termine.ics` abgerufen wird, dann ist das ein gültiger iCalendar
  (Content-Type `text/calendar`), den iPhone- und Google-Kalender
  abonnieren können. Ganztägige Termine bleiben ganztägig, Termine mit
  Uhrzeit beginnen zur richtigen Zeit (Europe/Berlin).
- Wenn Private AI gebeten wird „Trag die Weihnachtsfeier am 18.12. um
  19 Uhr im Vereinsheim ein“, dann legt es nach Bestätigung einen Termin
  an, der in der Vorschau unter `/termine` erscheint.
- Wenn ein Termin per Private AI verschoben oder gelöscht wird, dann ist
  das nach dem Veröffentlichen auf der Seite und im Abo sichtbar.
- Mobil: Termine stapeln, Datumsblock bleibt lesbar, Tippflächen ≥ 44 px.

## Decisions

1. 2026-12-06 – Eigene Seite `/termine` plus Startseiten-Block aus
   denselben Daten (Wunsch im Chat).
2. 2026-12-06 – Liste nach Monaten statt Monatsraster (Wunsch im Chat):
   funktioniert auf dem Handy, passt zum vorhandenen Termine-Design, wenig
   Pflege.
3. 2026-12-06 – Alle Termine sind öffentlich, kein Feld „intern“ (Wunsch
   im Chat).
4. 2026-12-06 – Kalender-Abo als statische `.ics`-Datei (Wunsch im Chat).
   Sie wird bei jedem Build neu erzeugt, damit aktualisiert sie sich mit
   jedem Veröffentlichen. Es kommen keine externen Dienste dazu und damit
   auch nichts für die Datenschutzerklärung.
5. 2026-12-06 – Pflege über die vorhandenen generischen Inhalts-Werkzeuge
   plus Anleitungstext, keine eigenen `termine_*`-Werkzeuge. Termine haben
   keine Bilder, also fehlt der Sonderfall, der bei News eigene Werkzeuge
   nötig gemacht hat. Falls Private AI damit holpert, bekommt diese Spec
   dafür einen eigenen Task.
6. 2026-12-06 – „Termine“ ins Untermenü „Verein“ statt eines eigenen
   Hauptpunkts: der Header wurde gerade entschlackt (Spec 016).
7. 2026-12-06 – Das Abo enthält alle Termine, nicht nur kommende: sonst
   würden vergangene Termine beim nächsten Abruf aus den abonnierten
   Kalendern verschwinden. Die Webseite zeigt nur kommende.
8. 2026-12-06 – „Vergangen“ wird beim Build berechnet (Europe/Berlin), kein
   JavaScript. Der vorhandene tägliche Rebuild (04:00 UTC,
   `.github/workflows/daily-rebuild.yml`) räumt jeden Morgen auf.
9. 2026-12-06 – Die Datei-ID eines Termins ist Datum + Titel (z. B.
   `2026-12-18-weihnachtsfeier`), damit die Weihnachtsfeier jedes Jahr eine
   eigene ID hat. Die ID ist die UID im Abo und bleibt beim Verschieben gleich.
10. 2026-12-06 – Uhrzeit ohne Ende gilt im Abo als 2 Stunden; ohne Uhrzeit
    ist der Termin ganztägig. Erlaubte Formen: „19:00“, „ab 11:00“,
    „10:00–14:00“.
11. 2026-12-06 – Startseiten-Block auf weißem Grund statt hellgrün: direkt
    darüber liegt das hellgrüne Instagram-Raster, sonst verschwimmen beide.
13. 2026-12-06 – Einzeltermine und Google (Wunsch im Chat): `webcal://`
    funktioniert auf Android meist nicht, Google Kalender importiert dort
    keine .ics-Links. Deshalb je Termin ein Google-Link
    (`calendar/render?action=TEMPLATE`) und für das Abo
    `calendar/r?cid=webcal://…`. Reine Links, Google wird erst beim Antippen
    kontaktiert – kein Consent nötig. Nur auf `/termine`, die Startseite
    bleibt kompakt.
14. 2026-12-06 – Kalender-Erzeugung nach `src/lib/kalender.ts` (Abo und
    Einzeltermine teilen sie). Termine mit Uhrzeit ohne Ende bekommen jetzt
    ein festes DTEND (+2 h, spätestens 23:59) statt DURATION, damit .ics und
    Google-Link dieselbe Zeit zeigen. DESCRIPTION enthält immer den Link auf
    `/termine`.
12. 2026-12-06 – Modul `infra` ergänzt (nur `INHALTE.md`). Überschneidung
    mit 014/015 (Doing, `seiten`/`inhalte`): neue Dateien, nur `Header.astro`,
    `Footer.astro`, `index.astro`, `schemas.mjs`, `content.config.ts` und
    `lib/inhalte.ts` werden je um wenige Zeilen ergänzt.

## Tasks

- [x] Schema `termine` in `src/content/schemas.mjs`, Sammlung in
      `src/content.config.ts`, `SAMMLUNGEN` ergänzen
- [x] Hilfsfunktion „kommende Termine“ (sortiert, ab heute in
      Europe/Berlin, mehrtägige bis `bis`) in `src/lib/`
  - `getTermine`, `terminDatum`, `terminZeitraum`, `terminUhrzeit` in `src/lib/inhalte.ts`
- [x] Beispieltermine anlegen (Weihnachtsfeier, Saisonabschluss/Aufräumen
      o. ä.) – vor dem Livegang mit echten Daten ersetzen oder löschen
  - Weihnachtsfeier 18.12.2026, JHV 12.03.2027, Pfingstturnier Jugend
    15.–16.05.2027, Saisonabschluss & Aufräumaktion 26.06.2027 – Daten und
    Orte sind Annahmen
- [x] `Termine.astro` auf echte Daten umstellen (Platzhalter raus, Limit,
      „Alle Termine →“), in die Startseite einbauen
  - Zeile als eigene Komponente `TerminEintrag.astro` (Startseite + /termine)
- [x] Seite `src/pages/termine.astro` mit Monatsgruppen und Abo-Links
- [x] `src/pages/termine.ics.ts` (iCalendar, UID stabil je Termin-ID,
      Zeitzone Europe/Berlin)
- [x] Header (Untermenü „Verein“, aktiv auf `/termine`) und Footer
- [x] MCP: Anleitung um Termine ergänzen, Tests in `mcp/test` für Anlegen
      und Prüfung eines Termins
  - `pruefeDaten` prüft jetzt auch Regeln mit Zusatzprüfung (`refine`)
  - `entwurf_anlegen` bildet die Termin-ID aus Datum + Titel;
    `inhalt_suchen` zeigt Titel und Datum
- [x] `INHALTE.md` ergänzen
- [x] Build, Tests, Prüfung auf Handy-Breite; `.ics` in einem Validator
      und im Kalender auf macOS prüfen
  - Validator: Python `icalendar`; Import in den macOS-Kalender bleibt für die Abnahme (R3)
- [x] Datumsblock: doppelter Punkt „18.12..“ behoben (added)
- [x] Startseiten-Block auf weißen Grund (added, Decision 11)
- [x] Einzeltermine: `/termine/<id>.ics`, Knopf „In Kalender“,
      Google-Kalender-Link je Termin, Google-Abo-Link (added, Decision 13)
- [x] Kalender-Erzeugung nach `src/lib/kalender.ts` (added, Decision 14)

## Verification

- `npm run test:mcp`: 26/26 grün, davon 2 neu (Termine anlegen → ID
  `2027-02-06-gruenkohlessen`, suchen, verschieben, Uhrzeit entfernen,
  löschen; Regeln: Datumsformat, Uhrzeitformat, `bis` vor `datum`,
  unbekanntes Feld, `schema_lesen`).
- `npm run build`: 18 Seiten, `dist/termine/index.html` und
  `dist/termine.ics`.
- Kaputter Termin (`titel` leer, `datum` 2026-13-01) → Build bricht mit
  `InvalidContentEntryDataError` und beiden Feldmeldungen ab.
- Termin von gestern (05.12.) fehlt auf `/termine`, steht aber im `.ics`;
  Termin von heute (06.12.) steht auf `/termine`. Testdateien wieder entfernt.
- `.ics`: nur CRLF, Zeilen ≤ 75 Bytes; mit Python `icalendar` eingelesen:
  Weihnachtsfeier 18.12. 19:00 +01:00, Saisonabschluss 26.06. 10:00 +02:00
  (Sommerzeit korrekt), Pfingstturnier ganztägig 15.–17.05. (exklusiv),
  Kalendername „FC Lübbecke – Termine“. `astro preview` liefert
  `Content-Type: text/calendar`.
- Screenshots (headless Chrome) von `/termine` bei 1280 px und 500 px
  (Burger-Menü, Karten gestapelt, Uhrzeit in der Meta-Zeile) und von der
  Startseite (Block nach Instagram, 4 Termine, „Alle Termine →“).
  „Verein“ ist auf `/termine` als aktiv unterstrichen.
- Ergänzung Einzeltermine: Build erzeugt `dist/termine/<id>.ics` je
  kommendem Termin (3); alle mit Python `icalendar` gelesen (ganztägig,
  Hallenturnier 20.–22.02. exklusiv, ohne Kalendername). Testtermin
  „Test, mit; Komma“ 22:30 → Ende 23:59 +02:00, Google-Link mit
  `dates=20270703T223000/20270703T235900&ctz=Europe/Berlin`, Komma und
  Semikolon korrekt maskiert; Testdatei entfernt. Google-Abo-Link:
  `calendar/r?cid=webcal%3A%2F%2Fwww.fcluebbecke.de%2Ftermine.ics`.
  Dev-Server liefert `.ics` als `text/calendar`. Screenshot 500 px: Knopf
  „＋ In Kalender“ (44 px) und „Google Kalender ↗“ nebeneinander.
  `npm run test:mcp` 26/26.

## Review

Build: Vercel-Vorschau des Branches `spec/017-vereinskalender`
Not part of this acceptance: echte Termine eintragen (die vier Beispiele
vor dem Livegang ersetzen oder löschen)

### R1 · Seite und Startseite
- Given: die Vercel-Vorschau des Branches auf dem Handy
- When: du die Startseite bis „Nächste Termine“ scrollst und „Alle Termine →“ tippst
- Then: die Startseite zeigt bis zu 4 Termine, `/termine` alle nach Monat gruppiert; unter „Verein“ im Menü steht „Termine“
- [ ] ok

### R2 · Kalender abonnieren
- Given: `/termine` in der Vorschau auf dem iPhone (oder `.ics herunterladen` am Mac)
- When: du „Kalender abonnieren“ tippst und das Abo bestätigst
- Then: der Kalender „FC Lübbecke – Termine“ zeigt die Weihnachtsfeier am 18.12. um 19 Uhr und das Pfingstturnier ganztägig über zwei Tage
- [ ] ok

Hinweis: Der Abo-Link zeigt immer auf www.fcluebbecke.de. Vor dem Livegang
gibt es dort noch keine Datei – zum Testen in der Vorschau
„.ics herunterladen“ nehmen und öffnen.

### R4 · Einzelnen Termin übernehmen (Handy)
- Given: `/termine` live auf iPhone und auf einem Android-Handy
- When: du bei einem Termin „In Kalender“ (iPhone) bzw. „Google Kalender ↗“ (Android) tippst
- Then: der Termin erscheint mit Titel, Datum, Ort im eigenen Kalender; auf Android legt „In Google Kalender abonnieren“ das Abo an
- [ ] ok

### R3 · Termin per Private AI anlegen
- Given: Private AI ist mit dem MCP-Server verbunden (nach dem Livegang, der Server läuft auf main)
- When: du schreibst „Trag die Weihnachtsfeier am 18.12. um 19 Uhr im Vereinsheim ein“ (bzw. einen neuen Termin) und bestätigst
- Then: Private AI nennt Wochentag und Datum, legt den Termin an, er erscheint in der Vorschau unter /termine und nach „veröffentlichen“ live
- [ ] ok

## Questions
