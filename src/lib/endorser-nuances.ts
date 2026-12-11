import { PoliticalFamily } from "@/generated/prisma/enums";

/**
 * Nuance politique des élus parrainants : table unique code de nuance → parti affiché → famille (couleur de la barre).
 * Décisions de Pablo du 10/12/2026 (cahier-des-charges/etude-parrainages.md §6 décisions 13 et 14, §9 et §10).
 *
 * Les codes sont ceux des grilles officielles du ministère de l'Intérieur 2017-2021 (législatives 2017, sénatoriales 2017
 * et 2020, municipales 2020, départementales et régionales 2021), préfixes retirés : « L » des listes, « BC- » des binômes
 * (ex. LLR → LR, BC-UG → UG). La nuance est stockée telle que publiée (Endorsement.nuance) ; le préfixe est retiré à la lecture.
 *
 * Libellés : partis désignés par Pablo (RN, LFI, LR, PS, LREM / Renaissance, PCF, Écologistes…) ; nuances sans parti
 * unique : libellé officiel de la grille (circulaire des municipales 2020, annexes 1 et 2 ; grilles des sénatoriales 2020,
 * annexes 1 et 2). Codes dont la grille officielle n'a pas pu être lue (Légifrance et interieur.gouv.fr inaccessibles) :
 * code affiché tel quel, à remplacer par le libellé officiel (point ouvert SUIVI.md §4) : UGE, UCG, UCD, DSV (grille 2021),
 * MP (sénatoriales 2017), NC (municipales 2020, absent de la grille de la circulaire).
 *
 * family null : nuance rangée dans la part grise « Sans nuance officielle », sous-partie « Nuance « Divers » » (DIV, NC).
 * Familles : classement indicatif de l'Observatoire (POLITICAL_FAMILY_NOTICE).
 */
type NuanceParty = { party: string; family: PoliticalFamily | null };

const NUANCE_PARTIES: Readonly<Record<string, NuanceParty>> = {
  // Extrême gauche
  EXG: { party: "Extrême gauche", family: PoliticalFamily.EXTREME_GAUCHE },
  // Gauche
  COM: { party: "PCF", family: PoliticalFamily.GAUCHE },
  FI: { party: "LFI", family: PoliticalFamily.GAUCHE },
  SOC: { party: "PS", family: PoliticalFamily.GAUCHE },
  RDG: { party: "PRG", family: PoliticalFamily.GAUCHE },
  DVG: { party: "Divers gauche", family: PoliticalFamily.GAUCHE },
  UG: { party: "Union de la gauche", family: PoliticalFamily.GAUCHE },
  UGE: { party: "UGE", family: PoliticalFamily.GAUCHE },
  UCG: { party: "UCG", family: PoliticalFamily.GAUCHE },
  // Écologistes
  ECO: { party: "Écologistes", family: PoliticalFamily.ECOLOGISTE },
  VEC: { party: "Écologistes", family: PoliticalFamily.ECOLOGISTE },
  // Centre
  REM: { party: "LREM / Renaissance", family: PoliticalFamily.CENTRE },
  MP: { party: "MP", family: PoliticalFamily.CENTRE },
  MDM: { party: "MoDem", family: PoliticalFamily.CENTRE },
  UDI: { party: "UDI", family: PoliticalFamily.CENTRE },
  UC: { party: "Union du centre", family: PoliticalFamily.CENTRE },
  DVC: { party: "Divers centre", family: PoliticalFamily.CENTRE },
  // Droite
  LR: { party: "LR", family: PoliticalFamily.DROITE },
  DVD: { party: "Divers droite", family: PoliticalFamily.DROITE },
  UD: { party: "Union de la droite", family: PoliticalFamily.DROITE },
  UCD: { party: "UCD", family: PoliticalFamily.DROITE },
  DLF: { party: "DLF", family: PoliticalFamily.DROITE },
  DSV: { party: "DSV", family: PoliticalFamily.DROITE },
  // Extrême droite
  FN: { party: "RN", family: PoliticalFamily.EXTREME_DROITE },
  RN: { party: "RN", family: PoliticalFamily.EXTREME_DROITE },
  EXD: { party: "Extrême droite", family: PoliticalFamily.EXTREME_DROITE },
  UXD: { party: "Union de l'extrême droite", family: PoliticalFamily.EXTREME_DROITE },
  // Sans étiquette (décision du 10/12/2026)
  REG: { party: "Régionaliste", family: PoliticalFamily.SANS_ETIQUETTE },
  GJ: { party: "Gilets jaunes", family: PoliticalFamily.SANS_ETIQUETTE },
  // Part grise, sous-partie « Nuance « Divers » » (décision du 10/12/2026)
  DIV: { party: "Divers", family: null },
  NC: { party: "NC", family: null },
};

