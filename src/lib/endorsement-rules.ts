/**
 * Seul endroit où sont définies les règles officielles des parrainages à l'élection présidentielle
 * (chiffres et texte affiché dans les pastilles « i »).
 * Source : loi n° 62-1292 du 6 novembre 1962, article 3, I, version compilée par les services du Conseil constitutionnel
 * (édition du 1er septembre 2021, applicable à 2022) ; analyse : cahier-des-charges/etude-parrainages.md §3.
 * À revérifier dans sa version en vigueur avant le branchement 2027 (etude-parrainages.md §3).
 */
export const ENDORSEMENT_LAW_SOURCE = {
  label: "Loi n° 62-1292 du 6 novembre 1962, article 3, I",
  url: "https://www.conseil-constitutionnel.fr/sites/default/files/2021-11/20211_loi62.pdf",
} as const;

export const ENDORSEMENT_RULES = {
  /** Nombre minimal de présentations */
  minEndorsements: 500,
  /** Nombre minimal de départements ou collectivités d'outre-mer (groupes quotaGroup) */
  minGroups: 30,
  /** Au plus un dixième des 500 présentations requises par département ou collectivité */
  maxRetainedPerGroup: 50,
} as const;

export type EndorsementRuleInfo = {
  id: "min-endorsements" | "min-groups" | "max-per-group";
  title: string;
  /** La règle en une phrase simple */
  sentence: string;
};

export const ENDORSEMENT_RULE_INFOS: readonly EndorsementRuleInfo[] = [
  {
    id: "min-endorsements",
    title: `${ENDORSEMENT_RULES.minEndorsements} présentations`,
    sentence: `Un candidat doit être présenté par au moins ${ENDORSEMENT_RULES.minEndorsements} élus habilités (maires, parlementaires, conseillers départementaux et régionaux…).`,
  },
  {
    id: "min-groups",
    title: `${ENDORSEMENT_RULES.minGroups} départements`,
    sentence: `Ces élus doivent venir d'au moins ${ENDORSEMENT_RULES.minGroups} départements ou collectivités d'outre-mer différents ; les élus des Français de l'étranger et les eurodéputés comptent chacun comme un seul département.`,
  },
  {
    id: "max-per-group",
    title: `${ENDORSEMENT_RULES.maxRetainedPerGroup} au maximum par département`,
    sentence: `Un même département ou une même collectivité ne peut fournir plus d'un dixième des présentations requises, soit ${ENDORSEMENT_RULES.maxRetainedPerGroup} : au-delà, elles ne comptent pas pour atteindre les ${ENDORSEMENT_RULES.minEndorsements}.`,
  },
];

export type EndorsementQuota = {
  /** Présentations publiées */
  total: number;
  /** Présentations qui comptent après le plafond de 50 par groupe */
  retained: number;
  /** Départements ou collectivités représentés (groupes quotaGroup) */
  groups: number;
  /** Groupes ayant fourni plus de 50 présentations */
  cappedGroups: number;
  /** Présentations au-delà du plafond, qui ne comptent pas */
  overCap: number;
  /** Les trois conditions sont remplies */
  qualified: boolean;
};

/** Applique les règles de l'article 3, I aux nombres de présentations de chaque groupe quotaGroup d'un candidat. */
export function computeEndorsementQuota(countsByGroup: readonly number[]): EndorsementQuota {
  const cap = ENDORSEMENT_RULES.maxRetainedPerGroup;
  const total = countsByGroup.reduce((sum, n) => sum + n, 0);
  const retained = countsByGroup.reduce((sum, n) => sum + Math.min(n, cap), 0);
  const groups = countsByGroup.filter((n) => n > 0).length;
  return {
    total,
    retained,
    groups,
    cappedGroups: countsByGroup.filter((n) => n > cap).length,
    overCap: total - retained,
    qualified:
      total >= ENDORSEMENT_RULES.minEndorsements &&
      groups >= ENDORSEMENT_RULES.minGroups &&
      retained >= ENDORSEMENT_RULES.minEndorsements,
  };
}
