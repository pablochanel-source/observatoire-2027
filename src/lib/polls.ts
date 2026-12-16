import prisma from "@/lib/db";
import { CandidateStatus, PollRound, type PoliticalFamily } from "@/generated/prisma/client";
import {
  type AverageWindow,
  averageSeries,
  marginOfError,
  toPollPoints,
  type AveragePoint,
  type HypothesisInput,
  type PollPoint,
} from "@/lib/poll-average";

/** Sujet d'un score : candidat de l'élection ou personnalité testée (décisions 2A du 14/12/2026). */
export type PollSubject =
  | {
      key: string;
      kind: "candidate";
      name: string;
      slug: string;
      family: PoliticalFamily | null;
      /** Miniature Wikimedia (Candidate.photoUrl), null si pas de photo */
      photoUrl: string | null;
      /** Candidature déclarée, avant la liste officielle du Conseil constitutionnel (Candidate.status DECLARE) */
      declared: boolean;
    }
  | { key: string; kind: "person"; name: string };

export type SubjectSeries = {
  subject: PollSubject;
  points: PollPoint[];
  average: AveragePoint[];
  /** Fenêtre de la moyenne, en jours (30 par défaut, 60, 90 ou 120 au choix) */
  windowDays: AverageWindow;
};

/** Chiffres clés d'un sujet au jour `lastTime` (piste A de la page Sondages, choix de Pablo du 14/12/2026). */
export type SubjectSummary = {
  /** Moyenne du jour, null si moins de 3 instituts */
  average: AveragePoint | null;
  /** Moyenne du jour moins celle d'il y a `windowDays` jours, null si l'une des deux manque */
  change: number | null;
  /** Plus bas et plus haut score des sondages des `windowDays` derniers jours (tous instituts), null si aucun */
  recentRange: { min: number; max: number; minBelowOne: boolean } | null;
};

export function summaryOf(series: SubjectSeries, lastTime: number | null): SubjectSummary {
  if (lastTime === null) return { average: null, change: null, recentRange: null };
  const span = series.windowDays * MS_PER_DAY;
  const at = (time: number) => series.average.find((a) => a.date.getTime() === time) ?? null;
  const average = at(lastTime);
  const before = at(lastTime - span);
  const recent = series.points.filter((p) => p.fieldworkEnd.getTime() > lastTime - span && p.values.has(series.subject.key));
  const values = recent.map((p) => p.values.get(series.subject.key) ?? 0);
  const min = Math.min(...values);
  return {
    average,
    change: average && before ? average.value - before.value : null,
    recentRange:
      recent.length > 0
        ? {
            min,
            max: Math.max(...values),
            minBelowOne: recent.some((p) => p.belowOne.has(series.subject.key) && p.values.get(series.subject.key) === min),
          }
        : null,
  };
}

/** Période choisie par dates libres (?du=AAAA-MM-JJ&au=AAAA-MM-JJ), jours inclus, en millisecondes UTC (minuit). */
export type DateRange = { from: number; to: number };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Lit ?du= et ?au= ; null si l'un manque, est mal écrit ou si du est après au. */
export function dateRangeOf(
  du: string | string[] | null | undefined,
  au: string | string[] | null | undefined,
): DateRange | null {
  if (typeof du !== "string" || typeof au !== "string" || !ISO_DAY.test(du) || !ISO_DAY.test(au)) return null;
  const from = Date.parse(`${du}T00:00:00Z`);
  const to = Date.parse(`${au}T00:00:00Z`);
  return Number.isNaN(from) || Number.isNaN(to) || from > to ? null : { from, to };
}

/** Série limitée aux sondages et aux jours de moyenne de la période. */
export function clipSeries(series: SubjectSeries, range: DateRange): SubjectSeries {
  const inside = (time: number) => time >= range.from && time <= range.to;
  return {
    ...series,
    points: series.points.filter((p) => inside(p.fieldworkEnd.getTime())),
    average: series.average.filter((a) => inside(a.date.getTime())),
  };
}

