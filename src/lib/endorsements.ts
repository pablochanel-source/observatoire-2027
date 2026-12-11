import prisma from "@/lib/db";
import {
  DEPARTMENT_CODES,
  departmentCode,
  departmentLabel,
  departmentLabelWithCode,
  departmentRank,
  isKnownGroup,
} from "@/lib/departments";
import { REGIONS_2022 } from "@/lib/regions";
import { ENDORSER_NO_NUANCE_LABELS, NO_NUANCE_PARTS, nuanceParty, type NoNuancePart } from "@/lib/endorser-nuances";
import { roleGroup } from "@/lib/endorsement-roles";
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
  /** Département précédé de son code (« 01 · Ain ») ; libellé seul pour les groupes sans code */
  departmentLabel: string;
  /** « Parti, élection d'origine » ; sans nuance : libellé « petite commune » ou « Sans nuance officielle » */
  nuanceLabel: string;
};

/** Colonnes triables de la liste des élus (?tri=) ; défaut : département puis nom (ordre d'affichage d'origine). */
export const LIST_SORT_KEYS = ["nom", "mandat", "departement", "parti"] as const;
export type ListSortKey = (typeof LIST_SORT_KEYS)[number];
export type ListOrder = "asc" | "desc";
export const DEFAULT_LIST_SORT: ListSortKey = "departement";
export const DEFAULT_LIST_ORDER: ListOrder = "asc";
/** Longueur maximale de la recherche ?q= (au-delà, tronquée côté serveur ; même limite sur le champ). */
export const SEARCH_MAX_LENGTH = 100;

/** Recherche, tri et page de la liste lus dans l'adresse (?q=, ?tri=, ?ordre=, ?page=) ; valeur invalide = défaut. */
export type ListQuery = { q: string; sort: ListSortKey; order: ListOrder; page: number };
type ListParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function parseListParams(params: ListParams): Omit<ListQuery, "page"> {
  const sort = single(params.tri);
  const order = single(params.ordre);
  return {
    q: (single(params.q) ?? "").trim().slice(0, SEARCH_MAX_LENGTH),
    sort: LIST_SORT_KEYS.find((key) => key === sort) ?? DEFAULT_LIST_SORT,
    order: order === "asc" || order === "desc" ? order : DEFAULT_LIST_ORDER,
  };
}

/** Adresse de la liste : seuls les paramètres différents du défaut sont écrits. */
export function listHref(basePath: string, query: ListQuery): string {
  const params = new URLSearchParams();
  if (query.q !== "") params.set("q", query.q);
  if (query.sort !== DEFAULT_LIST_SORT) params.set("tri", query.sort);
  if (query.order !== DEFAULT_LIST_ORDER) params.set("ordre", query.order);
  if (query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search === "" ? basePath : `${basePath}?${search}`;
}

/** Adresse de l'export Excel de la liste : mêmes recherche et tri que la liste affichée, toutes les pages. */
export function exportHref(electionSlug: string, candidateSlug: string, query: ListQuery): string {
  const params = new URLSearchParams({ election: electionSlug, candidat: candidateSlug });
  if (query.q !== "") params.set("q", query.q);
  if (query.sort !== DEFAULT_LIST_SORT) params.set("tri", query.sort);
  if (query.order !== DEFAULT_LIST_ORDER) params.set("ordre", query.order);
  return `/api/parrainages/export?${params.toString()}`;
}

/** Texte comparé par la recherche : sans accents ni majuscules, espaces simplifiés. */
function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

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
  /** Recherche et tri appliqués (page comprise) */
  query: ListQuery;
  /** Élus retenus par la recherche (tous si aucune recherche) */
  resultCount: number;
  /** Élus retenus par la recherche, par groupe quotaGroup (nombre exporté selon le périmètre choisi) */
  resultCountsByGroup: Map<string, number>;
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
      part = absentNuancePart(e.nuanceSourceUrl);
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

/**
 * Sous-partie d'un parrain sans nuance : source renseignée = commune présente dans les candidatures 2020 sans liste
 * nuancée (moins de 3 500 hab.) ; source vide = non trouvé ou mandat sans source.
 */
function absentNuancePart(nuanceSourceUrl: string | null): "SMALL_COMMUNE" | "NOT_FOUND" {
  return nuanceSourceUrl === null ? "NOT_FOUND" : "SMALL_COMMUNE";
}

/** « Parti, élection d'origine » d'un parrain, ou libellé sans nuance. */
function nuanceLabelOf(value: { party: string; election: string } | null | undefined, nuanceSourceUrl: string | null): string {
  return value ? `${value.party}, ${value.election}` : noNuanceLabel(nuanceSourceUrl);
}

/** Libellé affiché pour un élu sans nuance (décision de Pablo du 11/12/2026). */
function noNuanceLabel(nuanceSourceUrl: string | null): string {
  return ENDORSER_NO_NUANCE_LABELS[absentNuancePart(nuanceSourceUrl)];
}

function compareNullableFr(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b, "fr");
}

