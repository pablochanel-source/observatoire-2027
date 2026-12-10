// Contrôles de l'import des parrainages 2022 (étape 5 du plan, cahier-des-charges/etude-parrainages.md §7).
// Lecture seule : aucune écriture en base (requêtes de lecture uniquement). Relançable à volonté.
// 1. Totaux par candidat en base contre le fichier source (publication du 07/03/2022) et total de EndorsementPublication.
// 2. Qualification selon la loi n° 62-1292, art. 3, I : au moins 500 présentations, d'élus d'au moins 30 départements
//    ou collectivités (groupes quotaGroup, §3), au plus un dixième (50) retenues par groupe (cahier §2 : « plafond 50 retenues »).
// 3. Confrontation avec la liste de l'article 1er de la décision n° 2022-187 PDR.
// Tout écart est affiché, rien n'est corrigé ; code de sortie 1 s'il y a au moins un écart.
// Usage : npx tsx scripts/controle-parrainages-2022.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { CANDIDATE_SLUGS, SOURCE, downloadText, loadSourceRows } from "./lib/parrainages-2022-source";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2022";

const DECISION_URL = "https://www.conseil-constitutionnel.fr/decision/2022/2022187PDR.htm";

/** Loi n° 62-1292 du 6 novembre 1962, art. 3, I (etude-parrainages.md §3). */
const RULES = {
  minEndorsements: 500,
  minGroups: 30,
  maxRetainedPerGroup: 50, // un dixième des 500 présentations requises
} as const;

/** Noms de l'article 1er de la décision (« Mme Nathalie ARTHAUD, », …, « M. Nicolas DUPONT-AIGNAN. »), sans civilité. */
async function loadDecisionNames(): Promise<string[]> {
  const page = await downloadText(DECISION_URL);
  const start = page.indexOf("arrêtée comme suit");
  const end = page.indexOf("Article 2", start);
  if (start === -1 || end === -1) {
    throw new Error(`Article 1er introuvable dans la décision : ${DECISION_URL}`);
  }
  return [...page.slice(start, end).matchAll(/<p>(?:Mme|M\.) ([^<]+?)[,.]<\/p>/g)].map((m) => m[1]);
}