/** Un duel du 2nd tour : ses deux sujets, triés par clé, et le nombre de sondages qui l'ont testé. */
export type DuelSeries = { key: string; subjects: [SubjectSeries, SubjectSeries]; polls: number };

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Pastille « i » de la méthode (kind « method », lien vers « Sources et crédits ») : décisions de Pablo du 14/12/2026
 * (3A, 4A, seuil de 3 instituts, 5B).
 */
export const POLL_METHOD_RULE = {
  label: "moyenne des sondages",
  sentence:
    "Tous les sondages publiés sont affichés. La courbe est la moyenne sur 30 jours (60, 90 ou 120 jours au choix) où chaque institut compte une fois, avec la moyenne de ses sondages de la période ; un sondage qui teste plusieurs hypothèses compte une fois, avec la moyenne de ses hypothèses. Pas de courbe avec moins de 3 instituts. Les marges d'erreur sont calculées à 95 % à partir de l'échantillon, comme dans les notices.",
  sourceLabel: "Sources et crédits",
} as const;

/** Pastille « i » des règles officielles des sondages (loi n° 77-808 du 19 juillet 1977, art. 2, 3 et 11). */
export const POLL_LAW_RULE = {
  label: "règles légales des sondages",
  sentence:
    "Chaque sondage indique son institut, son commanditaire, ses dates, son échantillon et sa marge d'erreur, et sa notice est consultable par tous auprès de la Commission des sondages ; aucun sondage ne peut être publié ni commenté la veille et le jour du vote.",
  source: {
    label: "Loi n° 77-808 du 19 juillet 1977 (Légifrance)",
    url: "https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000522846",
  },
} as const;

type ScoreRow = {
  candidateId: string | null;
  personName: string | null;
  candidate: {
    fullName: string;
    slug: string;
    politicalFamily: PoliticalFamily | null;
    photoUrl: string | null;
    status: CandidateStatus;
  } | null;
};

function subjectOf(score: ScoreRow): PollSubject {
  if (score.candidateId && score.candidate) {
    return {
      key: `c:${score.candidateId}`,
      kind: "candidate",
      name: score.candidate.fullName,
      slug: score.candidate.slug,
      family: score.candidate.politicalFamily,
      photoUrl: score.candidate.photoUrl,
      declared: score.candidate.status === CandidateStatus.DECLARE,
    };
  }
  if (score.personName) return { key: `p:${score.personName}`, kind: "person", name: score.personName };
  throw new Error("Score sans candidat ni personnalité (contrainte PollScore_one_subject_check).");
}

const SCORE_SELECT = {
  candidateId: true,
  personName: true,
  value: true,
  belowOne: true,
  candidate: { select: { fullName: true, slug: true, politicalFamily: true, photoUrl: true, status: true } },
} as const;

/**
 * Filtre de la réserve électorale : pendant la plage, seuls les sondages publiés avant son début comptent
 * (src/lib/electoral-reserve.ts). null : pas de réserve en cours.
 */
function reserveWhere(publishedBefore: Date | null) {
  return publishedBefore === null ? {} : { publishedAt: { lt: publishedBefore } };
}

async function loadHypotheses(electionId: string, round: PollRound, publishedBefore: Date | null) {
  const polls = await prisma.poll.findMany({
    where: { electionId, round, ...reserveWhere(publishedBefore) },
    select: {
      pollGroup: true,
      institute: true,
      sponsor: true,
      fieldworkStart: true,
      fieldworkEnd: true,
      sampleSize: true,
      samplePopulation: true,
      scores: { select: SCORE_SELECT },
    },
  });
  const details = new Map<string, PollDetail>();
  for (const poll of polls) {
    const known = details.get(poll.pollGroup);
    details.set(poll.pollGroup, {
      sponsor: poll.sponsor,
      fieldworkStart: poll.fieldworkStart,
      sampleSize: poll.sampleSize,
      samplePopulation: poll.samplePopulation,
      hypotheses: (known?.hypotheses ?? 0) + 1,
    });
  }
  const subjects = new Map<string, PollSubject>();
  const hypotheses: HypothesisInput[] = polls.map((poll) => ({
    pollGroup: poll.pollGroup,
    institute: poll.institute,
    fieldworkEnd: poll.fieldworkEnd,
    scores: new Map(
      poll.scores.map((score) => {
        const subject = subjectOf(score);
        subjects.set(subject.key, subject);
        return [subject.key, score.value.toNumber()] as const;
      }),
    ),
    belowOne: new Set(poll.scores.filter((score) => score.belowOne).map((score) => subjectOf(score).key)),
  }));
  return { hypotheses, subjects, details };
}

