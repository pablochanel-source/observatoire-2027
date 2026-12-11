// Libellés des départements et des collectivités d'outre-mer, et ordre d'affichage des groupes de parrainages.
// Décision de Pablo du 10/12/2026 (étape 7 du plan parrainages, choix 1B et 4A).
// Source : INSEE, Code officiel géographique 2022, colonne LIBELLE de
//   https://www.insee.fr/fr/statistiques/fichier/6051727/departement_2022.csv (101 départements)
//   https://www.insee.fr/fr/statistiques/fichier/6051727/comer_2022.csv (8 collectivités d'outre-mer)
// plus les 3 groupes sans code de la publication du Conseil constitutionnel (Endorsement.quotaGroup).

/** Groupes de parrainages sans code INSEE, dans leur ordre d'affichage (après les codes). */
export const GROUPS_WITHOUT_CODE = [
  ["FRANCAIS_ETRANGER", "Français de l'étranger"],
  ["PARLEMENT_EUROPEEN", "Parlement européen"],
  // Libellé commun publié par la source pour deux collectivités distinctes (977 et 978)
  ["Saint-Martin / Saint-Barthélémy", "Saint-Martin / Saint-Barthélémy"],
] as const;

/** Code INSEE → libellé, dans l'ordre des codes : 01…19, 2A, 2B, 21…95, 971…989. */
const DEPARTMENTS_BY_CODE: readonly (readonly [string, string])[] = [
  ["01", "Ain"],
  ["02", "Aisne"],
  ["03", "Allier"],
  ["04", "Alpes-de-Haute-Provence"],
  ["05", "Hautes-Alpes"],
  ["06", "Alpes-Maritimes"],
  ["07", "Ardèche"],
  ["08", "Ardennes"],
  ["09", "Ariège"],
  ["10", "Aube"],
  ["11", "Aude"],
  ["12", "Aveyron"],
  ["13", "Bouches-du-Rhône"],
  ["14", "Calvados"],
  ["15", "Cantal"],
  ["16", "Charente"],
  ["17", "Charente-Maritime"],
  ["18", "Cher"],
  ["19", "Corrèze"],
  ["2A", "Corse-du-Sud"],
  ["2B", "Haute-Corse"],
  ["21", "Côte-d'Or"],
  ["22", "Côtes-d'Armor"],
  ["23", "Creuse"],
  ["24", "Dordogne"],
  ["25", "Doubs"],
  ["26", "Drôme"],
  ["27", "Eure"],
  ["28", "Eure-et-Loir"],
  ["29", "Finistère"],
  ["30", "Gard"],
  ["31", "Haute-Garonne"],
  ["32", "Gers"],
  ["33", "Gironde"],
  ["34", "Hérault"],
  ["35", "Ille-et-Vilaine"],
  ["36", "Indre"],
  ["37", "Indre-et-Loire"],
  ["38", "Isère"],
  ["39", "Jura"],
  ["40", "Landes"],
  ["41", "Loir-et-Cher"],
  ["42", "Loire"],
  ["43", "Haute-Loire"],
  ["44", "Loire-Atlantique"],
  ["45", "Loiret"],
  ["46", "Lot"],
  ["47", "Lot-et-Garonne"],
  ["48", "Lozère"],
  ["49", "Maine-et-Loire"],
  ["50", "Manche"],
  ["51", "Marne"],
  ["52", "Haute-Marne"],
  ["53", "Mayenne"],
  ["54", "Meurthe-et-Moselle"],
  ["55", "Meuse"],
  ["56", "Morbihan"],
  ["57", "Moselle"],
  ["58", "Nièvre"],
  ["59", "Nord"],
  ["60", "Oise"],
  ["61", "Orne"],
  ["62", "Pas-de-Calais"],
  ["63", "Puy-de-Dôme"],
  ["64", "Pyrénées-Atlantiques"],
  ["65", "Hautes-Pyrénées"],
  ["66", "Pyrénées-Orientales"],
  ["67", "Bas-Rhin"],
  ["68", "Haut-Rhin"],
  ["69", "Rhône"],
  ["70", "Haute-Saône"],
  ["71", "Saône-et-Loire"],
  ["72", "Sarthe"],
  ["73", "Savoie"],
  ["74", "Haute-Savoie"],
  ["75", "Paris"],
  ["76", "Seine-Maritime"],
  ["77", "Seine-et-Marne"],
  ["78", "Yvelines"],
  ["79", "Deux-Sèvres"],
  ["80", "Somme"],
  ["81", "Tarn"],
  ["82", "Tarn-et-Garonne"],
  ["83", "Var"],
  ["84", "Vaucluse"],
  ["85", "Vendée"],
  ["86", "Vienne"],
  ["87", "Haute-Vienne"],
  ["88", "Vosges"],
  ["89", "Yonne"],
  ["90", "Territoire de Belfort"],
  ["91", "Essonne"],
  ["92", "Hauts-de-Seine"],
  ["93", "Seine-Saint-Denis"],
  ["94", "Val-de-Marne"],
  ["95", "Val-d'Oise"],
  ["971", "Guadeloupe"],
  ["972", "Martinique"],
  ["973", "Guyane"],
  ["974", "La Réunion"],
  ["975", "Saint-Pierre-et-Miquelon"],
  ["976", "Mayotte"],
  ["977", "Saint-Barthélemy"],
  ["978", "Saint-Martin"],
  ["984", "Terres australes et antarctiques françaises"],
  ["986", "Wallis-et-Futuna"],
  ["987", "Polynésie française"],
  ["988", "Nouvelle-Calédonie"],
  ["989", "Clipperton"],
];

