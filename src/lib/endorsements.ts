import prisma from "@/lib/db";
import { departmentLabel, departmentRank } from "@/lib/departments";
import { roleGroup } from "@/lib/endorsement-roles";
import { computeEndorsementQuota, type EndorsementQuota } from "@/lib/endorsement-rules";
import {
  CandidateStatus,
  ElectionStatus,
  type Candidate,
  type EndorsementPublication,
} from "@/generated/prisma/client";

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

/**
 * Étiquette de statut d'une carte. Élection terminée : « Retenu par le Conseil constitutionnel » pour un candidat de la liste
 * officielle (statut OFFICIEL), avec lien vers la décision (Candidate.sourceUrl). Pendant une campagne : « Qualifié à ce stade »
 * si les trois conditions sont remplies (cahier §2, décision de Pablo du 10/12/2026).
 */
export function endorsementStatus(
  electionStatus: ElectionStatus,
  row: CandidateEndorsements,
): { label: string; href: string | null } | null {
  if (electionStatus === ElectionStatus.TERMINEE) {
    return row.candidate.status === CandidateStatus.OFFICIEL
      ? { label: "Retenu par le Conseil constitutionnel", href: row.candidate.sourceUrl }
      : null;
  }
  return row.quota.qualified ? { label: "Qualifié à ce stade", href: null } : null;
}

/** Taille d'une page de la liste des parrainages d'un candidat (décision du 10/12/2026). */
export const ENDORSEMENTS_PAGE_SIZE = 50;

export type EndorsementListItem = {
  id: string;
  officialName: string;
  role: string;
  /** null : la source ne publie pas de circonscription pour ce mandat (affiché « — », non applicable) */
  constituency: string | null;
  departmentLabel: string;
  publishedAt: Date;
};

export type CandidateEndorsementPage = {
  publication: EndorsementPublication | null;
  row: CandidateEndorsements;
  /** Répartition par mandat regroupé au masculin, par nombre décroissant puis par libellé */
  byRole: { role: string; count: number }[];
  page: number;
  pageCount: number;
  items: EndorsementListItem[];
};

/** Numéro de page lu dans l'adresse : entier de 1 à pageCount, sinon 1 (valeur invalide = page 1). */
function parsePage(value: string | string[] | undefined, pageCount: number): number {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return page <= pageCount ? page : 1;
}

function compareNullableFr(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b, "fr");
}

/**
 * Parrainages d'un candidat, calculés côté serveur : carte (jauges), répartition par mandat et page de 50 lignes
 * triées par département (ordre de src/lib/departments.ts) puis nom et prénom. null si le slug est inconnu pour l'élection.
 */
export async function getCandidateEndorsementPage(
  electionId: string,
  candidateSlug: string,
  pageParam: string | string[] | undefined,
): Promise<CandidateEndorsementPage | null> {
  const summary = await getEndorsementSummary(electionId);
  const row = summary.candidates.find((c) => c.candidate.slug === candidateSlug);
  if (!row) return null;

  const endorsements = await prisma.endorsement.findMany({
    where: { electionId, candidateId: row.candidate.id },
    select: {
      id: true,
      officialName: true,
      lastName: true,
      firstName: true,
      role: true,
      constituency: true,
      quotaGroup: true,
      publishedAt: true,
    },
  });

  const countByRole = new Map<string, number>();
  for (const e of endorsements) {
    const group = roleGroup(e.role);
    countByRole.set(group, (countByRole.get(group) ?? 0) + 1);
  }
  const byRole = [...countByRole]
    .map(([role, count]) => ({ role, count }))
    .sort((a, b) => b.count - a.count || a.role.localeCompare(b.role, "fr"));

  const sorted = endorsements
    .map((e) => ({ ...e, rank: departmentRank(e.quotaGroup) }))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        compareNullableFr(a.lastName, b.lastName) ||
        compareNullableFr(a.firstName, b.firstName) ||
        a.officialName.localeCompare(b.officialName, "fr"),
    );

  const pageCount = Math.max(1, Math.ceil(sorted.length / ENDORSEMENTS_PAGE_SIZE));
  const page = parsePage(pageParam, pageCount);
  const items = sorted
    .slice((page - 1) * ENDORSEMENTS_PAGE_SIZE, page * ENDORSEMENTS_PAGE_SIZE)
    .map((e) => ({
      id: e.id,
      officialName: e.officialName,
      role: e.role,
      constituency: e.constituency,
      departmentLabel: departmentLabel(e.quotaGroup),
      publishedAt: e.publishedAt,
    }));

  return { publication: summary.publication, row, byRole, page, pageCount, items };
}
