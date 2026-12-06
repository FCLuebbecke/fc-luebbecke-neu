/**
 * Kalender-Abo /termine.ics (Spec 017): alle Termine als iCalendar, bei jedem
 * Build neu erzeugt. Auch vergangene Termine bleiben drin, damit sie im
 * abonnierten Kalender nicht verschwinden. Erzeugung: src/lib/kalender.ts
 */
import type { APIRoute } from "astro";
import { getTermine } from "../lib/inhalte";
import { ICS_HEADER, icsDatei } from "../lib/kalender";

export const GET: APIRoute = async () =>
  new Response(icsDatei(await getTermine({ ab: "0000-01-01" }), { abo: true }), { headers: ICS_HEADER });