/** Ordre d'affichage : codes INSEE, puis Français de l'étranger, Parlement européen, Saint-Martin / Saint-Barthélémy. */
const DISPLAY_ORDER: readonly (readonly [string, string])[] = [...DEPARTMENTS_BY_CODE, ...GROUPS_WITHOUT_CODE];

const LABEL_BY_GROUP = new Map(DISPLAY_ORDER);
const RANK_BY_GROUP = new Map(DISPLAY_ORDER.map(([group], index) => [group, index]));

/** Départements d'outre-mer (DROM) : boutons de recentrage de la carte (décision de Pablo du 11/12/2026, choix 6). */
export const OVERSEAS_DEPARTMENT_CODES: readonly string[] = ["971", "972", "973", "974", "976"];

/** Les 101 départements de departement_2022.csv : métropole (codes à 2 caractères) et DROM. Les autres codes sont des COM. */
export const DEPARTMENT_CODES: readonly string[] = DEPARTMENTS_BY_CODE.map(([code]) => code).filter(
  (code) => code.length === 2 || OVERSEAS_DEPARTMENT_CODES.includes(code),
);

/** Groupes toujours listés hors carte, même à 0 (choix 6 du 11/12/2026) : collectivités sans contour, puis groupes sans code. */
export const OFF_MAP_GROUPS: readonly string[] = ["975", "977", "978", "986", "987", "988", ...GROUPS_WITHOUT_CODE.map(([group]) => group)];

/** Vrai si le groupe (Endorsement.quotaGroup) figure dans la table des libellés. */
export function isKnownGroup(group: string): boolean {
  return LABEL_BY_GROUP.has(group);
}

/** Libellé d'un groupe (Endorsement.quotaGroup) ; erreur si le groupe est inconnu de la table. */
export function departmentLabel(group: string): string {
  const label = LABEL_BY_GROUP.get(group);
  if (label === undefined) {
    throw new Error(`Groupe de département inconnu de la table des libellés : ${group}`);
  }
  return label;
}

const CODED_GROUPS: ReadonlySet<string> = new Set(DEPARTMENTS_BY_CODE.map(([code]) => code));

/** Code INSEE du groupe (« 01 », « 2A », « 975 »…) ; null pour les groupes sans code. */
export function departmentCode(group: string): string | null {
  if (!isKnownGroup(group)) throw new Error(`Groupe de département inconnu de la table des libellés : ${group}`);
  return CODED_GROUPS.has(group) ? group : null;
}

/** Libellé précédé du code (« 01 · Ain », « 2A · Corse-du-Sud ») ; libellé seul pour les groupes sans code. */
export function departmentLabelWithCode(group: string): string {
  const code = departmentCode(group);
  return code === null ? departmentLabel(group) : `${code} · ${departmentLabel(group)}`;
}

/** Rang d'affichage d'un groupe (Endorsement.quotaGroup) ; erreur si le groupe est inconnu de la table. */
export function departmentRank(group: string): number {
  const rank = RANK_BY_GROUP.get(group);
  if (rank === undefined) {
    throw new Error(`Groupe de département inconnu de la table des libellés : ${group}`);
  }
  return rank;
}
