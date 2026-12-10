import prisma from "@/lib/db";
import { computeEndorsementQuota, type EndorsementQuota } from "@/lib/endorsement-rules";
import type { Candidate, EndorsementPublication } from "@/generated/prisma/client";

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
  /** Tous les candidats, triés par présentations retenues décroissantes, puis par nom */
  candidates: CandidateEndorsements[];
};

/** Jauges de chaque candidat, calculées côté serveur par groupe quotaGroup (loi n° 62-1292, art. 3, I). */
export async function getEndorsementSummary(electionId: string): Promise<EndorsementSummary> {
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
        b.quota.retained - a.quota.retained ||
        a.candidate.fullName.localeCompare(b.candidate.fullName, "fr"),
    );

  return {
    publication,
    candidatesTotal: rows.reduce((sum, r) => sum + r.quota.total, 0),
    candidates: rows,
  };
}
