import { PoliticalFamily } from "@/generated/prisma/enums";

/** Mention affichée à côté de toute couleur ou famille politique d'un candidat. */
export const POLITICAL_FAMILY_NOTICE = "Classement indicatif de l'Observatoire";

/**
 * Correspondance nuance officielle → famille politique.
 * Choix éditorial validé par Pablo le 10/12/2026 : la nuance vient de la grille officielle du ministère de l'Intérieur
 * (législatives 2022, circulaire INTA2214249C du 13/05/2022, annexe 1), qui ne regroupe pas les nuances en blocs ;
 * le rattachement de chaque nuance à une famille est donc un classement de l'Observatoire, affiché avec POLITICAL_FAMILY_NOTICE.
 * Une nuance absente de cette table (ou une nuance vide) donne SANS_ETIQUETTE.
 *
 * Décision de Pablo du 10/12/2026 : cette table vaut pour 2022 (LFI reste GAUCHE, grille des législatives 2022).
 * Pour 2027, la famille de chaque parti sera revue à partir de la grille officielle des nuances la plus récente
 * (municipales 2026 : LFI dans le bloc extrême gauche). Appliqué le 16/12/2026 aux candidats déclarés 2027 :
 * scripts/data/candidats-2027.ts (famille enregistrée candidat par candidat, partis sans nuance validés par Pablo).
 */
export const NUANCE_TO_FAMILY: Readonly<Record<string, PoliticalFamily>> = {
  // « Divers extrême gauche » : Lutte ouvrière, NPA… (Arthaud, Poutou)
  DXG: PoliticalFamily.EXTREME_GAUCHE,
  // « Parti communiste français » (Roussel)
  COM: PoliticalFamily.GAUCHE,
  // « La France Insoumise » (Mélenchon) ; GAUCHE pour 2022, à revoir pour 2027 (voir en-tête)
  FI: PoliticalFamily.GAUCHE,
  // « Parti socialiste » (Hidalgo)
  SOC: PoliticalFamily.GAUCHE,
  // « Ecologistes » : Europe Écologie-Les Verts… (Jadot)
  ECO: PoliticalFamily.ECOLOGISTE,
  // « Ensemble ! (Majorité présidentielle) » : Renaissance, Modem, Horizons… (Macron)
  ENS: PoliticalFamily.CENTRE,
  // « Les Républicains » (Pécresse)
  LR: PoliticalFamily.DROITE,
  // « Droite souverainiste » : Debout la France… (Dupont-Aignan)
  DSV: PoliticalFamily.DROITE,
  // « Rassemblement National » (Le Pen)
  RN: PoliticalFamily.EXTREME_DROITE,
  // « Reconquête ! » (Zemmour)
  REC: PoliticalFamily.EXTREME_DROITE,
};

export function familyFromNuance(nuance: string | null): PoliticalFamily {
  return (nuance !== null && NUANCE_TO_FAMILY[nuance]) || PoliticalFamily.SANS_ETIQUETTE;
}

type FamilyStyle = {
  label: string;
  /** Libellé du bouton de filtre de l'écran Parrainages */
  filterLabel: string;
  /** Valeur dans l'adresse (?famille=gauche,ecologiste) */
  slug: string;
  /** Couleur sur fond clair (#ffffff) : contraste ≥ 4,5:1 */
  light: string;
  /** Couleur sur fond sombre (#121318) : contraste ≥ 4,5:1 */
  dark: string;
};

/**
 * Seul endroit où sont définies les couleurs des familles politiques.
 * Contrastes calculés selon WCAG 2.1 (luminance relative), tous ≥ 4,5:1 (AA texte, donc aussi AA graphique 3:1) :
 * clair / sombre : extrême gauche 8,15 / 9,07 ; gauche 5,34 / 6,85 ; écologiste 5,39 / 9,50 ; centre 5,02 / 8,90 ;
 * droite 7,17 / 7,58 ; extrême droite 14,20 / 10,54 ; sans étiquette 6,27 / 7,71.
 */
export const FAMILY_STYLES: Readonly<Record<PoliticalFamily, FamilyStyle>> = {
  [PoliticalFamily.EXTREME_GAUCHE]: { label: "Extrême gauche", filterLabel: "Extrême gauche", slug: "extreme-gauche", light: "#9b1c1c", dark: "#ff9a8f" },
  [PoliticalFamily.GAUCHE]: { label: "Gauche", filterLabel: "Gauche", slug: "gauche", light: "#d0202f", dark: "#ff6f6f" },
  [PoliticalFamily.ECOLOGISTE]: { label: "Écologiste", filterLabel: "Écologistes", slug: "ecologiste", light: "#1a7a3c", dark: "#4fd08f" },
  [PoliticalFamily.CENTRE]: { label: "Centre", filterLabel: "Centre", slug: "centre", light: "#b45309", dark: "#f6a13a" },
  [PoliticalFamily.DROITE]: { label: "Droite", filterLabel: "Droite", slug: "droite", light: "#1f4fbf", dark: "#7fa3ff" },
  [PoliticalFamily.EXTREME_DROITE]: { label: "Extrême droite", filterLabel: "Extrême droite", slug: "extreme-droite", light: "#13285a", dark: "#b4c3ea" },
  [PoliticalFamily.SANS_ETIQUETTE]: { label: "Sans étiquette", filterLabel: "Sans étiquette", slug: "sans-etiquette", light: "#5b6070", dark: "#a2a7b5" },
};

/** Valeur CSS de la couleur d'une famille, qui suit le thème clair ou sombre (color-scheme défini dans globals.css). */
export function familyColor(family: PoliticalFamily): string {
  const style = FAMILY_STYLES[family];
  return `light-dark(${style.light}, ${style.dark})`;
}

/**
 * Ordre d'affichage des familles (boutons du filtre de l'écran Parrainages, décision de Pablo du 10/12/2026),
 * de l'extrême gauche à l'extrême droite, puis sans étiquette.
 */
export const FAMILY_ORDER: readonly PoliticalFamily[] = [
  PoliticalFamily.EXTREME_GAUCHE,
  PoliticalFamily.GAUCHE,
  PoliticalFamily.ECOLOGISTE,
  PoliticalFamily.CENTRE,
  PoliticalFamily.DROITE,
  PoliticalFamily.EXTREME_DROITE,
  PoliticalFamily.SANS_ETIQUETTE,
];

/** Paramètre d'adresse du filtre par famille de l'écran Parrainages. */
export const FAMILY_FILTER_PARAM = "famille";

/**
 * Lit le filtre dans l'adresse (?famille=gauche,ecologiste) : valeurs séparées par des virgules, inconnues ignorées,
 * résultat dans l'ordre de FAMILY_ORDER ; liste vide = aucun filtre (« Tous »).
 */
export function parseFamilyFilter(value: string | string[] | undefined): PoliticalFamily[] {
  const slugs = new Set((Array.isArray(value) ? value.join(",") : (value ?? "")).split(",").map((v) => v.trim()));
  return FAMILY_ORDER.filter((family) => slugs.has(FAMILY_STYLES[family].slug));
}

/** Valeur d'adresse d'une sélection de familles (ordre de FAMILY_ORDER). */
export function familyFilterValue(families: readonly PoliticalFamily[]): string {
  return FAMILY_ORDER.filter((family) => families.includes(family))
    .map((family) => FAMILY_STYLES[family].slug)
    .join(",");
}
