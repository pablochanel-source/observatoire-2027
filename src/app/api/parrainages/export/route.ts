// Export Excel de la liste des élus d'un candidat (décisions de Pablo du 11/12/2026, 1A à 3A) :
// /api/parrainages/export?election=presidentielle-2022&candidat=marine-le-pen&q=nord&tri=parti&ordre=desc&dep=59,62
// Mêmes recherche et tri que la liste affichée (toutes les pages), périmètre facultatif (?region= : régions 2016 et groupes
// hors carte ; ?dep= : départements ; validés ici), fichier généré côté serveur avec write-excel-file.
// Ouvert à tous tant que l'authentification n'existe pas ; à rebrancher sur le Pass Pro (SUIVI.md §4, CLAUDE.md §3).
import type { NextRequest } from "next/server";
import writeExcelFile from "write-excel-file/node";
import { getElectionBySlug } from "@/lib/election";
import { getCandidateEndorsementExport, parseExportPerimeter, type EndorsementExportRow } from "@/lib/endorsements";

const COLUMNS: { header: string; width: number; value: (row: EndorsementExportRow) => string }[] = [
  { header: "Nom", width: 24, value: (row) => row.lastName },
  { header: "Prénom", width: 20, value: (row) => row.firstName },
  { header: "Mandat", width: 40, value: (row) => row.role },
  { header: "Commune", width: 28, value: (row) => row.commune },
  { header: "Département", width: 28, value: (row) => row.department },
  { header: "Parti", width: 40, value: (row) => row.party },
  { header: "Élection d'origine de la nuance", width: 30, value: (row) => row.nuanceElection },
];

export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const electionSlug = params.get("election");
  const candidateSlug = params.get("candidat");
  if (!electionSlug || !candidateSlug) {
    return Response.json({ error: "Paramètres election et candidat obligatoires." }, { status: 400 });
  }

  const perimeter = parseExportPerimeter(params.get("region"), params.get("dep"));
  if ("error" in perimeter) return Response.json({ error: perimeter.error }, { status: 400 });

  const election = await getElectionBySlug(electionSlug);
  if (!election) return Response.json({ error: "Élection inconnue." }, { status: 404 });

  const data = await getCandidateEndorsementExport(election.id, candidateSlug, {
    q: params.get("q") ?? undefined,
    tri: params.get("tri") ?? undefined,
    ordre: params.get("ordre") ?? undefined,
  }, perimeter);
  if (!data) return Response.json({ error: "Candidat inconnu." }, { status: 404 });

  const buffer = await writeExcelFile(data.rows, {
    columns: COLUMNS.map(({ header, width, value }) => ({ header, width, type: String, value })),
    sheet: "Parrainages",
  }).toBuffer();
  const fileName = `parrainages-${election.year}-${data.candidateSlug}${perimeter.fileSuffix}.xlsx`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
