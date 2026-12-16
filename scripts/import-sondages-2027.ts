// Import des sondages de la présidentielle 2027 déjà publiés (étape 9 du module Sondages), depuis le lot relevé dans les
// notices de la Commission des sondages et validé par Pablo le 16/12/2026 (scripts/data/sondages-2027.json).
// Décisions de Pablo du 16/12/2026 (SUIVI.md §1, cahier-des-charges/etude-sondages.md) :
// - import en un lot validé (option A) ; la veille automatique ne démarre qu'à la mise en ligne (décision 6B du 14/12).
// - personnalité qui a déclaré sa candidature = candidat (scripts/data/candidats-2027.ts) ; les autres = nom en texte.
// - Odoxa : scores lus dans le rapport publié par l'institut quand la notice ne les donne pas (sourceUrl = rapport).
// - score publié « < 1 » ou « - » : enregistré à 0 avec belowOne, affiché « < 1 % ».
// - un sondage publié en deux notices (Verian, 10024 et 10035) = un seul pollGroup, chaque hypothèse liée à sa notice.
// Contrôles avant écriture : rien n'est écrit si une seule hypothèse est anormale.
// Relançable sans doublon : chaque passage remplace, dans une transaction, les sondages 2027 de ce lot (par pollGroup).
// Prérequis : npx tsx scripts/import-candidats-2027.ts
// Usage : npx tsx scripts/import-sondages-2027.ts
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PollRound, PrismaClient } from "../src/generated/prisma/client";
import { DECLARED_CANDIDATES_2027 } from "./data/candidats-2027";
import batch from "./data/sondages-2027.json";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2027";

/** Total des intentions d'une hypothèse accepté (arrondis des instituts ; YouGov publie des totaux de 98 à 102). */
const SUM_RANGE = { min: 97, max: 103 } as const;

/** Scores publiés sous le seuil d'affichage de l'institut (OpinionWay « < 1 », Ifop « - ») */
const BELOW_ONE = new Set(["<1", "< 1", "-"]);

type BatchHypothesis = {
  round: number;
  label: string;
  notice: number;
  cdsNumber: string;
  publishedAt: string;
  sourceUrl: string;
  intentionBase: number | null;
  /** [nom tel que publié, score tel que publié] */
  scores: string[][];
};

type BatchPoll = {
  pollGroup: string;
  institute: string;
  sponsor: string | null;
  fieldworkStart: string;
  fieldworkEnd: string;
  sampleSize: number;
  samplePopulation: string | null;
  hypotheses: BatchHypothesis[];
};

type ScoreInput = { name: string; value: number; belowOne: boolean };

const NOTICE_URL = (notice: number) => `https://commission-des-sondages.fr/notices/add/${notice}`;

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function parseScore(published: string): { value: number; belowOne: boolean } | null {
  const text = published.trim();
  if (BELOW_ONE.has(text)) return { value: 0, belowOne: true };
  if (!/^\d{1,3}(,\d{1,2})?$/.test(text)) return null;
  return { value: Number(text.replace(",", ".")), belowOne: false };
}

