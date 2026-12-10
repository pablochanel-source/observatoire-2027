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

const candidates2022: { slug: string; fullName: string }[] = [
  { slug: "nathalie-arthaud", fullName: "Nathalie ARTHAUD" },
  { slug: "fabien-roussel", fullName: "Fabien ROUSSEL" },
  { slug: "emmanuel-macron", fullName: "Emmanuel MACRON" },
  { slug: "jean-lassalle", fullName: "Jean LASSALLE" },
  { slug: "marine-le-pen", fullName: "Marine LE PEN" },
  { slug: "eric-zemmour", fullName: "Éric ZEMMOUR" },
  { slug: "jean-luc-melenchon", fullName: "Jean-Luc MÉLENCHON" },
  { slug: "anne-hidalgo", fullName: "Anne HIDALGO" },
  { slug: "yannick-jadot", fullName: "Yannick JADOT" },
  { slug: "valerie-pecresse", fullName: "Valérie PÉCRESSE" },
  { slug: "philippe-poutou", fullName: "Philippe POUTOU" },
  { slug: "nicolas-dupont-aignan", fullName: "Nicolas DUPONT-AIGNAN" },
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