async function main() {
  const anomalies: string[] = [];

  const election = await prisma.election.findUnique({ where: { slug: ELECTION_SLUG } });
  if (!election) {
    throw new Error(`Élection ${ELECTION_SLUG} absente de la base.`);
  }

  const [rows, decisionNames, candidates, totals, groups, publication] = await Promise.all([
    loadSourceRows(),
    loadDecisionNames(),
    prisma.candidate.findMany({
      where: { electionId: election.id },
      select: { id: true, slug: true, fullName: true },
    }),
    prisma.endorsement.groupBy({
      by: ["candidateId"],
      where: { electionId: election.id },
      _count: { _all: true },
    }),
    prisma.endorsement.groupBy({
      by: ["candidateId", "quotaGroup"],
      where: { electionId: election.id },
      _count: { _all: true },
    }),
    prisma.endorsementPublication.findUnique({
      where: { electionId_publishedAt: { electionId: election.id, publishedAt: SOURCE.publishedAt } },
    }),
  ]);

  // 1. Totaux : fichier source ↔ base.
  const fileCountBySlug = new Map<string, number>();
  for (const r of rows) {
    const slug = CANDIDATE_SLUGS[r["Candidat"]];
    if (slug) fileCountBySlug.set(slug, (fileCountBySlug.get(slug) ?? 0) + 1);
  }
  const dbCountById = new Map(totals.map((t) => [t.candidateId, t._count._all]));

  console.log(`1. Totaux (source : ${SOURCE.url})`);
  if (!publication) {
    anomalies.push("EndorsementPublication du 07/03/2022 absente.");
  } else {
    console.log(`   EndorsementPublication.totalCount ${publication.totalCount} / lignes du fichier ${rows.length}`);
    if (publication.totalCount !== rows.length) {
      anomalies.push(`EndorsementPublication.totalCount ${publication.totalCount} ≠ ${rows.length} lignes dans le fichier.`);
    }
  }
  const unknownInDb = totals.filter((t) => !candidates.some((c) => c.id === t.candidateId));
  if (unknownInDb.length > 0) {
    anomalies.push(`${unknownInDb.length} candidateId de Endorsement absents de Candidate.`);
  }
  for (const slug of Object.values(CANDIDATE_SLUGS)) {
    const candidate = candidates.find((c) => c.slug === slug);
    const fileCount = fileCountBySlug.get(slug) ?? 0;
    const dbCount = candidate ? (dbCountById.get(candidate.id) ?? 0) : 0;
    const ok = candidate !== undefined && fileCount === dbCount;
    console.log(`   ${ok ? "OK " : "ÉCART"} ${slug} : fichier ${fileCount}, base ${dbCount}`);
    if (!candidate) anomalies.push(`Candidat ${slug} absent de la base.`);
    else if (!ok) anomalies.push(`${slug} : ${fileCount} dans le fichier, ${dbCount} en base.`);
  }

  // 2. Qualification (art. 3, I).
  console.log(
    `2. Qualification : ≥ ${RULES.minEndorsements} présentations retenues, ≥ ${RULES.minGroups} groupes, ≤ ${RULES.maxRetainedPerGroup} retenues par groupe`,
  );
  const qualifiedIds = new Set<string>();
  for (const candidate of candidates) {
    const candidateGroups = groups.filter((g) => g.candidateId === candidate.id);
    const total = candidateGroups.reduce((sum, g) => sum + g._count._all, 0);
    const retained = candidateGroups.reduce((sum, g) => sum + Math.min(g._count._all, RULES.maxRetainedPerGroup), 0);
    const largest = candidateGroups.reduce<{ group: string; count: number }>(
      (max, g) => (g._count._all > max.count ? { group: g.quotaGroup, count: g._count._all } : max),
      { group: "", count: 0 },
    );
    const qualified =
      total >= RULES.minEndorsements && candidateGroups.length >= RULES.minGroups && retained >= RULES.minEndorsements;
    if (qualified) qualifiedIds.add(candidate.id);
    console.log(
      `   ${qualified ? "OK " : "NON"} ${candidate.slug} : ${total} présentations, ${candidateGroups.length} groupes, ${retained} retenues après plafond, groupe le plus fourni ${largest.group} (${largest.count})`,
    );
  }

  // 3. Décision n° 2022-187 PDR.
  console.log(`3. Décision n° 2022-187 PDR (${DECISION_URL}) : ${decisionNames.length} candidats à l'article 1er`);
  const dbNames = new Set(candidates.map((c) => c.fullName));
  for (const name of decisionNames) {
    const candidate = candidates.find((c) => c.fullName === name);
    const qualified = candidate !== undefined && qualifiedIds.has(candidate.id);
    console.log(`   ${qualified ? "OK " : "ÉCART"} ${name}`);
    if (!candidate) anomalies.push(`${name} (décision) absent de la base.`);
    else if (!qualified) anomalies.push(`${name} figure dans la décision mais ne remplit pas les conditions en base.`);
  }
  for (const name of dbNames) {
    if (!decisionNames.includes(name)) anomalies.push(`${name} en base mais absent de la décision.`);
  }
  for (const candidate of candidates) {
    if (qualifiedIds.has(candidate.id) && !decisionNames.includes(candidate.fullName)) {
      anomalies.push(`${candidate.fullName} remplit les conditions en base mais n'est pas dans la décision.`);
    }
  }

  console.log(anomalies.length === 0 ? "Résultat : aucun écart." : `Résultat : ${anomalies.length} écart(s) :`);
  for (const a of anomalies) console.log(`   - ${a}`);
  if (anomalies.length > 0) process.exitCode = 1;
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
