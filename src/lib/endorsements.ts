import prisma from "@/lib/db";
import { departmentLabel, departmentRank, isKnownGroup } from "@/lib/departments";
import { NO_NUANCE_PARTS, nuanceParty, type NoNuancePart } from "@/lib/endorser-nuances";
import { ENDORSEMENT_RULES, computeEndorsementQuota, type EndorsementQuota } from "@/lib/endorsement-rules";
import {
  CandidateStatus,
  ElectionStatus,
  type Candidate,
  type EndorsementPublication,
  type PoliticalFamily,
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
  /** Parti de la nuance officielle et élection d'origine ; null : « Sans nuance officielle » */
  nuance: { party: string; election: string } | null;
};

/** Barre par parti des parrains (nuance officielle → parti → famille pour la couleur, src/lib/endorser-nuances.ts). */
export type PartyBar = { party: string; family: PoliticalFamily; count: number };

/** Barre grise « Sans nuance officielle », toujours affichée en dernier, avec ses 3 sous-parties (décisions du 10/12/2026). */
export type NoNuanceBar = { count: number; parts: { part: NoNuancePart; count: number }[] };

/** Fichier officiel d'où viennent des nuances (élection d'origine, adresse, date de mise à jour). */
export type NuanceSource = { election: string; url: string; publishedAt: Date };

export type CandidateEndorsementPage = {
  publication: EndorsementPublication | null;
  row: CandidateEndorsements;
  /** Barres par parti, par nombre décroissant puis par libellé */
  byParty: PartyBar[];
  noNuance: NoNuanceBar;
  /** Fichiers officiels utilisés pour ce candidat, du plus ancien au plus récent */
  nuanceSources: NuanceSource[];
  /** Présentations par groupe quotaGroup (département, collectivité ou groupe sans code), pour la carte */
  countsByGroup: Map<string, number>;
  page: number;
  pageCount: number;
  items: EndorsementListItem[];
};

/** Champs de nuance d'un parrainage nécessaires aux barres par parti. */
type NuanceFields = {
  id: string;
  nuance: string | null;
  nuanceElection: string | null;
  nuanceSourceUrl: string | null;
  nuancePublishedAt: Date | null;
};

/**
 * Barres par parti, barre grise « Sans nuance officielle » (3 sous-parties), sources des nuances et parti de chaque parrain
 * (décisions du 10/12/2026). Partagé par la page d'un candidat et le panneau d'un département de la carte.
 */
function summarizeNuances(endorsements: readonly NuanceFields[]): {
  byParty: PartyBar[];
  noNuance: NoNuanceBar;
  nuanceSources: NuanceSource[];
  nuanceById: Map<string, { party: string; family: PoliticalFamily | null; election: string } | null>;
} {
  const partyBars = new Map<string, PartyBar>();
  const partCounts = new Map<NoNuancePart, number>();
  const sources = new Map<string, NuanceSource>();
  const nuanceById = new Map<string, { party: string; family: PoliticalFamily | null; election: string } | null>();
  for (const e of endorsements) {
    if (e.nuanceSourceUrl !== null && e.nuanceElection !== null && e.nuancePublishedAt !== null) {
      sources.set(e.nuanceSourceUrl, { election: e.nuanceElection, url: e.nuanceSourceUrl, publishedAt: e.nuancePublishedAt });
    }
    let part: NoNuancePart | null = null;
    if (e.nuance === null) {
      part = e.nuanceSourceUrl === null ? "NOT_FOUND" : "SMALL_COMMUNE";
      nuanceById.set(e.id, null);
    } else {
      if (e.nuanceElection === null) {
        throw new Error(`Nuance sans élection d'origine (parrainage ${e.id}) : relancer scripts/import-nuances-parrainages-2022.ts.`);
      }
      const { party, family } = nuanceParty(e.nuance);
      nuanceById.set(e.id, { party, family, election: e.nuanceElection });
      if (family === null) {
        part = "DIVERS";
      } else {
        const bar = partyBars.get(party) ?? { party, family, count: 0 };
        if (bar.family !== family) throw new Error(`Parti « ${party} » rattaché à deux familles dans src/lib/endorser-nuances.ts.`);
        bar.count += 1;
        partyBars.set(party, bar);
      }
    }
    if (part !== null) partCounts.set(part, (partCounts.get(part) ?? 0) + 1);
  }
  const byParty = [...partyBars.values()].sort((a, b) => b.count - a.count || a.party.localeCompare(b.party, "fr"));
  const parts = (Object.keys(NO_NUANCE_PARTS) as NoNuancePart[]).map((part) => ({ part, count: partCounts.get(part) ?? 0 }));
  const noNuance = { count: parts.reduce((sum, p) => sum + p.count, 0), parts };
  const nuanceSources = [...sources.values()].sort(
    (a, b) => a.publishedAt.getTime() - b.publishedAt.getTime() || a.election.localeCompare(b.election, "fr"),
  );
  return { byParty, noNuance, nuanceSources, nuanceById };
}

/** Numéro de page lu dans l'adresse : entier de 1 à pageCount, sinon 1 (valeur invalide = page 1). */
function parsePage(value: string | string[] | undefined, pageCount: number): number {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return page <= pageCount ? page : 1;
}