/** Contrôles et conversion ; lève une erreur listant toutes les anomalies. */
function convert(polls: readonly BatchPoll[]) {
  const errors: string[] = [];
  const rows: {
    id: string;
    poll: BatchPoll;
    h: BatchHypothesis;
    round: PollRound;
    scores: ScoreInput[];
  }[] = [];
  const groups = new Set<string>();
  for (const poll of polls) {
    const fail = (message: string) => errors.push(`${poll.pollGroup} : ${message}`);
    if (groups.has(poll.pollGroup)) fail("pollGroup en double.");
    groups.add(poll.pollGroup);
    if (!poll.institute.trim()) fail("institut vide.");
    if (poll.sponsor !== null && !poll.sponsor.trim()) fail("commanditaire vide (null attendu si absent).");
    if (!isDate(poll.fieldworkStart) || !isDate(poll.fieldworkEnd) || poll.fieldworkStart > poll.fieldworkEnd) {
      fail("dates de terrain invalides.");
    }
    if (!Number.isInteger(poll.sampleSize) || poll.sampleSize <= 0) fail("échantillon invalide.");
    const labels = new Set<string>();
    for (const h of poll.hypotheses) {
      const label = `tour ${h.round} « ${h.label} »`;
      const round = h.round === 1 ? PollRound.TOUR_1 : h.round === 2 ? PollRound.TOUR_2 : null;
      if (round === null) {
        fail(`${label} : tour inconnu.`);
        continue;
      }
      if (labels.has(`${h.round}|${h.label}`)) fail(`${label} : hypothèse en double.`);
      labels.add(`${h.round}|${h.label}`);
      if (!isDate(h.publishedAt) || h.publishedAt < poll.fieldworkEnd) fail(`${label} : date de publication invalide.`);
      if (!/^https:\/\//.test(h.sourceUrl)) fail(`${label} : source invalide.`);
      if (h.intentionBase !== null && !(h.intentionBase > 0)) fail(`${label} : base des intentions invalide.`);
      const scores: ScoreInput[] = [];
      for (const pair of h.scores) {
        if (pair.length !== 2) {
          fail(`${label} : score mal formé (${pair.join(", ")}).`);
          continue;
        }
        const [name, published] = pair;
        const parsed = parseScore(published);
        if (!name.trim()) fail(`${label} : nom vide.`);
        if (parsed === null || parsed.value > 100) fail(`${label} : score illisible pour ${name} (« ${published} »).`);
        else scores.push({ name: name.trim(), ...parsed });
      }
      if (new Set(scores.map((s) => s.name)).size !== scores.length) fail(`${label} : nom en double.`);
      if (round === PollRound.TOUR_2 && scores.length !== 2) fail(`${label} : un duel doit avoir 2 noms.`);
      const total = Math.round(scores.reduce((sum, s) => sum + s.value, 0) * 100) / 100;
      if (total < SUM_RANGE.min || total > SUM_RANGE.max) fail(`${label} : total de ${total} %.`);
      rows.push({ id: randomUUID(), poll, h, round, scores });
    }
    for (const r of [1, 2]) {
      const count = poll.hypotheses.filter((h) => h.round === r).length;
      if (count > 1 && poll.hypotheses.some((h) => h.round === r && h.label === "")) {
        fail(`tour ${r} : libellé vide alors que le sondage teste ${count} hypothèses.`);
      }
    }
  }
  if (errors.length > 0) {
    throw new Error(`Import arrêté, rien n'est écrit :\n- ${errors.join("\n- ")}`);
  }
  return rows;
}

async function main() {
  const election = await prisma.election.findUnique({
    where: { slug: ELECTION_SLUG },
    select: { id: true, candidates: { select: { id: true, slug: true } } },
  });
  if (!election) {
    throw new Error(`Élection ${ELECTION_SLUG} absente : lancer d'abord npx prisma db seed.`);
  }
  const candidateIdBySlug = new Map(election.candidates.map((c) => [c.slug, c.id]));
  const candidateIdByName = new Map<string, string>();
  for (const c of DECLARED_CANDIDATES_2027) {
    const id = candidateIdBySlug.get(c.slug);
    if (!id) throw new Error(`Candidat ${c.slug} absent : lancer d'abord npx tsx scripts/import-candidats-2027.ts.`);
    candidateIdByName.set(c.pollName, id);
  }

  const polls: BatchPoll[] = batch.polls;
  const rows = convert(polls);
  const scores = rows.flatMap((row) =>
    row.scores.map((s) => {
      const candidateId = candidateIdByName.get(s.name) ?? null;
      return { pollId: row.id, candidateId, personName: candidateId ? null : s.name, value: s.value, belowOne: s.belowOne };
    }),
  );

  await prisma.$transaction(
    async (tx) => {
      const where = { electionId: election.id, pollGroup: { in: polls.map((p) => p.pollGroup) } };
      await tx.pollScore.deleteMany({ where: { poll: where } });
      await tx.poll.deleteMany({ where });
      await tx.poll.createMany({
        data: rows.map(({ id, poll, h, round }) => ({
          id,
          electionId: election.id,
          pollGroup: poll.pollGroup,
          institute: poll.institute,
          sponsor: poll.sponsor,
          fieldworkStart: new Date(`${poll.fieldworkStart}T00:00:00Z`),
          fieldworkEnd: new Date(`${poll.fieldworkEnd}T00:00:00Z`),
          sampleSize: poll.sampleSize,
          samplePopulation: poll.samplePopulation,
          intentionSampleSize: h.intentionBase,
          round,
          hypothesis: h.label,
          noticeUrl: NOTICE_URL(h.notice),
          sourceUrl: h.sourceUrl,
          publishedAt: new Date(`${h.publishedAt}T00:00:00Z`),
        })),
      });
      await tx.pollScore.createMany({ data: scores });
    },
    { timeout: 120_000 },
  );

  const persons = new Set(scores.filter((s) => s.personName).map((s) => s.personName));
  console.log(
    `Écrit : ${polls.length} sondages, ${rows.length} hypothèses (1er tour ${rows.filter((r) => r.round === PollRound.TOUR_1).length}, 2nd tour ${rows.filter((r) => r.round === PollRound.TOUR_2).length}), ${scores.length} scores dont ${scores.filter((s) => s.candidateId).length} de candidats déclarés, ${scores.filter((s) => s.personName).length} de ${persons.size} personnalités et ${scores.filter((s) => s.belowOne).length} publiés « < 1 ».`,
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
