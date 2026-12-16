// Enregistre les candidats déclarés de la présidentielle 2027 (scripts/data/candidats-2027.ts, décisions de Pablo du
// 16/12/2026). Statut DECLARE ; source : liste LCP des candidatures déclarées. Relançable : chaque candidat est créé ou
// mis à jour par son slug, avec sa photo (PHOTOS_2027) ; un candidat déjà OFFICIEL (liste du Conseil constitutionnel) n'est pas modifié.
// Usage : npx tsx scripts/import-candidats-2027.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { CandidateStatus, PrismaClient } from "../src/generated/prisma/client";
import { DECLARED_CANDIDATES_2027, DECLARED_LIST_SOURCE, NUANCE_SOURCE_URL, PHOTOS_2027 } from "./data/candidats-2027";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2027";

async function main() {
  const election = await prisma.election.findUnique({ where: { slug: ELECTION_SLUG }, select: { id: true } });
  if (!election) {
    throw new Error(`Élection ${ELECTION_SLUG} absente : lancer d'abord npx prisma db seed.`);
  }
  const slugs = DECLARED_CANDIDATES_2027.map((c) => c.slug);
  if (new Set(slugs).size !== slugs.length) {
    throw new Error("Slug en double dans scripts/data/candidats-2027.ts.");
  }
  const withoutPhoto = slugs.filter((slug) => !(slug in PHOTOS_2027));
  if (withoutPhoto.length > 0) {
    throw new Error(`Photo absente de PHOTOS_2027 : ${withoutPhoto.join(", ")}.`);
  }
  const official = await prisma.candidate.findMany({
    where: { electionId: election.id, slug: { in: slugs }, status: CandidateStatus.OFFICIEL },
    select: { slug: true },
  });
  const officialSlugs = new Set(official.map((c) => c.slug));
  const publishedAt = new Date(DECLARED_LIST_SOURCE.publishedAt);

  await prisma.$transaction(
    DECLARED_CANDIDATES_2027.filter((c) => !officialSlugs.has(c.slug)).map((c) => {
      const photo = PHOTOS_2027[c.slug];
      const data = {
        fullName: c.fullName,
        party: c.party,
        politicalNuance: c.nuance,
        politicalNuanceSourceUrl: c.nuance === null ? null : NUANCE_SOURCE_URL,
        politicalFamily: c.family,
        photoUrl: photo.url,
        photoCredit: photo.credit,
        photoLicense: photo.license,
        photoSourceUrl: photo.sourceUrl,
        status: CandidateStatus.DECLARE,
        sourceUrl: DECLARED_LIST_SOURCE.url,
        publishedAt,
      };
      return prisma.candidate.upsert({
        where: { electionId_slug: { electionId: election.id, slug: c.slug } },
        create: { electionId: election.id, slug: c.slug, ...data },
        update: data,
      });
    }),
  );

  console.log(
    `Candidats déclarés 2027 : ${DECLARED_CANDIDATES_2027.length - officialSlugs.size} enregistrés` +
      (officialSlugs.size > 0 ? `, ${officialSlugs.size} déjà officiels laissés tels quels.` : "."),
  );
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