/** Mentions d'un sondage communes à toutes ses hypothèses (vérifié sur les données 2022 : seule la base des intentions varie). */
export type PollDetail = {
  sponsor: string | null;
  fieldworkStart: Date;
  sampleSize: number;
  samplePopulation: string | null;
  /** Nombre d'hypothèses du sondage pour ce tour */
  hypotheses: number;
};

function seriesOf(points: PollPoint[], subject: PollSubject, windowDays: AverageWindow): SubjectSeries {
  return {
    subject,
    points: points.filter((p) => p.values.has(subject.key)),
    average: averageSeries(points, subject.key, windowDays),
    windowDays,
  };
}

export type FirstRoundView = {
  /** Sujets encore testés : au moins un sondage dans la fenêtre de la moyenne qui finit au dernier sondage */
  current: SubjectSeries[];
  /** Sujets qui ne sont plus testés, avec la date de leur dernier sondage */
  former: { subject: PollSubject; lastPoll: Date }[];
  /** Tous les sujets (encore testés puis plus testés), pour la comparaison de deux instituts */
  all: SubjectSeries[];
  pollCount: number;
  /** Instituts du tour, par ordre alphabétique */
  institutes: string[];
  lastPoll: Date | null;
  /** pollGroup → mentions du sondage (bulle d'information des points du graphique) */
  details: ReadonlyMap<string, PollDetail>;
};

function institutesOf(points: readonly PollPoint[]): string[] {
  return [...new Set(points.map((p) => p.institute))].sort((a, b) => a.localeCompare(b, "fr"));
}

/**
 * 1er tour : une série par candidat (points de chaque sondage et moyenne quotidienne). Le graphique ne montre que les
 * sujets encore testés (choix de Claude du 14/12/2026, à valider) ; ordre : moyenne la plus récente décroissante, puis
 * dernier point, puis nom (ordre factuel, sans choix éditorial).
 */
export async function getFirstRoundView(
  electionId: string,
  publishedBefore: Date | null,
  windowDays: AverageWindow,
): Promise<FirstRoundView> {
  const { hypotheses, subjects, details } = await loadHypotheses(electionId, PollRound.TOUR_1, publishedBefore);
  const points = toPollPoints(hypotheses);
  const lastTime = points.length > 0 ? Math.max(...points.map((p) => p.fieldworkEnd.getTime())) : null;
  // Seuls les candidats ont une carte, une courbe et une moyenne (décision de Pablo du 16/12/2026, option A) ; les
  // personnalités testées restent dans le détail de chaque sondage, tel que publié.
  const all = [...subjects.values()]
    .filter((subject) => subject.kind === "candidate")
    .map((subject) => seriesOf(points, subject, windowDays));
  const lastOf = (s: SubjectSeries) => Math.max(...s.points.map((p) => p.fieldworkEnd.getTime()));
  const isCurrent = (s: SubjectSeries) => lastTime !== null && lastOf(s) > lastTime - windowDays * MS_PER_DAY;
  const latestValue = (s: SubjectSeries) => {
    const avg = s.average.at(-1);
    if (avg && lastTime !== null && avg.date.getTime() === lastTime) return avg.value;
    return -1;
  };
  const lastPointValue = (s: SubjectSeries) => {
    const last = [...s.points].sort((a, b) => b.fieldworkEnd.getTime() - a.fieldworkEnd.getTime())[0];
    return last?.values.get(s.subject.key) ?? -1;
  };
  const current = all
    .filter(isCurrent)
    .sort(
      (a, b) =>
        latestValue(b) - latestValue(a) ||
        lastPointValue(b) - lastPointValue(a) ||
        a.subject.name.localeCompare(b.subject.name, "fr"),
    );
  const former = all
    .filter((s) => !isCurrent(s))
    .map((s) => ({ subject: s.subject, lastPoll: new Date(lastOf(s)) }))
    .sort((a, b) => b.lastPoll.getTime() - a.lastPoll.getTime() || a.subject.name.localeCompare(b.subject.name, "fr"));
  return {
    current,
    former,
    all: [
      ...current,
      ...all.filter((s) => !isCurrent(s)).sort((a, b) => a.subject.name.localeCompare(b.subject.name, "fr")),
    ],
    pollCount: points.length,
    institutes: institutesOf(points),
    lastPoll: lastTime !== null ? new Date(lastTime) : null,
    details,
  };
}