/**
 * Code de la grille sans préfixe : « BC- » des binômes, « L » des listes. Un code publié présent tel quel dans la table
 * (ex. LR, individuel) n'est pas raccourci ; aucun code de liste publié n'est lui-même une clé de la table.
 */
function gridCode(published: string): string | null {
  if (published.startsWith("BC-")) return published.slice(3);
  if (published in NUANCE_PARTIES) return published;
  if (published.startsWith("L")) return published.slice(1);
  return null;
}

/** Parti et famille d'une nuance publiée ; erreur si le code est absent de la table. */
export function nuanceParty(published: string): NuanceParty {
  const code = gridCode(published);
  const entry = code === null ? undefined : NUANCE_PARTIES[code];
  if (entry === undefined) {
    throw new Error(`Nuance absente de la table (src/lib/endorser-nuances.ts) : ${published}`);
  }
  return entry;
}

/** Libellés de la barre grise « Sans nuance officielle » (décisions du 10/12/2026), dans l'ordre d'affichage. */
export const NO_NUANCE_LABEL = "Sans nuance officielle";
/** Maire sans nuance d'une commune de moins de 3 500 hab. (décision de Pablo du 11/12/2026) : barre, liste, carte, export. */
export const SMALL_COMMUNE_LABEL = "Commune de moins de 3 500 hab. — pas d'étiquette officielle";
export const NO_NUANCE_PARTS = {
  SMALL_COMMUNE: SMALL_COMMUNE_LABEL,
  DIVERS: "Nuance « Divers »",
  NOT_FOUND: "Non trouvé ou sans source",
} as const;
export type NoNuancePart = keyof typeof NO_NUANCE_PARTS;

/** Libellé affiché pour un élu sans nuance : petite commune (source renseignée, nuance vide) ou « Sans nuance officielle ». */
export const ENDORSER_NO_NUANCE_LABELS: Record<Exclude<NoNuancePart, "DIVERS">, string> = {
  SMALL_COMMUNE: SMALL_COMMUNE_LABEL,
  NOT_FOUND: NO_NUANCE_LABEL,
};

/**
 * Règle de la pastille « i » de la ligne « Commune de moins de 3 500 hab. » (seul endroit du texte). Source : mention en
 * tête du fichier officiel des listes du 1er tour des municipales 2020 (ministère de l'Intérieur, data.gouv.fr), déjà
 * utilisé pour les nuances (scripts/lib/official-files.ts, NUANCE_SOURCES.mun2020Lists1) : « Seules les listes des
 * communes de 3 500 habitants et plus et les chefs-lieux d'arrondissement sont nuancées ».
 */
export const SMALL_COMMUNE_RULE = {
  label: "Commune de moins de 3 500 hab.",
  sentence:
    "Le ministère de l'Intérieur n'attribue pas de nuance politique aux listes et candidats des communes de moins de 3 500 habitants, sauf chefs-lieux d'arrondissement.",
  source: {
    label: "Ministère de l'Intérieur, candidatures du 1er tour des municipales 2020 (data.gouv.fr)",
    url: "https://static.data.gouv.fr/resources/elections-municipales-2020-candidatures-au-1er-tour/20200304-105123/livre-des-listes-et-candidats.txt",
  },
} as const;