/**
 * Parrainages d'un candidat et liste des élus après recherche (?q= : nom, prénom, commune, libellé du mandat, département
 * par code ou libellé, sans accents ni majuscules) et tri (?tri=, ?ordre= ; défaut : département puis nom), toutes pages.
 * Commun à la page candidat et à l'export Excel. null si le slug est inconnu pour l'élection.
 */
async function loadCandidateList(electionId: string, candidateSlug: string, params: ListParams) {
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
      inseeCode: true,
      quotaGroup: true,
      nuance: true,
      nuanceElection: true,
      nuanceSourceUrl: true,
      nuancePublishedAt: true,
    },
  });

  const countsByGroup = new Map<string, number>();
  for (const e of endorsements) countsByGroup.set(e.quotaGroup, (countsByGroup.get(e.quotaGroup) ?? 0) + 1);

  const { byParty, noNuance, nuanceSources, nuanceById } = summarizeNuances(endorsements);

  // Commune des élus rattachés à une commune (maires, maires délégués) : recherche et export.
  const inseeCodes = [...new Set(endorsements.flatMap((e) => (e.inseeCode === null ? [] : [e.inseeCode])))];
  const municipalities = await prisma.municipality.findMany({
    where: { inseeCode: { in: inseeCodes } },
    select: { inseeCode: true, name: true },
  });
  const communeByCode = new Map(municipalities.map((m) => [m.inseeCode, m.name]));

  const { q, sort, order } = parseListParams(params);
  const needle = normalizeSearch(q);
  const rows = endorsements.map((e) => {
    const commune = e.inseeCode === null ? null : communeByCode.get(e.inseeCode);
    if (commune === undefined) throw new Error(`Commune ${e.inseeCode} absente de Municipality (parrainage ${e.id}).`);
    const code = departmentCode(e.quotaGroup);
    const searchText = normalizeSearch(
      [e.officialName, e.lastName, e.firstName, commune, e.role, departmentLabel(e.quotaGroup)].filter((v) => v !== null).join(" | "),
    );
    return {
      ...e,
      commune,
      rank: departmentRank(e.quotaGroup),
      roleGroup: roleGroup(e.role),
      party: nuanceById.get(e.id)?.party ?? null,
      matches: needle === "" || searchText.includes(needle) || (code !== null && code.toLowerCase() === needle),
    };
  });
  type Row = (typeof rows)[number];

  const byName = (a: Row, b: Row) =>
    compareNullableFr(a.lastName, b.lastName) ||
    compareNullableFr(a.firstName, b.firstName) ||
    a.officialName.localeCompare(b.officialName, "fr");
  const byDepartment = (a: Row, b: Row) => a.rank - b.rank;
  // Clé principale selon ?tri= et ?ordre= ; mandat : formes féminine et masculine regroupées (src/lib/endorsement-roles.ts) ;
  // sans nuance toujours en dernier ; à égalité, ordre par défaut (département puis nom).
  const direction = order === "asc" ? 1 : -1;
  const primary: Record<ListSortKey, (a: Row, b: Row) => number> = {
    nom: (a, b) => direction * byName(a, b),
    mandat: (a, b) => direction * a.roleGroup.localeCompare(b.roleGroup, "fr"),
    departement: (a, b) => direction * byDepartment(a, b),
    parti: (a, b) => {
      if (a.party === null || b.party === null) return compareNullableFr(a.party, b.party);
      return direction * a.party.localeCompare(b.party, "fr");
    },
  };
  const sorted = rows
    .filter((e) => e.matches)
    .sort((a, b) => primary[sort](a, b) || byDepartment(a, b) || byName(a, b));

  return { summary, row, countsByGroup, byParty, noNuance, nuanceSources, nuanceById, q, sort, order, sorted };
}

