import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import {
  CandidateStatus,
  DatePrecision,
  ElectionStatus,
  ElectionType,
  PrismaClient,
  type Prisma,
} from "../src/generated/prisma/client";
import { familyFromNuance } from "../src/lib/political-families";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

// Dates vérifiées ligne par ligne dans les textes officiels (voir SUIVI.md).
// endorsementDeadline : 18 h heure de Paris, stockée en UTC.
const elections: Prisma.ElectionCreateInput[] = [
  {
    // Décret n° 2017-223 du 24 février 2017, JORF n° 47 du 24 février 2017 (art. 1 et 4).
    // Date limite des parrainages : décision CC n° 2017-165 PDR, JORF n° 0068 du 21 mars 2017.
    slug: "presidentielle-2017",
    countryCode: "FR",
    type: ElectionType.PRESIDENTIELLE,
    year: 2017,
    round1Date: new Date("2017-04-23"),
    round2Date: new Date("2017-05-07"),
    datePrecision: DatePrecision.JOUR,
    endorsementDeadline: new Date("2017-03-17T17:00:00Z"),
    endorsementDeadlineSourceUrl:
      "https://www.conseil-constitutionnel.fr/decision/2017/2017165PDR.htm",
    status: ElectionStatus.TERMINEE,
    sourceUrl: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000034078580",
    publishedAt: new Date("2017-02-24T00:00:00Z"),
  },
  {
    // Décret n° 2022-66 du 26 janvier 2022, JORF n° 0022 du 27 janvier 2022 (art. 1 et 4).
    // Date limite des parrainages : décision CC n° 2022-187 PDR, JORF n° 0056 du 8 mars 2022.
    slug: "presidentielle-2022",
    countryCode: "FR",
    type: ElectionType.PRESIDENTIELLE,
    year: 2022,
    round1Date: new Date("2022-04-10"),
    round2Date: new Date("2022-04-24"),
    datePrecision: DatePrecision.JOUR,
    endorsementDeadline: new Date("2022-03-04T17:00:00Z"),
    endorsementDeadlineSourceUrl:
      "https://www.conseil-constitutionnel.fr/decision/2022/2022187PDR.htm",
    status: ElectionStatus.TERMINEE,
    sourceUrl: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000045076426",
    publishedAt: new Date("2022-01-27T00:00:00Z"),
  },
  {
    // Compte rendu du Conseil des ministres du 1er juillet 2026 (décret de convocation non publié).
    slug: "presidentielle-2027",
    countryCode: "FR",
    type: ElectionType.PRESIDENTIELLE,
    year: 2027,
    round1Date: new Date("2027-04-18"),
    round2Date: new Date("2027-05-02"),
    datePrecision: DatePrecision.JOUR,
    endorsementDeadline: null,
    endorsementDeadlineSourceUrl: null,
    status: ElectionStatus.A_VENIR,
    sourceUrl:
      "https://www.elysee.fr/emmanuel-macron/2026/07/01/compte-rendu-du-conseil-des-ministres-du-mercredi-1er-juillet-2026",
    publishedAt: new Date("2026-07-01T15:35:00Z"),
  },
];

// Candidats officiels 2022 : décision du Conseil constitutionnel n° 2022-187 PDR du 7 mars 2022,
// article 1er (liste dans l'ordre du tirage au sort), JORF n° 0056 du 8 mars 2022, texte n° 1.
// fullName = nom tel qu'écrit dans la décision, sans la civilité (« M. », « Mme »).
const CANDIDATES_2022_SOURCE = {
  electionSlug: "presidentielle-2022",
  sourceUrl: "https://www.conseil-constitutionnel.fr/decision/2022/2022187PDR.htm",
  publishedAt: new Date("2022-03-08T00:00:00Z"),
} as const;

type CandidatePhoto = {
  /**
   * Miniature officielle Wikimedia à une taille standard (https://w.wiki/GHai), aucune copie chez nous :
   * 250 px de large, plus petite taille standard ≥ 192 px (photo affichée à 64 px CSS, écrans jusqu'à ×3).
   * Wikimedia refuse les fichiers originaux et les tailles non standard demandés depuis un autre site.
   */
  url: string;
  /** Auteur tel qu'indiqué sur la page Commons */
  credit: string;
  /** Licence vérifiée sur la page Commons (CC BY, CC BY-SA, CC0 ou domaine public) */
  license: string;
  /** Page Wikimedia Commons du fichier */
  sourceUrl: string;
};

// Photos : image principale Wikidata (P18, rang « préféré » sinon la première), licence vérifiée une par une
// sur la page Commons le 10/12/2026 ; pour un recadrage, revue de licence Flickr (FlickreviewR) validée sur l'original.
type CandidateParty = {
  /** Parti qui a présenté ou soutenu la candidature */
  name: string;
  /** Site officiel du parti ou communiqué, archive web.archive.org ; null si aucune page archivée lisible ne le confirme */
  sourceUrl: string | null;
  /** Nuance de la grille officielle des législatives 2022 (annexe 1) ; null si le parti n'y figure pas */
  nuance: string | null;
};

