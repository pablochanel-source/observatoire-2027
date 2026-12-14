// Import des sondages de la présidentielle 2022 (test du module Sondages) depuis le jeu citoyen NSPPolls.
// Règles : cahier-des-charges/etude-sondages.md (§2 source, §3 modèle, §6 reprise 2022) ; décisions de Pablo du
// 14/12/2026 : 1A (NSPPolls complet), 2A (personnalité testée non candidate = nom en texte), 4A (pollGroup),
// 5B (base des intentions pour la marge), anomalies (liste EXCLUSIONS ci-dessous, option A), commanditaire absent
// de la source = null (option A).
// - Fichier figé à une version précise (commit) et contrôlé par son empreinte SHA-256 : arrêt si le contenu change.
// - Contrôles avant écriture : rien n'est écrit si une seule hypothèse est anormale et absente des listes ci-dessous.
// - Relançable sans doublon : chaque passage remplace, dans une transaction, les sondages 2022 de cette source.
// Usage : npx tsx scripts/import-sondages-2022.ts
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PollRound, PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2022";

/**
 * NSPPolls, flux JSON de la présidentielle, dernière version (commit du 24/04/2022 20:31:23 UTC).
 * Licence Ouverte (fiche data.gouv.fr : https://www.data.gouv.fr/datasets/intention-de-vote-election-presidentielle/).
 * publishedAt = date de cette version : le fichier ne donne pas la date de première publication de chaque sondage.
 */
const SOURCE = {
  url: "https://raw.githubusercontent.com/nsppolls/nsppolls/52ed846e6e37e63b691bab3d5bb4d0a428786aa9/presidentielle.json",
  sha256: "2dabc16a43a730a90616a12725585b73faaa2b1bac614e5c16a34010eaca3d12",
  publishedAt: new Date("2022-04-24T20:31:23Z"),
} as const;

/** Nom publié par NSPPolls → slug des 12 candidats 2022 (prisma/seed.ts). Tout autre nom = personnalité (2A). */
const CANDIDATE_SLUGS: Record<string, string> = {
  "Nathalie Arthaud": "nathalie-arthaud",
  "Fabien Roussel": "fabien-roussel",
  "Emmanuel Macron": "emmanuel-macron",
  "Jean Lassalle": "jean-lassalle",
  "Marine Le Pen": "marine-le-pen",
  "Eric Zemmour": "eric-zemmour",
  "Jean-Luc Mélenchon": "jean-luc-melenchon",
  "Anne Hidalgo": "anne-hidalgo",
  "Yannick Jadot": "yannick-jadot",
  "Valérie Pécresse": "valerie-pecresse",
  "Philippe Poutou": "philippe-poutou",
  "Nicolas Dupont-Aignan": "nicolas-dupont-aignan",
};

const ROUNDS: Record<string, PollRound> = {
  "Premier tour": PollRound.TOUR_1,
  "Deuxième tour": PollRound.TOUR_2,
};

/** Total des intentions d'une hypothèse accepté sans examen (arrondis des instituts). */
const SUM_RANGE = { min: 98, max: 102 } as const;

/**
 * Anomalies de la source relevées le 14/12/2026 et décision de Pablo (SUIVI.md §1).
 * - fragments : hypothèse publiée en double sous le même libellé, avec un seul nom et une autre base ; impossible à
 *   rattacher sans deviner → écartée.
 * - sansNotice : sondage sans lien de notice → écarté (une notice est exigée pour chaque sondage).
 * - totalHorsBornes : hypothèse gardée telle que publiée malgré un total hors bornes.
 */
const EXCLUSIONS = {
  fragments: [
    { poll: "20220117_0120r_ow", round: "Premier tour", hypothesis: null, names: ["Arnaud Montebourg"] },
    { poll: "20220118_0121r_ow", round: "Premier tour", hypothesis: null, names: ["Arnaud Montebourg"] },
    { poll: "20200618_0619_ifp", round: "Premier tour", hypothesis: "Hypothèse Xavier Bertrand", names: ["Fabien Roussel"] },
  ],
  sansNotice: ["20220116_0119r_ow", "20220405_0408r_ow"],
  totalHorsBornes: [{ poll: "20210414_0415_rws", round: "Premier tour", hypothesis: null, total: 96 }],
} as const;

/** candidat null : candidat non nommé d'un parti (ex. « EE-LV », « « ext. gauche » ») ; le libellé du parti tient lieu de nom. */
type SourceCandidate = { candidat: string | null; parti: string[] | null; intentions: number };
type SourceHypothesis = { hypothese: string | null; sous_echantillon: number | null; candidats: SourceCandidate[] };
type SourcePoll = {
  id: string;
  nom_institut: string;
  /** null quand la source n'en donne pas (23 sondages) : « Non communiqué » à l'écran */
  commanditaire: string | null;
  debut_enquete: string;
  fin_enquete: string;
  echantillon: number;
  /** Population à laquelle se rapporte echantillon (« Inscrits sur les listes électorales », « Certains d'aller voter »…) */
  population: string | null;
  lien: string | null;
  tours: { tour: string; hypotheses: SourceHypothesis[] }[];
};