/**
 * Page candidat, calculée côté serveur : carte (jauges), barres par parti des parrains et page de 50 lignes de la liste
 * des élus (recherche et tri : loadCandidateList). null si le slug est inconnu pour l'élection.
 */
export async function getCandidateEndorsementPage(
  electionId: string,
  candidateSlug: string,
  params: ListParams,
): Promise<CandidateEndorsementPage | null> {
  const list = await loadCandidateList(electionId, candidateSlug, params);
  if (!list) return null;
  const { summary, row, countsByGroup, byParty, noNuance, nuanceSources, nuanceById, q, sort, order, sorted } = list;

  const resultCountsByGroup = new Map<string, number>();
  for (const e of sorted) resultCountsByGroup.set(e.quotaGroup, (resultCountsByGroup.get(e.quotaGroup) ?? 0) + 1);

  const pageCount = Math.max(1, Math.ceil(sorted.length / ENDORSEMENTS_PAGE_SIZE));
  const page = parsePage(params.page, pageCount);
  const items = sorted.slice((page - 1) * ENDORSEMENTS_PAGE_SIZE, page * ENDORSEMENTS_PAGE_SIZE).map((e) => ({
    id: e.id,
    officialName: e.officialName,
    role: e.role,
    departmentLabel: departmentLabelWithCode(e.quotaGroup),
    nuanceLabel: nuanceLabelOf(nuanceById.get(e.id), e.nuanceSourceUrl),
  }));

  return {
    publication: summary.publication,
    row,
    byParty,
    noNuance,
    nuanceSources,
    countsByGroup,
    page,
    pageCount,
    query: { q, sort, order, page },
    resultCount: sorted.length,
    resultCountsByGroup,
    items,
  };
}

/** Ligne de l'export Excel (décisions de Pablo du 11/12/2026) ; « — » : non applicable, « Non communiqué » : absent. */
export type EndorsementExportRow = {
  lastName: string;
  firstName: string;
  role: string;
  commune: string;
  department: string;
  party: string;
  nuanceElection: string;
};

/**
 * Périmètre de l'export (décision de Pablo du 11/12/2026) : toute la France (groups null), régions 2016 et groupes hors
 * carte, c'est-à-dire tout groupe connu sans contour (?region=32,975), ou départements (?dep=59,62). fileSuffix complète le nom du fichier.
 */
export type ExportPerimeter = { groups: ReadonlySet<string> | null; fileSuffix: string };

/** Au-delà, le nom du fichier donne le nombre de zones au lieu de leur liste (noms de fichier limités à 255 octets). */
const FILE_SUFFIX_MAX_ITEMS = 8;