// Grille officielle des nuances des législatives 2022 : circulaire du ministère de l'Intérieur NOR INTA2214249C du 13/05/2022,
// annexe 1 (nuance attribuée à chaque parti). Copie PDF signée hébergée par le cabinet Landot : les pages Légifrance
// (circulaire/id/45330 à 45335) ne sont pas lisibles par les outils, ni dans leur archive web (rendu JavaScript).
const NUANCE_GRID_2022_URL = "https://blog.landot-avocats.net/wp-content/uploads/2022/05/circulaire-nuancage-legis-2022-v2.pdf";

const candidates2022: { slug: string; fullName: string; party: CandidateParty; photo: CandidatePhoto | null }[] = [
  {
    slug: "nathalie-arthaud",
    fullName: "Nathalie ARTHAUD",
    party: { name: "Lutte ouvrière", sourceUrl: "https://web.archive.org/web/20220320055235/https://www.lutte-ouvriere.org/", nuance: "DXG" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Nathalie_Arthaud_%28LO%29_19-05-2024.jpg/250px-Nathalie_Arthaud_%28LO%29_19-05-2024.jpg",
      credit: "Kokluts",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Nathalie_Arthaud_(LO)_19-05-2024.jpg",
    },
  },
  {
    slug: "fabien-roussel",
    fullName: "Fabien ROUSSEL",
    party: { name: "Parti communiste français", sourceUrl: "https://web.archive.org/web/20210516115934/https://www.pcf.fr/le_pcf_propose_la_candidature_de_fabien_roussel_l_lection_pr_sidentielle_de_2022", nuance: "COM" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/Roussel_Fabien_1.jpg/250px-Roussel_Fabien_1.jpg",
      credit: "Zouhair NAKARA",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Roussel_Fabien_1.jpg",
    },
  },
  {
    slug: "emmanuel-macron",
    fullName: "Emmanuel MACRON",
    party: { name: "La République en marche", sourceUrl: "https://web.archive.org/web/20220411174925/https://en-marche.fr/articles/actualites/lettre-macron-francais", nuance: "ENS" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Emmanuel_Macron_2025_%28cropped%29.jpg/250px-Emmanuel_Macron_2025_%28cropped%29.jpg",
      credit: "Nebojša Tejić",
      license: "Public domain",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Emmanuel_Macron_2025_(cropped).jpg",
    },
  },
  {
    slug: "jean-lassalle",
    fullName: "Jean LASSALLE",
    party: { name: "Résistons !", sourceUrl: null, nuance: null },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Jean_Lassalle_03_%28cropped%29.jpg/250px-Jean_Lassalle_03_%28cropped%29.jpg",
      credit: "Antoine Lamielle",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Jean_Lassalle_03_(cropped).jpg",
    },
  },
  {
    slug: "marine-le-pen",
    fullName: "Marine LE PEN",
    party: { name: "Rassemblement national", sourceUrl: "https://web.archive.org/web/20220122075423/https://rassemblementnational.fr/agenda/declaration-du-louvre-lancement-de-campagne-presidentielle-de-marine-le-pen/", nuance: "RN" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Marine_Le_Pen_2025_%28cropped%29.jpg/250px-Marine_Le_Pen_2025_%28cropped%29.jpg",
      credit: "Vox España",
      license: "CC0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Marine_Le_Pen_2025_(cropped).jpg",
    },
  },
  {
    slug: "eric-zemmour",
    fullName: "Éric ZEMMOUR",
    party: { name: "Reconquête !", sourceUrl: "https://web.archive.org/web/20211205152454/https://www.parti-reconquete.fr/", nuance: "REC" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Portrait_d%27%C3%89ric_Zemmour%2C_avril_2022.jpg/250px-Portrait_d%27%C3%89ric_Zemmour%2C_avril_2022.jpg",
      credit: "Anh De France",
      license: "CC0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Portrait_d%27%C3%89ric_Zemmour,_avril_2022.jpg",
    },
  },
  {
    slug: "jean-luc-melenchon",
    fullName: "Jean-Luc MÉLENCHON",
    party: { name: "La France insoumise", sourceUrl: "https://web.archive.org/web/20220315114136/https://lafranceinsoumise.fr/", nuance: "FI" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_%28cropped%29.jpg/250px-Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_%28cropped%29.jpg",
      credit: "jlm2017.fr",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_(cropped).jpg",
    },
  },
  {
    slug: "anne-hidalgo",
    fullName: "Anne HIDALGO",
    party: { name: "Parti socialiste", sourceUrl: "https://web.archive.org/web/20220113152419/https://www.parti-socialiste.fr/le_programme_anne_hidalgo", nuance: "SOC" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/%28Anne_Hidalgo%29_2020._Jacques_Paquier._P%C3%A9cresse_-_Ollier_-_Hidalgo_%28cropped%29.jpg/250px-%28Anne_Hidalgo%29_2020._Jacques_Paquier._P%C3%A9cresse_-_Ollier_-_Hidalgo_%28cropped%29.jpg",
      credit: "Jacques Paquier",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:(Anne_Hidalgo)_2020._Jacques_Paquier._P%C3%A9cresse_-_Ollier_-_Hidalgo_(cropped).jpg",
    },
  },
  {
    slug: "yannick-jadot",
    fullName: "Yannick JADOT",
    party: { name: "Europe Écologie Les Verts", sourceUrl: "https://web.archive.org/web/20220313171003/https://www.eelv.fr/", nuance: "ECO" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Yannick_Jadot%2C_2014_%28cropped%29.jpg/250px-Yannick_Jadot%2C_2014_%28cropped%29.jpg",
      credit: "greensefa",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Yannick_Jadot,_2014_(cropped).jpg",
    },
  },
  {
    slug: "valerie-pecresse",
    fullName: "Valérie PÉCRESSE",
    party: { name: "Les Républicains", sourceUrl: null, nuance: "LR" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/Val%C3%A9rie_P%C3%A9cresse_at_a_2024_Paralympic_Games_media_conference_in_2024_3_%28cropped%29.jpg/250px-Val%C3%A9rie_P%C3%A9cresse_at_a_2024_Paralympic_Games_media_conference_in_2024_3_%28cropped%29.jpg",
      credit: "Gail Leenstra",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Val%C3%A9rie_P%C3%A9cresse_at_a_2024_Paralympic_Games_media_conference_in_2024_3_(cropped).jpg",
    },
  },
  {
    slug: "philippe-poutou",
    fullName: "Philippe POUTOU",
    party: { name: "Nouveau Parti anticapitaliste", sourceUrl: "https://web.archive.org/web/20210927154924/http://www.npa2009.org/", nuance: "DXG" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Philippe_Poutou_2020_%28cropped%29.png/250px-Philippe_Poutou_2020_%28cropped%29.png",
      credit: "Patrice CALATAYU from Bordeaux, France",
      license: "CC BY-SA 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Philippe_Poutou_2020_(cropped).png",
    },
  },
  {
    slug: "nicolas-dupont-aignan",
    fullName: "Nicolas DUPONT-AIGNAN",
    party: { name: "Debout la France", sourceUrl: "https://web.archive.org/web/20220410185557/https://www.debout-la-france.fr/actualite/discours-nda-candidat-la-presidentielle-de-2022", nuance: "DSV" },
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Nicolas_Dupont-Aignan%2C_homme_politique_fran%C3%A7ais.jpg/250px-Nicolas_Dupont-Aignan%2C_homme_politique_fran%C3%A7ais.jpg",
      credit: "Debout la France",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Nicolas_Dupont-Aignan,_homme_politique_fran%C3%A7ais.jpg",
    },
  },
];