type PollInput = {
  id: string;
  pollGroup: string;
  institute: string;
  sponsor: string | null;
  fieldworkStart: Date;
  fieldworkEnd: Date;
  sampleSize: number;
  samplePopulation: string | null;
  intentionSampleSize: number | null;
  round: PollRound;
  hypothesis: string;
  noticeUrl: string;
  scores: { name: string; value: number }[];
};

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/**
 * Nom enregistré : celui publié ; pour un candidat non nommé (33 scores, Ipsos et Ifop 2021), le libellé du parti tel
 * que publié (choix de Claude du 14/12/2026, à valider) ; chaîne vide si ni l'un ni l'autre (refusé par les contrôles).
 */
function nameOf(c: SourceCandidate): string {
  if (c.candidat !== null) return c.candidat.trim();
  return (c.parti ?? []).map((p) => p.trim()).filter((p) => p !== "").join(", ");
}

function sameNames(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && [...a].sort().every((name, i) => name === [...b].sort()[i]);
}

async function loadSource(): Promise<SourcePoll[]> {
  const response = await fetch(SOURCE.url);
  if (!response.ok) {
    throw new Error(`Téléchargement impossible (${response.status}) : ${SOURCE.url}`);
  }
  const text = await response.text();
  const sha256 = createHash("sha256").update(text).digest("hex");
  if (sha256 !== SOURCE.sha256) {
    throw new Error(`Empreinte inattendue (${sha256}) : le fichier source a changé, contrôles à refaire.`);
  }
  return JSON.parse(text) as SourcePoll[];
}