/** Texte sans accents ni ponctuation pour un nom de fichier (« Français de l'étranger » → « francais-de-l-etranger »). */
function fileToken(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function splitCodes(value: string): string[] | null {
  const codes = [...new Set(value.split(",").map((code) => code.trim()))];
  return codes.length === 0 || codes.some((code) => code === "") ? null : codes;
}

/** Lit ?region= ou ?dep= de l'adresse de l'export ; message d'erreur si un code est inconnu ou si les deux sont donnés. */
export function parseExportPerimeter(region: string | null, dep: string | null): ExportPerimeter | { error: string } {
  if (region !== null && dep !== null) return { error: "Choisir region ou dep, pas les deux." };
  if (region !== null) {
    const codes = splitCodes(region);
    if (codes === null) return { error: "Paramètre region vide ou mal formé." };
    const groups = new Set<string>();
    const tokens: string[] = [];
    for (const code of codes) {
      const found = REGIONS_2022.find((r) => r.code === code);
      if (found) {
        for (const department of found.departments) groups.add(department);
        tokens.push(code);
      } else if (isKnownGroup(code) && !DEPARTMENT_CODES.includes(code)) {
        // Groupe hors carte : collectivité sans contour ou groupe sans code (src/lib/departments.ts)
        groups.add(code);
        tokens.push(departmentCode(code) ?? fileToken(departmentLabel(code)));
      } else {
        return { error: `Région ou groupe inconnu : ${code}` };
      }
    }
    const suffix = tokens.length > FILE_SUFFIX_MAX_ITEMS ? `${tokens.length}-regions` : tokens.join("-");
    return { groups, fileSuffix: `-region-${suffix}` };
  }
  if (dep !== null) {
    const codes = splitCodes(dep);
    if (codes === null) return { error: "Paramètre dep vide ou mal formé." };
    const unknown = codes.find((code) => !DEPARTMENT_CODES.includes(code));
    if (unknown !== undefined) return { error: `Département inconnu : ${unknown}` };
    codes.sort((a, b) => departmentRank(a) - departmentRank(b));
    const suffix = codes.length > FILE_SUFFIX_MAX_ITEMS ? `${codes.length}-departements` : codes.join("-");
    return { groups: new Set(codes), fileSuffix: `-${suffix}` };
  }
  return { groups: null, fileSuffix: "" };
}

const NOT_APPLICABLE = "—";
const NOT_COMMUNICATED = "Non communiqué";

/**
 * Export Excel de la liste des élus d'un candidat : toutes les lignes retenues par la recherche et le périmètre (régions,
 * groupes hors carte ou départements), dans l'ordre du tri.
 * Parti : libellé de la liste (sans nuance : ENDORSER_NO_NUANCE_LABELS) ; élection d'origine : celle du fichier officiel
 * (« municipales 2020 » pour les petites communes), « — » sans source. null si le slug est inconnu pour l'élection.
 */
export async function getCandidateEndorsementExport(
  electionId: string,
  candidateSlug: string,
  params: ListParams,
  perimeter: ExportPerimeter,
): Promise<{ candidateSlug: string; rows: EndorsementExportRow[] } | null> {
  const list = await loadCandidateList(electionId, candidateSlug, params);
  if (!list) return null;
  const { groups } = perimeter;
  const selected = groups === null ? list.sorted : list.sorted.filter((e) => groups.has(e.quotaGroup));
  const rows = selected.map((e) => ({
    lastName: e.lastName ?? NOT_COMMUNICATED,
    firstName: e.firstName ?? NOT_COMMUNICATED,
    role: e.role,
    commune: e.commune ?? NOT_APPLICABLE,
    department: departmentLabelWithCode(e.quotaGroup),
    party: list.nuanceById.get(e.id)?.party ?? noNuanceLabel(e.nuanceSourceUrl),
    nuanceElection: e.nuanceElection ?? NOT_APPLICABLE,
  }));
  return { candidateSlug: list.row.candidate.slug, rows };
}

/** Parrain dans le panneau d'un département de la carte : nom, mandat, parti ou libellé sans nuance. */
export type GroupEndorser = {
  id: string;
  name: string;
  role: string;
  /** Parti affiché ; sans nuance : libellé « petite commune » ou « Sans nuance officielle » */
  partyLabel: string;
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
      partyLabel: nuance?.party ?? noNuanceLabel(e.nuanceSourceUrl),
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
