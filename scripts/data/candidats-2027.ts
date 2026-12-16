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

/**
 * Photo d'un candidat (même méthode que 2022, prisma/seed.ts) : miniature officielle Wikimedia de 250 px de large,
 * aucune copie chez nous ; auteur et licence tels qu'indiqués sur la page Commons.
 */
export type CandidatePhoto = { url: string; credit: string; license: string; sourceUrl: string };

// Photos (demande de Pablo du 16/12/2026) : image principale Wikidata (P18, rang « préféré » sinon la première), licence
// libre vérifiée sur la page Commons le 16/12/2026 (CC BY, CC BY-SA, CC0) ; pour un recadrage d'une photo Flickr, revue
// de licence (FlickreviewR) validée sur l'original.
export const PHOTOS_2027: Readonly<Record<string, CandidatePhoto>> = {
  "nathalie-arthaud": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Nathalie_Arthaud_%28LO%29_19-05-2024.jpg/250px-Nathalie_Arthaud_%28LO%29_19-05-2024.jpg",
    credit: "Kokluts",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Nathalie_Arthaud_(LO)_19-05-2024.jpg",
  },
  "jean-luc-melenchon": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_%28cropped%29.jpg/250px-Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_%28cropped%29.jpg",
    credit: "jlm2017.fr",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_(cropped).jpg",
  },
  "fabien-roussel": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/Roussel_Fabien_1.jpg/250px-Roussel_Fabien_1.jpg",
    credit: "Zouhair NAKARA",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Roussel_Fabien_1.jpg",
  },
  // Image principale Wikidata sous licence du Parlement européen (pas une licence libre) : portrait CC BY-SA de la
  // catégorie Commons « Raphaël Glucksmann », le plus récent en buste.
  "raphael-glucksmann": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Glucksmann_2026_cropped.jpg/250px-Glucksmann_2026_cropped.jpg",
    credit: "Port!mimi!able",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Glucksmann_2026_cropped.jpg",
  },
  "gabriel-attal": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Gabriel_Attal_2025_%28close_crop%29.jpg/250px-Gabriel_Attal_2025_%28close_crop%29.jpg",
    credit: "Ismail Aissoub",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Gabriel_Attal_2025_(close_crop).jpg",
  },
  "edouard-philippe": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/%C3%89douard_Philippe_2019_%28cropped%29.jpg/250px-%C3%89douard_Philippe_2019_%28cropped%29.jpg",
    credit: "Jacques Paquier",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:%C3%89douard_Philippe_2019_(cropped).jpg",
  },
  "bruno-retailleau": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Bruno_Retailleau_-_Ministre_de_l%27Int%C3%A9rieur_fran%C3%A7ais_%28cropped%29.jpg/250px-Bruno_Retailleau_-_Ministre_de_l%27Int%C3%A9rieur_fran%C3%A7ais_%28cropped%29.jpg",
    credit: "Anthonymontardyfr",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Bruno_Retailleau_-_Ministre_de_l'Int%C3%A9rieur_fran%C3%A7ais_(cropped).jpg",
  },
  "nicolas-dupont-aignan": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Nicolas_Dupont-Aignan%2C_homme_politique_fran%C3%A7ais.jpg/250px-Nicolas_Dupont-Aignan%2C_homme_politique_fran%C3%A7ais.jpg",
    credit: "Debout la France",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Nicolas_Dupont-Aignan,_homme_politique_fran%C3%A7ais.jpg",
  },
  "marine-le-pen": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Marine_Le_Pen_2025_%28cropped%29.jpg/250px-Marine_Le_Pen_2025_%28cropped%29.jpg",
    credit: "Vox España",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Marine_Le_Pen_2025_(cropped).jpg",
  },
  "eric-zemmour": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Portrait_d%27%C3%89ric_Zemmour%2C_avril_2022.jpg/250px-Portrait_d%27%C3%89ric_Zemmour%2C_avril_2022.jpg",
    credit: "Anh De France",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Portrait_d'%C3%89ric_Zemmour,_avril_2022.jpg",
  },
  "david-lisnard": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/David_Lisnard_en_2026.jpg/250px-David_Lisnard_en_2026.jpg",
    credit: "Grégor Sauvagère",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:David_Lisnard_en_2026.jpg",
  },
  "dominique-de-villepin": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Dominique_de_Villepin_%282010%29.jpg/250px-Dominique_de_Villepin_%282010%29.jpg",
    credit: "Georges Seguin (Okki)",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Dominique_de_Villepin_(2010).jpg",
  },
  "francois-asselineau": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Fran%C3%A7ois_ASSELINEAU.jpg/250px-Fran%C3%A7ois_ASSELINEAU.jpg",
    credit: "Union Populaire Républicaine",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Fran%C3%A7ois_ASSELINEAU.jpg",
  },
  "jean-lassalle": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Jean_Lassalle_03_%28cropped%29.jpg/250px-Jean_Lassalle_03_%28cropped%29.jpg",
    credit: "Antoine Lamielle",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Jean_Lassalle_03_(cropped).jpg",
  },
  "natacha-polony": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Natacha_Polony_Cannes_2015.jpg/250px-Natacha_Polony_Cannes_2015.jpg",
    credit: "Georges Biard",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Natacha_Polony_Cannes_2015.jpg",
  },
  "teddy-riner": {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Teddy_Riner_Cannes_2016.jpg/250px-Teddy_Riner_Cannes_2016.jpg",
    credit: "Georges Biard",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Teddy_Riner_Cannes_2016.jpg",
  },
};

/** Cités comme déclarés par la liste LCP du 3/12/2026, retirés depuis (source du retrait). */
export const WITHDRAWN = [
  {
    pollName: "Marine Tondelier",
    sourceUrl: "https://lcp.fr/actualites/presidentielle-2027-les-ecologistes-approuvent-leur-accord-de-coalition-avec-la-france",
  },
] as const;
