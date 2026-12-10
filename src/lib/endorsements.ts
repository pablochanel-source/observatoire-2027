import prisma from "@/lib/db";
import { computeEndorsementQuota, type EndorsementQuota } from "@/lib/endorsement-rules";
import { familyRank } from "@/lib/political-families";
import type { Candidate, EndorsementPublication } from "@/generated/prisma/client";

/**
 * Tri des candidats de l'écran Parrainages, lu dans l'adresse (?tri=famille) :
 * PARRAINAGES (défaut) = présentations retenues décroissantes ;
 * FAMILLE = ordre de FAMILY_ORDER, puis présentations retenues décroissantes dans une famille.
 */
export type EndorsementSort = "PARRAINAGES" | "FAMILLE";

/** Paramètre d'adresse et sa valeur pour le tri par famille ; toute autre valeur donne le tri par défaut. */
export const ENDORSEMENT_SORT_PARAM = "tri";
export const ENDORSEMENT_SORT_FAMILY_VALUE = "famille";

export function parseEndorsementSort(value: string | string[] | undefined): EndorsementSort {
  return value === ENDORSEMENT_SORT_FAMILY_VALUE ? "FAMILLE" : "PARRAINAGES";
}

export type CandidateEndorsements = {
  candidate: Pick<
    Candidate,
    | "id"
    | "slug"
    | "fullName"
    | "party"
    | "politicalFamily"
    | "photoUrl"
    | "photoCredit"
    | "photoLicense"
    | "photoSourceUrl"
    | "status"
    | "sourceUrl"
  >;
  quota: EndorsementQuota;
};

export type EndorsementSummary = {
  /** Dernière publication du Conseil constitutionnel enregistrée, null si aucune */
  publication: EndorsementPublication | null;
  /** Somme des présentations des candidats affichés */
  candidatesTotal: number;
  /** Candidats triés selon EndorsementSort ; à égalité, par nom */
  candidates: CandidateEndorsements[];
};

/** Jauges de chaque candidat, calculées côté serveur par groupe quotaGroup (loi n° 62-1292, art. 3, I). */
export async function getEndorsementSummary(electionId: string, sort: EndorsementSort): Promise<EndorsementSummary> {
  const [publication, candidates, groups] = await Promise.all([
    prisma.endorsementPublication.findFirst({
      where: { electionId },
      orderBy: { publishedAt: "desc" },
    }),
    prisma.candidate.findMany({
      where: { electionId },
      select: {
        id: true,
        slug: true,
        fullName: true,
        party: true,
        politicalFamily: true,
        photoUrl: true,
        photoCredit: true,
        photoLicense: true,
        photoSourceUrl: true,
        status: true,
        sourceUrl: true,
      },
    }),
    prisma.endorsement.groupBy({
      by: ["candidateId", "quotaGroup"],
      where: { electionId },
      _count: { _all: true },
    }),
  ]);

  const countsByCandidate = new Map<string, number[]>();
  for (const g of groups) {
    const counts = countsByCandidate.get(g.candidateId) ?? [];
    counts.push(g._count._all);
    countsByCandidate.set(g.candidateId, counts);
  }

  const rows = candidates
    .map((candidate) => ({ candidate, quota: computeEndorsementQuota(countsByCandidate.get(candidate.id) ?? []) }))
    .sort(
      (a, b) =>
        (sort === "FAMILLE" ? familyRank(a.candidate.politicalFamily) - familyRank(b.candidate.politicalFamily) : 0) ||
        b.quota.retained - a.quota.retained ||
        a.candidate.fullName.localeCompare(b.candidate.fullName, "fr"),
    );

  return {
    publication,
    candidatesTotal: rows.reduce((sum, r) => sum + r.quota.total, 0),
    candidates: rows,
  };
}