/** Contrôles et conversion ; lève une erreur listant toutes les anomalies non prévues. */
function convert(source: SourcePoll[]): { polls: PollInput[]; excluded: string[] } {
  const errors: string[] = [];
  const excluded: string[] = [];
  const usedExclusions = new Set<string>();
  const polls: PollInput[] = [];
  const keys = new Set<string>();

  for (const poll of source) {
    const fail = (message: string) => errors.push(`${poll.id} : ${message}`);
    if ((EXCLUSIONS.sansNotice as readonly string[]).includes(poll.id)) {
      if (poll.lien) fail("listé sans notice mais la source donne un lien.");
      usedExclusions.add(`sansNotice|${poll.id}`);
      excluded.push(`${poll.id} (sondage entier, sans lien de notice)`);
      continue;
    }
    const errorCount = errors.length;
    if (!poll.lien || !/^https?:\/\//.test(poll.lien)) fail("lien de notice absent ou invalide.");
    if (!poll.nom_institut?.trim()) fail("institut vide.");
    if (poll.commanditaire !== null && !poll.commanditaire.trim()) fail("commanditaire vide (null attendu si absent).");
    if (!isDate(poll.debut_enquete) || !isDate(poll.fin_enquete) || poll.debut_enquete > poll.fin_enquete) {
      fail("dates de terrain invalides.");
    }
    if (!Number.isInteger(poll.echantillon) || poll.echantillon <= 0) fail("échantillon invalide.");
    if (errors.length > errorCount) continue;

    for (const tour of poll.tours) {
      const round = ROUNDS[tour.tour];
      if (!round) {
        fail(`tour inconnu : ${tour.tour}.`);
        continue;
      }
      for (const h of tour.hypotheses) {
        const names = h.candidats.map(nameOf);
        const fragment = EXCLUSIONS.fragments.find(
          (f) => f.poll === poll.id && f.round === tour.tour && f.hypothesis === h.hypothese && sameNames(f.names, names),
        );
        if (fragment) {
          usedExclusions.add(`fragment|${poll.id}|${tour.tour}|${h.hypothese}|${names.join(",")}`);
          excluded.push(`${poll.id} ${tour.tour} « ${h.hypothese ?? ""} » (${names.join(", ")}, fragment en double)`);
          continue;
        }
        const label = `${tour.tour} « ${h.hypothese ?? ""} »`;
        const key = `${poll.id}|${round}|${h.hypothese ?? ""}`;
        if (keys.has(key)) fail(`${label} : hypothèse en double.`);
        keys.add(key);
        if (names.some((name) => name === "")) fail(`${label} : nom vide.`);
        if (new Set(names).size !== names.length) fail(`${label} : nom en double.`);
        if (round === PollRound.TOUR_2 && names.length !== 2) fail(`${label} : un duel doit avoir 2 noms.`);
        if (h.candidats.some((c) => typeof c.intentions !== "number" || c.intentions < 0 || c.intentions > 100)) {
          fail(`${label} : score hors de 0-100.`);
        }
        if (h.sous_echantillon !== null && !(h.sous_echantillon > 0)) fail(`${label} : base des intentions invalide.`);
        const total = Math.round(h.candidats.reduce((sum, c) => sum + c.intentions, 0) * 100) / 100;
        if (total < SUM_RANGE.min || total > SUM_RANGE.max) {
          const allowed = EXCLUSIONS.totalHorsBornes.find(
            (t) => t.poll === poll.id && t.round === tour.tour && t.hypothesis === h.hypothese && t.total === total,
          );
          if (allowed) usedExclusions.add(`total|${poll.id}|${tour.tour}|${h.hypothese}`);
          else fail(`${label} : total de ${total} %.`);
        }
        polls.push({
          id: randomUUID(),
          pollGroup: poll.id,
          institute: poll.nom_institut.trim(),
          sponsor: poll.commanditaire?.trim() ?? null,
          fieldworkStart: new Date(`${poll.debut_enquete}T00:00:00Z`),
          fieldworkEnd: new Date(`${poll.fin_enquete}T00:00:00Z`),
          sampleSize: poll.echantillon,
          samplePopulation: poll.population?.trim() || null,
          intentionSampleSize: h.sous_echantillon,
          round,
          hypothesis: h.hypothese ?? "",
          noticeUrl: poll.lien ?? "",
          scores: h.candidats.map((c) => ({ name: nameOf(c), value: c.intentions })),
        });
      }
    }
  }

  const expected = EXCLUSIONS.fragments.length + EXCLUSIONS.sansNotice.length + EXCLUSIONS.totalHorsBornes.length;
  if (usedExclusions.size !== expected) {
    errors.push(`${expected - usedExclusions.size} anomalie(s) listée(s) introuvable(s) dans la source : liste à revoir.`);
  }
  if (errors.length > 0) {
    throw new Error(`Import arrêté, rien n'est écrit :\n- ${errors.join("\n- ")}`);
  }
  return { polls, excluded };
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
  const missing = Object.values(CANDIDATE_SLUGS).filter((slug) => !candidateIdBySlug.has(slug));
  if (missing.length > 0) {
    throw new Error(`Candidats absents de la base : ${missing.join(", ")}.`);
  }

  const source = await loadSource();
  const { polls, excluded } = convert(source);
  const scores = polls.flatMap((poll) =>
    poll.scores.map((s) => {
      const slug = CANDIDATE_SLUGS[s.name];
      return {
        pollId: poll.id,
        candidateId: slug ? (candidateIdBySlug.get(slug) ?? null) : null,
        personName: slug ? null : s.name,
        value: s.value,
      };
    }),
  );

  await prisma.$transaction(
    async (tx) => {
      const where = { electionId: election.id, sourceUrl: SOURCE.url };
      await tx.pollScore.deleteMany({ where: { poll: where } });
      await tx.poll.deleteMany({ where });
      await tx.poll.createMany({
        data: polls.map((poll) => ({
          id: poll.id,
          pollGroup: poll.pollGroup,
          institute: poll.institute,
          sponsor: poll.sponsor,
          fieldworkStart: poll.fieldworkStart,
          fieldworkEnd: poll.fieldworkEnd,
          sampleSize: poll.sampleSize,
          samplePopulation: poll.samplePopulation,
          intentionSampleSize: poll.intentionSampleSize,
          round: poll.round,
          hypothesis: poll.hypothesis,
          noticeUrl: poll.noticeUrl,
          electionId: election.id,
          sourceUrl: SOURCE.url,
          publishedAt: SOURCE.publishedAt,
        })),
      });
      await tx.pollScore.createMany({ data: scores });
    },
    { timeout: 120_000 },
  );

  const groups = new Set(polls.map((p) => p.pollGroup));
  const persons = new Set(scores.filter((s) => s.personName).map((s) => s.personName));
  console.log(`Source : ${source.length} sondages.`);
  console.log(
    `Écrit : ${groups.size} sondages, ${polls.length} hypothèses (1er tour ${polls.filter((p) => p.round === PollRound.TOUR_1).length}, 2nd tour ${polls.filter((p) => p.round === PollRound.TOUR_2).length}), ${scores.length} scores dont ${scores.length - scores.filter((s) => s.personName).length} de candidats et ${scores.filter((s) => s.personName).length} de ${persons.size} personnalités.`,
  );
  console.log(`Écarté (${excluded.length}) :\n- ${excluded.join("\n- ")}`);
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
