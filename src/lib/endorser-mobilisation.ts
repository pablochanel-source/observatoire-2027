// Mobilisation des élus habilités à parrainer, par parti affiché (table EndorserMobilisation).
// Décisions de Pablo du 10/12/2026 (1A, 2A, option D) : cahier-des-charges/etude-parrainages.md §12.
// Calcul : scripts/compute-mobilisation-parrainages-2022.ts. Calculée, non affichée (décision du 11/12/2026, SUIVI.md §4).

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
