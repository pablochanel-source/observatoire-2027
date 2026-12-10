// Mobilisation des élus habilités à parrainer, par parti affiché (table EndorserMobilisation).
// Décisions de Pablo du 10/12/2026 (1A, 2A, option D) : cahier-des-charges/etude-parrainages.md §12.
// Calcul : scripts/compute-mobilisation-parrainages-2022.ts. Fichier sans accès à la base : importé aussi par le script.

/** Catégories de mandat habilité (EndorserMobilisation.category) → libellé. */
export const MOBILISATION_CATEGORIES = {
  MAYOR: "Maires",
  DISTRICT_MAYOR: "Maires d'arrondissement",
  PARIS_COUNCILLOR: "Conseillers de Paris",
  DEPUTY: "Députés",
  SENATOR: "Sénateurs",
  DEPARTMENTAL: "Conseillers départementaux",
  REGIONAL: "Conseillers régionaux et membres des assemblées de Corse, Guyane et Martinique",
} as const;

export type MobilisationCategory = keyof typeof MOBILISATION_CATEGORIES;

/** Taux masqué (« — ») sous ce nombre d'élus habilités (décision 1A). */
export const MOBILISATION_MIN_ELIGIBLE = 20;

export const MOBILISATION_NO_NUANCE_LABEL = "Communes sans nuance";

/** Méthode et limites, en une phrase (pastille « i » du tableau). */
export const MOBILISATION_METHOD =
  "Élus en fonction début 2022 approchés par les dernières élections (2017 à 2021 ; conseillers régionaux d'après le Répertoire national des élus), comptés une fois même s'ils cumulent plusieurs mandats, avec la nuance attribuée par le ministère de l'Intérieur ; les maires des communes de moins de 3 500 habitants n'ont pas de nuance, et les maires délégués, présidents d'intercommunalité, conseillers métropolitains de Lyon, élus des Français de l'étranger, députés européens et élus des autres collectivités d'outre-mer ne sont pas couverts.";

export type MobilisationRowInput = {
  party: string | null;
  category: string;
  eligibleCount: number;
  endorserCount: number;
  sourceUrl: string;
  publishedAt: Date;
};

export type MobilisationParty = {
  party: string;
  eligible: number;
  endorsers: number;
  /** null : moins de MOBILISATION_MIN_ELIGIBLE élus habilités */
  rate: number | null;
};

export type MobilisationSummary = {
  parties: MobilisationParty[];
  /** Maires des communes de moins de 3 500 hab. (sans nuance) */
  noNuance: { eligible: number; endorsers: number; rate: number };
  /** Conseillers régionaux et membres des assemblées uniques non retrouvés dans les candidatures du 1er tour */
  regionalNotFound: { eligible: number; endorsers: number };
  /** Parrains rattachés à un élu habilité */
  endorsersMatched: number;
  sources: { url: string; publishedAt: Date }[];
};

function isCategory(value: string): value is MobilisationCategory {
  return value in MOBILISATION_CATEGORIES;
}

/** Totaux par parti, triés par taux décroissant (taux masqués ensuite, par nombre d'élus). */
export function summarizeMobilisation(rows: MobilisationRowInput[]): MobilisationSummary | null {
  if (rows.length === 0) return null;
  const parties = new Map<string, { eligible: number; endorsers: number }>();
  const noNuance = { eligible: 0, endorsers: 0 };
  const regionalNotFound = { eligible: 0, endorsers: 0 };
  const sources = new Map<string, Date>();
  for (const row of rows) {
    if (!isCategory(row.category)) throw new Error(`Catégorie de mandat inconnue : ${row.category}`);
    sources.set(row.sourceUrl, row.publishedAt);
    let target: { eligible: number; endorsers: number };
    if (row.party !== null) {
      target = parties.get(row.party) ?? { eligible: 0, endorsers: 0 };
      parties.set(row.party, target);
    } else if (row.category === "MAYOR") target = noNuance;
    else if (row.category === "REGIONAL") target = regionalNotFound;
    else throw new Error(`Élus sans nuance inattendus : ${row.category}`);
    target.eligible += row.eligibleCount;
    target.endorsers += row.endorserCount;
  }
  const list: MobilisationParty[] = [...parties].map(([party, t]) => ({
    party,
    ...t,
    rate: t.eligible >= MOBILISATION_MIN_ELIGIBLE ? t.endorsers / t.eligible : null,
  }));
  list.sort(
    (a, b) =>
      Number(a.rate === null) - Number(b.rate === null) ||
      (b.rate ?? 0) - (a.rate ?? 0) ||
      b.eligible - a.eligible ||
      a.party.localeCompare(b.party, "fr"),
  );
  return {
    parties: list,
    noNuance: { ...noNuance, rate: noNuance.eligible > 0 ? noNuance.endorsers / noNuance.eligible : 0 },
    regionalNotFound,
    endorsersMatched: rows.reduce((sum, r) => sum + r.endorserCount, 0),
    sources: [...sources].map(([url, publishedAt]) => ({ url, publishedAt })).sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime()),
  };
}