export type SecondRoundView = {
  /** Duels testés, du plus testé au moins testé, puis par nom */
  duels: DuelSeries[];
  pollCount: number;
  /** Instituts du tour, par ordre alphabétique */
  institutes: string[];
  lastPoll: Date | null;
  /** pollGroup → mentions du sondage (bulle d'information des points du graphique) */
  details: ReadonlyMap<string, PollDetail>;
};

/**
 * 2nd tour : une série par duel testé, chaque duel calculé sur ses seuls sondages (tours strictement séparés). Ordre :
 * nombre de sondages décroissant, puis noms (ordre factuel). Le duel réel en tête après le 1er tour viendra avec les
 * résultats officiels (aucun résultat enregistré à ce jour).
 */
export async function getSecondRoundView(
  electionId: string,
  publishedBefore: Date | null,
  windowDays: AverageWindow,
): Promise<SecondRoundView> {
  const { hypotheses, subjects, details } = await loadHypotheses(electionId, PollRound.TOUR_2, publishedBefore);
  const byDuel = new Map<string, HypothesisInput[]>();
  for (const h of hypotheses) {
    const keys = [...h.scores.keys()].sort();
    if (keys.length !== 2) throw new Error(`Sondage ${h.pollGroup} : un duel doit avoir 2 sujets.`);
    const duelKey = keys.join("|");
    byDuel.set(duelKey, [...(byDuel.get(duelKey) ?? []), h]);
  }
  // Seuls les duels entre candidats ont une carte et une courbe (décision de Pablo du 16/12/2026, option A)
  const duels = [...byDuel]
    .filter(([duelKey]) => duelKey.split("|").every((key) => subjects.get(key)?.kind === "candidate"))
    .map(([duelKey, duelHypotheses]): DuelSeries => {
      const points = toPollPoints(duelHypotheses);
      const [a, b] = duelKey
        .split("|")
        .map((key) => {
          const subject = subjects.get(key);
          if (!subject) throw new Error(`Sujet inconnu : ${key}.`);
          return seriesOf(points, subject, windowDays);
        })
        .sort(
          (x, y) =>
            (y.average.at(-1)?.value ?? -1) - (x.average.at(-1)?.value ?? -1) ||
            x.subject.name.localeCompare(y.subject.name, "fr"),
        );
      return { key: duelKey, subjects: [a, b], polls: points.length };
    })
    .sort(
      (x, y) =>
        y.polls - x.polls ||
        `${x.subjects[0].subject.name} ${x.subjects[1].subject.name}`.localeCompare(
          `${y.subjects[0].subject.name} ${y.subjects[1].subject.name}`,
          "fr",
        ),
    );
  const points = toPollPoints(hypotheses);
  const lastTime = points.length > 0 ? Math.max(...points.map((p) => p.fieldworkEnd.getTime())) : null;
  return {
    duels,
    pollCount: points.length,
    institutes: institutesOf(points),
    lastPoll: lastTime !== null ? new Date(lastTime) : null,
    details,
  };
}

/** Sondages listés par page (liste de tous les sondages, du plus récent au plus ancien). */
export const POLLS_PER_PAGE = 20;

