/**
 * Kalender-Export der Termine (Spec 017): iCalendar (RFC 5545) für das Abo
 * /termine.ics und für einzelne Termine /termine/<id>.ics, dazu Links zu
 * Google Kalender (einzelner Termin, Abo) für Android-Handys.
 */
import { SPARTEN_NAMEN, type Termin } from "./inhalte";

const SITE = "https://www.fcluebbecke.de";

/** Termine mit Uhrzeit ohne Ende dauern im Kalender so lange (Stunden). */
const STANDARD_STUNDEN = 2;

/** Text nach RFC 5545 maskieren. */
const maskiere = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Zeilen auf 75 Bytes falten (Folgezeilen beginnen mit Leerzeichen). */
function falte(zeile: string): string {
  const bytes = new TextEncoder();
  const teile: string[] = [];
  let aktuell = "";
  for (const zeichen of zeile) {
    const grenze = teile.length === 0 ? 75 : 74;
    if (bytes.encode(aktuell + zeichen).length > grenze) {
      teile.push(aktuell);
      aktuell = zeichen;
    } else aktuell += zeichen;
  }
  teile.push(aktuell);
  return teile.join("\r\n ");
}

const datumWert = (iso: string) => iso.replace(/-/g, "");

/** Tag nach `iso` (das Ende ganztägiger Termine ist exklusiv). */
function naechsterTag(iso: string): string {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** „19:00“, „ab 11:00“, „10:00–14:00“ → Beginn und ggf. Ende als „HHMM00“. */
function zeiten(uhrzeit: string): { beginn: string; ende?: string } {
  const [beginn, ende] = uhrzeit
    .replace(/^ab /, "")
    .split(/\s*–\s*/)
    .map((z) => z.padStart(5, "0").replace(":", "") + "00");
  return { beginn, ende };
}

/** Ende „HHMM00“ = Beginn + Standarddauer; spätestens 23:59 am selben Tag. */
function standardEnde(beginn: string): string {
  const h = Number(beginn.slice(0, 2)) + STANDARD_STUNDEN;
  return h >= 24 ? "235900" : String(h).padStart(2, "0") + beginn.slice(2);
}

/** Beginn und Ende eines Termins: ganztägig als Datum, sonst Ortszeit Berlin. */
function zeitraum(t: Termin) {
  if (!t.uhrzeit) {
    return { ganztaegig: true, von: datumWert(t.datum), bis: datumWert(naechsterTag(t.bis ?? t.datum)) };
  }
  const { beginn, ende } = zeiten(t.uhrzeit);
  return {
    ganztaegig: false,
    von: `${datumWert(t.datum)}T${beginn}`,
    bis: `${datumWert(t.bis ?? t.datum)}T${ende ?? (t.bis ? beginn : standardEnde(beginn))}`,
  };
}

/** Beschreibung für Kalender: Text, Link, Hinweis auf die Webseite. */
function beschreibung(t: Termin): string {
  return [t.beschreibung, t.link, `${SITE}/termine/`].filter(Boolean).join("\n\n");
}

function ereignis(t: Termin, stempel: string): string[] {
  const z = zeitraum(t);
  const zeilen = [
    "BEGIN:VEVENT",
    `UID:${t.id}@fcluebbecke.de`,
    `DTSTAMP:${stempel}`,
    `SUMMARY:${maskiere(t.titel)}`,
    `LOCATION:${maskiere(t.ort)}`,
    `CATEGORIES:${maskiere(SPARTEN_NAMEN[t.sparte])}`,
    z.ganztaegig ? `DTSTART;VALUE=DATE:${z.von}` : `DTSTART;TZID=Europe/Berlin:${z.von}`,
    z.ganztaegig ? `DTEND;VALUE=DATE:${z.bis}` : `DTEND;TZID=Europe/Berlin:${z.bis}`,
    `DESCRIPTION:${maskiere(beschreibung(t))}`,
    `URL:${t.link ?? `${SITE}/termine/`}`,
    "END:VEVENT",
  ];
  return zeilen;
}

/** Zeitzone Europe/Berlin (MEZ/MESZ), damit alle Kalender gleich rechnen. */
const ZEITZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Berlin",
  "X-LIC-LOCATION:Europe/Berlin",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

/**
 * iCalendar-Datei.
 * @param abo true = Abo-Kalender mit Namen und Aktualisierung; false = einzelner Termin zum Übernehmen
 */
export function icsDatei(termine: Termin[], { abo }: { abo: boolean }): string {
  const stempel = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const zeilen = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FC Lübbecke e.V.//Termine//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...(abo
      ? [
          "X-WR-CALNAME:FC Lübbecke – Termine",
          "X-WR-TIMEZONE:Europe/Berlin",
          "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
          "X-PUBLISHED-TTL:PT12H",
        ]
      : []),
    ...ZEITZONE,
    ...termine.flatMap((t) => ereignis(t, stempel)),
    "END:VCALENDAR",
  ];
  return zeilen.map(falte).join("\r\n") + "\r\n";
}

export const ICS_HEADER = { "Content-Type": "text/calendar; charset=utf-8" };

/** Link „In Google Kalender eintragen“ mit fertig ausgefülltem Termin. */
export function googleTerminLink(t: Termin): string {
  const z = zeitraum(t);
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: t.titel,
    dates: `${z.von}/${z.bis}`,
    location: t.ort,
    details: beschreibung(t),
  });
  if (!z.ganztaegig) p.set("ctz", "Europe/Berlin");
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** Abo-Adressen: webcal (iPhone, Mac, Outlook) und Google Kalender. */
export function aboLinks(site: URL | string = SITE) {
  const ics = new URL("/termine.ics", site);
  const webcal = `webcal://${ics.host}${ics.pathname}`;
  return {
    webcal,
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
  };
}
