/**
 * Einzelner Termin zum Übernehmen in den eigenen Kalender (Spec 017):
 * /termine/<id>.ics – auf dem iPhone „Ereignis hinzufügen“, auf Android
 * öffnet die Kalender-App die Datei. Nur kommende Termine.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { getTermine, type Termin } from "../../lib/inhalte";
import { ICS_HEADER, icsDatei } from "../../lib/kalender";

export const getStaticPaths = (async () =>
  (await getTermine()).map((termin) => ({ params: { id: termin.id }, props: { termin } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(icsDatei([props.termin as Termin], { abo: false }), { headers: ICS_HEADER });