export type PollCard = {
  pollGroup: string;
  institute: string;
  /** null : « Non communiqué » (décision du 14/12/2026) */
  sponsor: string | null;
  buyer: string | null;
  fieldworkStart: Date;
  fieldworkEnd: Date;
  sampleSize: number;
  samplePopulation: string | null;
  noticeUrl: string;
  /**
   * Rapport de l'institut d'où viennent les scores quand la notice ne les donne pas (Odoxa 2027, décision de Pablo du
   * 16/12/2026) ; null si les scores viennent de la notice ou d'un jeu de données commun à plusieurs sondages (NSPPolls).
   */
  reportUrl: string | null;
  /** Date de publication enregistrée (2027 : 1re publication ; 2022 : date du fichier NSPPolls, non affichée) */
  publishedAt: Date;
  hypotheses: {
    label: string;
    /** Notice de l'hypothèse : un sondage publié en deux notices (Verian 2025) en a une par hypothèse */
    noticeUrl: string;
    /** belowOne : publié « < 1 », value vaut 0 et la marge n'est pas calculée */
    scores: { subject: PollSubject; value: number; belowOne: boolean; margin: number | null }[];
  }[];
};

/**
 * Une page de la liste des sondages d'un tour, limitée aux instituts choisis (null : tous). `requestedPage` commence à
 * 1 ; une page hors limites est ramenée à 1.
 */
/** Filtre commun à la liste des sondages et à l'export : instituts, sujets testés, réserve électorale. */
function pollFilter(
  institutes: readonly string[] | null,
  subjectKeys: readonly string[] | null,
  subjectMatch: "any" | "all",
  publishedBefore: Date | null,
) {
  const candidateIds = (subjectKeys ?? []).filter((k) => k.startsWith("c:")).map((k) => k.slice(2));
  const personNames = (subjectKeys ?? []).filter((k) => k.startsWith("p:")).map((k) => k.slice(2));
  return {
    ...(institutes === null ? {} : { institute: { in: [...institutes] } }),
    ...(subjectKeys === null
      ? {}
      : subjectMatch === "any"
        ? { scores: { some: { OR: [{ candidateId: { in: candidateIds } }, { personName: { in: personNames } }] } } }
        : {
            AND: [
              ...candidateIds.map((id) => ({ scores: { some: { candidateId: id } } })),
              ...personNames.map((name) => ({ scores: { some: { personName: name } } })),
            ],
          }),
    ...reserveWhere(publishedBefore),
  };
}

