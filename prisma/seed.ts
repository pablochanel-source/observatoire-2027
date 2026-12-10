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
  /** Fichier original sur upload.wikimedia.org (aucune copie dans le dépôt) */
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
const candidates2022: { slug: string; fullName: string; photo: CandidatePhoto | null }[] = [
  {
    slug: "nathalie-arthaud",
    fullName: "Nathalie ARTHAUD",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/6/6b/Nathalie_Arthaud_%28LO%29_19-05-2024.jpg",
      credit: "Kokluts",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Nathalie_Arthaud_(LO)_19-05-2024.jpg",
    },
  },
  {
    slug: "fabien-roussel",
    fullName: "Fabien ROUSSEL",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/a/ae/Roussel_Fabien_1.jpg",
      credit: "Zouhair NAKARA",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Roussel_Fabien_1.jpg",
    },
  },
  {
    slug: "emmanuel-macron",
    fullName: "Emmanuel MACRON",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/3/3c/Emmanuel_Macron_2025_%28cropped%29.jpg",
      credit: "Nebojša Tejić",
      license: "Public domain",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Emmanuel_Macron_2025_(cropped).jpg",
    },
  },
  {
    slug: "jean-lassalle",
    fullName: "Jean LASSALLE",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/1/1f/Jean_Lassalle_03_%28cropped%29.jpg",
      credit: "Antoine Lamielle",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Jean_Lassalle_03_(cropped).jpg",
    },
  },
  {
    slug: "marine-le-pen",
    fullName: "Marine LE PEN",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/8/81/Marine_Le_Pen_2025_%28cropped%29.jpg",
      credit: "Vox España",
      license: "CC0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Marine_Le_Pen_2025_(cropped).jpg",
    },
  },
  {
    slug: "eric-zemmour",
    fullName: "Éric ZEMMOUR",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/8/8c/Portrait_d%27%C3%89ric_Zemmour%2C_avril_2022.jpg",
      credit: "Anh De France",
      license: "CC0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Portrait_d%27%C3%89ric_Zemmour,_avril_2022.jpg",
    },
  },
  {
    slug: "jean-luc-melenchon",
    fullName: "Jean-Luc MÉLENCHON",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/3/3e/Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_%28cropped%29.jpg",
      credit: "jlm2017.fr",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_(cropped).jpg",
    },
  },
  {
    slug: "anne-hidalgo",
    fullName: "Anne HIDALGO",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/1/1f/%28Anne_Hidalgo%29_2020._Jacques_Paquier._P%C3%A9cresse_-_Ollier_-_Hidalgo_%28cropped%29.jpg",
      credit: "Jacques Paquier",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:(Anne_Hidalgo)_2020._Jacques_Paquier._P%C3%A9cresse_-_Ollier_-_Hidalgo_(cropped).jpg",
    },
  },
  {
    slug: "yannick-jadot",
    fullName: "Yannick JADOT",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/d/d0/Yannick_Jadot%2C_2014_%28cropped%29.jpg",
      credit: "greensefa",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Yannick_Jadot,_2014_(cropped).jpg",
    },
  },
  {
    slug: "valerie-pecresse",
    fullName: "Valérie PÉCRESSE",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/1/17/Val%C3%A9rie_P%C3%A9cresse_at_a_2024_Paralympic_Games_media_conference_in_2024_3_%28cropped%29.jpg",
      credit: "Gail Leenstra",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Val%C3%A9rie_P%C3%A9cresse_at_a_2024_Paralympic_Games_media_conference_in_2024_3_(cropped).jpg",
    },
  },
  {
    slug: "philippe-poutou",
    fullName: "Philippe POUTOU",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/1/14/Philippe_Poutou_2020_%28cropped%29.png",
      credit: "Patrice CALATAYU from Bordeaux, France",
      license: "CC BY-SA 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Philippe_Poutou_2020_(cropped).png",
    },
  },
  {
    slug: "nicolas-dupont-aignan",
    fullName: "Nicolas DUPONT-AIGNAN",
    photo: {
      url: "https://upload.wikimedia.org/wikipedia/commons/1/13/Nicolas_Dupont-Aignan%2C_homme_politique_fran%C3%A7ais.jpg",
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