async function main() {
  for (const election of elections) {
    await prisma.election.upsert({
      where: { slug: election.slug },
      update: election,
      create: election,
    });
    console.log(`Élection ${election.slug} : upsert effectué.`);
  }

  const election2022 = await prisma.election.findUniqueOrThrow({
    where: { slug: CANDIDATES_2022_SOURCE.electionSlug },
  });

  for (const candidate of candidates2022) {
    const data = {
      fullName: candidate.fullName,
      party: candidate.party.name,
      partySourceUrl: candidate.party.sourceUrl,
      politicalNuance: candidate.party.nuance,
      politicalNuanceSourceUrl: candidate.party.nuance === null ? null : NUANCE_GRID_2022_URL,
      politicalFamily: familyFromNuance(candidate.party.nuance),
      photoUrl: candidate.photo?.url ?? null,
      photoCredit: candidate.photo?.credit ?? null,
      photoLicense: candidate.photo?.license ?? null,
      photoSourceUrl: candidate.photo?.sourceUrl ?? null,
      status: CandidateStatus.OFFICIEL,
      sourceUrl: CANDIDATES_2022_SOURCE.sourceUrl,
      publishedAt: CANDIDATES_2022_SOURCE.publishedAt,
    };
    await prisma.candidate.upsert({
      where: { electionId_slug: { electionId: election2022.id, slug: candidate.slug } },
      update: data,
      create: { ...data, slug: candidate.slug, electionId: election2022.id },
    });
  }
  console.log(`Candidats ${CANDIDATES_2022_SOURCE.electionSlug} : ${candidates2022.length} upserts effectués.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