export async function getPollCards(
  electionId: string,
  round: PollRound,
  requestedPage: number,
  institutes: readonly string[] | null,
  publishedBefore: Date | null,
  /** Seulement les sondages qui testent au moins un de ces sujets (clés « c:… » ou « p:… ») ; null : tous */
  subjectKeys: readonly string[] | null = null,
  /** "all" : seulement les sondages qui testent tous ces sujets (un duel du 2nd tour) */
  subjectMatch: "any" | "all" = "any",
): Promise<{ cards: PollCard[]; total: number; page: number; totalPages: number }> {
  const instituteWhere = pollFilter(institutes, subjectKeys, subjectMatch, publishedBefore);
  const groups = await prisma.poll.groupBy({
    by: ["pollGroup"],
    where: { electionId, round, ...instituteWhere },
    _max: { fieldworkEnd: true },
    orderBy: [{ _max: { fieldworkEnd: "desc" } }, { pollGroup: "desc" }],
  });
  const totalPages = Math.max(1, Math.ceil(groups.length / POLLS_PER_PAGE));
  const page = requestedPage >= 1 && requestedPage <= totalPages ? requestedPage : 1;
  const pageGroups = groups.slice((page - 1) * POLLS_PER_PAGE, page * POLLS_PER_PAGE).map((g) => g.pollGroup);
  const rows = await prisma.poll.findMany({
    where: { electionId, round, pollGroup: { in: pageGroups }, ...reserveWhere(publishedBefore) },
    select: {
      pollGroup: true,
      institute: true,
      sponsor: true,
      buyer: true,
      fieldworkStart: true,
      fieldworkEnd: true,
      sampleSize: true,
      samplePopulation: true,
      intentionSampleSize: true,
      noticeUrl: true,
      publishedAt: true,
      hypothesis: true,
      sourceUrl: true,
      scores: { select: SCORE_SELECT },
    },
    // Un sondage publié en deux notices (Verian 2025) : les hypothèses de la première notice d'abord
    orderBy: [{ publishedAt: "asc" }, { hypothesis: "asc" }],
  });
  // Une source propre à un seul sondage, autre que sa notice, est le rapport de l'institut
  const reportSources = await prisma.poll.groupBy({
    by: ["sourceUrl", "pollGroup"],
    where: { electionId, sourceUrl: { in: [...new Set(rows.filter((r) => r.sourceUrl !== r.noticeUrl).map((r) => r.sourceUrl))] } },
  });
  const pollsPerSource = new Map<string, number>();
  for (const r of reportSources) pollsPerSource.set(r.sourceUrl, (pollsPerSource.get(r.sourceUrl) ?? 0) + 1);
  const cards = pageGroups.map((group): PollCard => {
    const hypotheses = rows.filter((r) => r.pollGroup === group);
    const first = hypotheses[0];
    const base = (h: (typeof hypotheses)[number]) => h.intentionSampleSize?.toNumber() ?? null;
    return {
      pollGroup: group,
      institute: first.institute,
      sponsor: first.sponsor,
      buyer: first.buyer,
      fieldworkStart: first.fieldworkStart,
      fieldworkEnd: first.fieldworkEnd,
      sampleSize: first.sampleSize,
      samplePopulation: first.samplePopulation,
      noticeUrl: first.noticeUrl,
      reportUrl: first.sourceUrl !== first.noticeUrl && pollsPerSource.get(first.sourceUrl) === 1 ? first.sourceUrl : null,
      publishedAt: first.publishedAt,
      hypotheses: hypotheses.map((h) => ({
        label: h.hypothesis,
        noticeUrl: h.noticeUrl,
        scores: h.scores
          .map((score) => {
            const value = score.value.toNumber();
            return {
              subject: subjectOf(score),
              value,
              belowOne: score.belowOne,
              margin: score.belowOne ? null : marginOfError(value, base(h)),
            };
          })
          .sort((a, b) => b.value - a.value || a.subject.name.localeCompare(b.subject.name, "fr")),
      })),
    };
  });
  return { cards, total: groups.length, page, totalPages };
}

/** Sources distinctes des sondages de l'élection (page « Sources et crédits »). */
/** Notices de la Commission des sondages (site officiel) */
export const POLL_NOTICES_URL = "https://commission-des-sondages.fr/notices/";

export type PollSources = {
  /** Sondages dont les scores viennent de leur notice de la Commission des sondages (2027) */
  fromNotices: number;
  /** Jeux de données communs à plusieurs sondages (NSPPolls 2022), avec la date de la version reprise */
  datasets: { sourceUrl: string; publishedAt: Date; polls: number }[];
  /** Rapports d'institut d'où viennent les scores quand la notice ne les donne pas (Odoxa 2027) */
  reports: { sourceUrl: string; institute: string; publishedAt: Date }[];
};

export async function getPollSources(electionId: string): Promise<PollSources> {
  const rows = await prisma.poll.findMany({
    where: { electionId },
    distinct: ["pollGroup", "sourceUrl"],
    select: { pollGroup: true, institute: true, sourceUrl: true, noticeUrl: true, publishedAt: true },
    orderBy: { publishedAt: "desc" },
  });
  const notices = new Set(rows.filter((r) => r.sourceUrl === r.noticeUrl).map((r) => r.pollGroup));
  const bySource = new Map<string, typeof rows>();
  for (const r of rows.filter((row) => row.sourceUrl !== row.noticeUrl)) {
    bySource.set(r.sourceUrl, [...(bySource.get(r.sourceUrl) ?? []), r]);
  }
  const external = [...bySource.entries()];
  const reportGroups = new Set(external.filter(([, list]) => list.length === 1).map(([, [r]]) => r.pollGroup));
  return {
    fromNotices: [...notices].filter((group) => !reportGroups.has(group)).length,
    datasets: external
      .filter(([, list]) => list.length > 1)
      .map(([sourceUrl, list]) => ({ sourceUrl, publishedAt: list[0].publishedAt, polls: list.length })),
    reports: external
      .filter(([, list]) => list.length === 1)
      .map(([sourceUrl, [r]]) => ({ sourceUrl, institute: r.institute, publishedAt: r.publishedAt })),
  };
}

