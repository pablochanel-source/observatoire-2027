// Panneau d'un département de la carte des parrainages d'un candidat, chargé à la demande (décision de Pablo du 11/12/2026,
// choix 8) : /api/parrainages/groupe?election=presidentielle-2022&candidat=valerie-pecresse&groupe=69
// Tout est visible tant que l'authentification n'existe pas ; le filtrage du paywall se branchera ici (CLAUDE.md §4).
import type { NextRequest } from "next/server";
import { getElectionBySlug } from "@/lib/election";
import { getCandidateGroupEndorsements } from "@/lib/endorsements";

export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const electionSlug = params.get("election");
  const candidateSlug = params.get("candidat");
  const group = params.get("groupe");
  if (!electionSlug || !candidateSlug || !group) {
    return Response.json({ error: "Paramètres election, candidat et groupe obligatoires." }, { status: 400 });
  }

  const election = await getElectionBySlug(electionSlug);
  if (!election) return Response.json({ error: "Élection inconnue." }, { status: 404 });

  const data = await getCandidateGroupEndorsements(election.id, candidateSlug, group);
  if (!data) return Response.json({ error: "Candidat ou département inconnu." }, { status: 404 });

  return Response.json(data);
}