/** Parti et élection d'origine affichés pour un parrain ; null : « Sans nuance officielle ». */
function nuanceOf(value: { party: string; election: string } | null | undefined): EndorsementListItem["nuance"] {
  return value ? { party: value.party, election: value.election } : null;
}

function compareNullableFr(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b, "fr");
}

/**
 * Parrainages d'un candidat, calculés côté serveur : carte (jauges), barres par parti des parrains et page de 50 lignes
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
      nuance: true,
      nuanceElection: true,
      nuanceSourceUrl: true,
      nuancePublishedAt: true,
    },
  });

  const countsByGroup = new Map<string, number>();
  for (const e of endorsements) countsByGroup.set(e.quotaGroup, (countsByGroup.get(e.quotaGroup) ?? 0) + 1);

  const { byParty, noNuance, nuanceSources, nuanceById } = summarizeNuances(endorsements);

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
      nuance: nuanceOf(nuanceById.get(e.id)),
    }));

  return { publication: summary.publication, row, byParty, noNuance, nuanceSources, countsByGroup, page, pageCount, items };
}

/** Parrain dans le panneau d'un département de la carte : nom, mandat, parti (null : « Sans nuance officielle »). */
export type GroupEndorser = {
  id: string;
  name: string;
  role: string;
  party: string | null;
  /** Famille du parti pour la couleur de l'épingle ; null : sans nuance ou nuance « Divers » */
  family: PoliticalFamily | null;
};

/** Commune d'un ou plusieurs parrains ; position du chef-lieu (null : commune absente du fond IGN, sans épingle). */
export type GroupCommune = {
  inseeCode: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  endorsers: GroupEndorser[];
};

/** Panneau d'un département (ou d'un groupe hors carte) pour un candidat (décisions de Pablo du 11/12/2026). */
export type CandidateGroupEndorsements = {
  group: string;
  label: string;
  /** Présentations publiées dans le groupe ; retained = après plafond de 50 */
  total: number;
  retained: number;
  byParty: PartyBar[];
  noNuance: NoNuanceBar;
  /** Communes ayant au moins un parrain, par nom */
  communes: GroupCommune[];
  /** Parrains sans commune (députés, sénateurs, conseillers départementaux et régionaux…), par nom */
  withoutCommune: GroupEndorser[];
};

/**
 * Parrainages d'un candidat dans un groupe quotaGroup (département, collectivité ou groupe sans code), calculés côté
 * serveur pour le panneau de la carte. null si le candidat est inconnu pour l'élection ou le groupe absent de
 * src/lib/departments.ts.
 */
export async function getCandidateGroupEndorsements(
  electionId: string,
  candidateSlug: string,
  group: string,
): Promise<CandidateGroupEndorsements | null> {
  if (!isKnownGroup(group)) return null;
  const candidate = await prisma.candidate.findUnique({
    where: { electionId_slug: { electionId, slug: candidateSlug } },
    select: { id: true },
  });
  if (!candidate) return null;

  const endorsements = await prisma.endorsement.findMany({
    where: { electionId, candidateId: candidate.id, quotaGroup: group },
    select: {
      id: true,
      officialName: true,
      lastName: true,
      firstName: true,
      role: true,
      inseeCode: true,
      nuance: true,
      nuanceElection: true,
      nuanceSourceUrl: true,
      nuancePublishedAt: true,
    },
  });
  const inseeCodes = [...new Set(endorsements.flatMap((e) => (e.inseeCode === null ? [] : [e.inseeCode])))];
  const municipalities = await prisma.municipality.findMany({
    where: { inseeCode: { in: inseeCodes } },
    select: { inseeCode: true, name: true, latitude: true, longitude: true },
  });
  const municipalityByCode = new Map(municipalities.map((m) => [m.inseeCode, m]));

  const { byParty, noNuance, nuanceById } = summarizeNuances(endorsements);
  const sorted = [...endorsements].sort(
    (a, b) =>
      compareNullableFr(a.lastName, b.lastName) ||
      compareNullableFr(a.firstName, b.firstName) ||
      a.officialName.localeCompare(b.officialName, "fr"),
  );

  const communes = new Map<string, GroupCommune>();
  const withoutCommune: GroupEndorser[] = [];
  for (const e of sorted) {
    const nuance = nuanceById.get(e.id) ?? null;
    const endorser: GroupEndorser = {
      id: e.id,
      name: e.officialName,
      role: e.role,
      party: nuance?.party ?? null,
      family: nuance?.family ?? null,
    };
    if (e.inseeCode === null) {
      withoutCommune.push(endorser);
      continue;
    }
    const municipality = municipalityByCode.get(e.inseeCode);
    if (!municipality) throw new Error(`Commune ${e.inseeCode} absente de Municipality (parrainage ${e.id}).`);
    const commune = communes.get(e.inseeCode) ?? {
      inseeCode: e.inseeCode,
      name: municipality.name,
      latitude: municipality.latitude,
      longitude: municipality.longitude,
      endorsers: [],
    };
    commune.endorsers.push(endorser);
    communes.set(e.inseeCode, commune);
  }

  return {
    group,
    label: departmentLabel(group),
    total: endorsements.length,
    retained: Math.min(endorsements.length, ENDORSEMENT_RULES.maxRetainedPerGroup),
    byParty,
    noNuance,
    communes: [...communes.values()].sort((a, b) => a.name.localeCompare(b.name, "fr")),
    withoutCommune,
  };
}
