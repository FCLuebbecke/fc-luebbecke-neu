/**
 * Kalender-Abo /termine.ics (Spec 017): alle Termine aus src/content/termine/
 * als iCalendar (RFC 5545). Wird bei jedem Build statisch erzeugt; Abonnenten
 * holen sich Änderungen selbst (REFRESH-INTERVAL). Auch vergangene Termine
 * bleiben drin, damit sie im abonnierten Kalender nicht verschwinden.
 */
import type { APIRoute } from "astro";
import { getTermine, SPARTEN_NAMEN, type Termin } from "../lib/inhalte";

/** Termine mit Uhrzeit ohne Ende dauern im Kalender so lange. */
const STANDARD_DAUER = "PT2H";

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

/** Tag nach `iso` (DTEND ganztägiger Termine ist exklusiv). */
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

function ereignis(t: Termin, stempel: string): string[] {
  const zeilen = [
    "BEGIN:VEVENT",
    `UID:${t.id}@fcluebbecke.de`,
    `DTSTAMP:${stempel}`,
    `SUMMARY:${maskiere(t.titel)}`,
    `LOCATION:${maskiere(t.ort)}`,
    `CATEGORIES:${maskiere(SPARTEN_NAMEN[t.sparte])}`,
  ];
  if (!t.uhrzeit) {
    zeilen.push(`DTSTART;VALUE=DATE:${datumWert(t.datum)}`);
    zeilen.push(`DTEND;VALUE=DATE:${datumWert(naechsterTag(t.bis ?? t.datum))}`);
  } else {
    const { beginn, ende } = zeiten(t.uhrzeit);
    zeilen.push(`DTSTART;TZID=Europe/Berlin:${datumWert(t.datum)}T${beginn}`);
    if (ende || t.bis) {
      zeilen.push(`DTEND;TZID=Europe/Berlin:${datumWert(t.bis ?? t.datum)}T${ende ?? beginn}`);
    } else {
      zeilen.push(`DURATION:${STANDARD_DAUER}`);
    }
  }
  const text = [t.beschreibung, t.link].filter(Boolean).join("\n\n");
  if (text) zeilen.push(`DESCRIPTION:${maskiere(text)}`);
  if (t.link) zeilen.push(`URL:${t.link}`);
  zeilen.push("END:VEVENT");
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

export const GET: APIRoute = async () => {
  const termine = await getTermine({ ab: "0000-01-01" });
  const stempel = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const zeilen = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FC Lübbecke e.V.//Termine//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:FC Lübbecke – Termine",
    "X-WR-TIMEZONE:Europe/Berlin",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
    ...ZEITZONE,
    ...termine.flatMap((t) => ereignis(t, stempel)),
    "END:VCALENDAR",
  ];
  return new Response(zeilen.map(falte).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
};