/** Élection la plus récente, autre que celle donnée, qui a des sondages (lien de la page Sondages encore vide). */
export async function getLatestOtherElectionWithPolls(electionId: string) {
  return prisma.election.findFirst({
    where: { id: { not: electionId }, polls: { some: {} } },
    orderBy: { round1Date: "desc" },
    select: { slug: true, type: true, year: true },
  });
}

/** Une ligne de l'onglet « Sondages » de l'export : un score d'une hypothèse d'un sondage (décision de Pablo du 15/12/2026). */
export type PollExportRow = {
  pollGroup: string;
  institute: string;
  sponsor: string | null;
  buyer: string | null;
  fieldworkStart: Date;
  fieldworkEnd: Date;
  sampleSize: number;
  samplePopulation: string | null;
  intentionSampleSize: number | null;
  hypothesis: string;
  subject: PollSubject;
  value: number;
  /** Publié « < 1 » : value vaut 0 */
  belowOne: boolean;
  margin: number | null;
  noticeUrl: string;
  sourceUrl: string;
};

/**
 * Tous les scores des sondages d'un tour, avec les filtres de la page (instituts, sujets) ; du plus récent au plus
 * ancien. Avec des sujets demandés, seuls leurs scores sont gardés.
 */
export async function getPollExportRows(
  electionId: string,
  round: PollRound,
  institutes: readonly string[] | null,
  publishedBefore: Date | null,
  subjectKeys: readonly string[] | null,
  subjectMatch: "any" | "all",
): Promise<PollExportRow[]> {
  const polls = await prisma.poll.findMany({
    where: { electionId, round, ...pollFilter(institutes, subjectKeys, subjectMatch, publishedBefore) },
    select: {
      pollGroup: true,
      institute: true,
      sponsor: true,
      buyer: true,
      fieldworkStart: true,
      fieldworkEnd: true,
      sampleSize: true,
      samplePopulation: true,
      intentionSampleSize: true,
      hypothesis: true,
      noticeUrl: true,
      sourceUrl: true,
      scores: { select: SCORE_SELECT },
    },
    orderBy: [{ fieldworkEnd: "desc" }, { pollGroup: "desc" }, { hypothesis: "asc" }],
  });
  const wanted = subjectKeys === null ? null : new Set(subjectKeys);
  return polls.flatMap((poll) => {
    const base = poll.intentionSampleSize?.toNumber() ?? null;
    // 2nd tour : une hypothèse est un duel ; avec un duel demandé, on ne garde que ses hypothèses
    const scores = poll.scores.map((score) => ({
      subject: subjectOf(score),
      value: score.value.toNumber(),
      belowOne: score.belowOne,
    }));
    if (
      subjectMatch === "all" &&
      wanted !== null &&
      !(scores.length === wanted.size && scores.every((sc) => wanted.has(sc.subject.key)))
    ) {
      return [];
    }
    return scores
      .filter((sc) => wanted === null || wanted.has(sc.subject.key))
      .sort((a, b) => b.value - a.value)
      .map(
        (sc): PollExportRow => ({
          pollGroup: poll.pollGroup,
          institute: poll.institute,
          sponsor: poll.sponsor,
          buyer: poll.buyer,
          fieldworkStart: poll.fieldworkStart,
          fieldworkEnd: poll.fieldworkEnd,
          sampleSize: poll.sampleSize,
          samplePopulation: poll.samplePopulation,
          intentionSampleSize: base,
          hypothesis: poll.hypothesis,
          subject: sc.subject,
          value: sc.value,
          belowOne: sc.belowOne,
          margin: sc.belowOne ? null : marginOfError(sc.value, base),
          noticeUrl: poll.noticeUrl,
          sourceUrl: poll.sourceUrl,
        }),
      );
  });
}
