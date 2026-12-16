// Présidentielle 2027 : candidats déclarés, avant la liste officielle du Conseil constitutionnel (mars 2027).
// Décisions de Pablo du 16/12/2026 (SUIVI.md §1, cahier-des-charges/etude-sondages.md) :
// - D2 option A : une personnalité testée par les sondages qui a déclaré publiquement sa candidature devient un candidat
//   (status DECLARE, couleur de sa famille) ; les autres restent des personnalités, en gris.
// - Référence unique des candidatures déclarées : la liste de LCP (source d'actualité validée), section « Ils ont déjà
//   déclaré leurs candidatures », mise à jour du 3/12/2026. Un retrait sourcé ensuite retire le nom de la liste
//   (Marine Tondelier : ralliement des Écologistes à Jean-Luc Mélenchon le 13/12/2026, voir WITHDRAWN).
// - Famille (classement indicatif de l'Observatoire) : décision du 10/12/2026, grille officielle des nuances la plus
//   récente (circulaire des municipales de 2026, LFI dans le bloc extrême gauche) ; les autres partis gardent leur famille
//   de 2022 (src/lib/political-families.ts). Parti sans nuance officielle : famille proposée par Claude et validée par
//   Pablo nom par nom (option B du 16/12/2026), nuance vide.
// Seuls les noms testés par les sondages 2027 sont listés ici (les autres déclarés pourront être ajoutés avec leur
// propre source). Lancer : npx tsx scripts/import-candidats-2027.ts
import { PoliticalFamily } from "../../src/generated/prisma/enums";

export const DECLARED_LIST_SOURCE = {
  url: "https://lcp.fr/actualites/presidentielle-2027-la-liste-des-candidats-declares-et-potentiels-444932",
  /** Date de mise à jour de l'article (balise dateModified de la page) */
  publishedAt: "2026-12-03T09:19:41+01:00",
} as const;

/** Circulaire du 2/02/2026 (municipales), grille des nuances confirmée par le Conseil d'État le 27/02/2026 (n° 512694). */
export const NUANCE_SOURCE_URL = "https://www.legifrance.gouv.fr/circulaire/id/45645";

export type DeclaredCandidate = {
  slug: string;
  /** Nom affiché, NOM en capitales comme pour 2022 (prisma/seed.ts) */
  fullName: string;
  /** Nom tel que publié dans les notices des sondages (rattachement des scores) */
  pollName: string;
  /** Parti tel que nommé par la liste LCP ; null pour la société civile */
  party: string | null;
  /** Code de nuance de la grille 2026 ; null si le parti n'y figure pas */
  nuance: string | null;
  family: PoliticalFamily;
};

const { EXTREME_GAUCHE, GAUCHE, CENTRE, DROITE, EXTREME_DROITE, SANS_ETIQUETTE } = PoliticalFamily;

export const DECLARED_CANDIDATES_2027: readonly DeclaredCandidate[] = [
  { slug: "nathalie-arthaud", fullName: "Nathalie ARTHAUD", pollName: "Nathalie Arthaud", party: "Lutte ouvrière", nuance: "EXG", family: EXTREME_GAUCHE },
  { slug: "jean-luc-melenchon", fullName: "Jean-Luc MÉLENCHON", pollName: "Jean-Luc Mélenchon", party: "La France insoumise", nuance: "FI", family: EXTREME_GAUCHE },
  { slug: "fabien-roussel", fullName: "Fabien ROUSSEL", pollName: "Fabien Roussel", party: "Parti communiste français", nuance: "COM", family: GAUCHE },
  { slug: "raphael-glucksmann", fullName: "Raphaël GLUCKSMANN", pollName: "Raphaël Glucksmann", party: "Place publique", nuance: "PLP", family: GAUCHE },
  { slug: "gabriel-attal", fullName: "Gabriel ATTAL", pollName: "Gabriel Attal", party: "Renaissance", nuance: "REN", family: CENTRE },
  { slug: "edouard-philippe", fullName: "Édouard PHILIPPE", pollName: "Édouard Philippe", party: "Horizons", nuance: "HOR", family: CENTRE },
  { slug: "bruno-retailleau", fullName: "Bruno RETAILLEAU", pollName: "Bruno Retailleau", party: "Les Républicains", nuance: "LR", family: DROITE },
  { slug: "nicolas-dupont-aignan", fullName: "Nicolas DUPONT-AIGNAN", pollName: "Nicolas Dupont-Aignan", party: "Debout la France", nuance: "DSV", family: DROITE },
  { slug: "marine-le-pen", fullName: "Marine LE PEN", pollName: "Marine Le Pen", party: "Rassemblement national", nuance: "RN", family: EXTREME_DROITE },
  { slug: "eric-zemmour", fullName: "Éric ZEMMOUR", pollName: "Éric Zemmour", party: "Reconquête", nuance: "REC", family: EXTREME_DROITE },
  // Partis absents de la grille officielle : famille proposée par Claude, validée par Pablo (option B du 16/12/2026)
  { slug: "david-lisnard", fullName: "David LISNARD", pollName: "David Lisnard", party: "Nouvelle Énergie", nuance: null, family: DROITE },
  { slug: "dominique-de-villepin", fullName: "Dominique de VILLEPIN", pollName: "Dominique de Villepin", party: "La France humaniste", nuance: null, family: DROITE },
  { slug: "francois-asselineau", fullName: "François ASSELINEAU", pollName: "François Asselineau", party: "Union populaire républicaine", nuance: null, family: DROITE },
  { slug: "jean-lassalle", fullName: "Jean LASSALLE", pollName: "Jean Lassalle", party: "Résistons", nuance: null, family: SANS_ETIQUETTE },
  { slug: "natacha-polony", fullName: "Natacha POLONY", pollName: "Natacha Polony", party: null, nuance: null, family: SANS_ETIQUETTE },
  { slug: "teddy-riner", fullName: "Teddy RINER", pollName: "Teddy Riner", party: null, nuance: null, family: SANS_ETIQUETTE },
];

/** Cités comme déclarés par la liste LCP du 3/12/2026, retirés depuis (source du retrait). */
export const WITHDRAWN = [
  {
    pollName: "Marine Tondelier",
    sourceUrl: "https://lcp.fr/actualites/presidentielle-2027-les-ecologistes-approuvent-leur-accord-de-coalition-avec-la-france",
  },
] as const;
