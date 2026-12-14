import prisma from "@/lib/db";
import { PollRound } from "@/generated/prisma/client";
import { averageSeries, toPollPoints, type AveragePoint, type HypothesisInput, type PollPoint } from "@/lib/poll-average";

/** Sujet d'un score : candidat de l'élection ou personnalité testée (décision 2A du 14/12/2026). */
export type PollSubject =
  | { key: string; kind: "candidate"; candidateId: string; name: string }
  | { key: string; kind: "person"; name: string };

export type SubjectSeries = { subject: PollSubject; points: PollPoint[]; average: AveragePoint[] };

/** Un duel du 2nd tour : ses deux sujets, triés par clé, et les sondages qui l'ont testé. */
export type DuelSeries = { key: string; subjects: [SubjectSeries, SubjectSeries]; polls: number };

function subjectOf(score: {
  candidateId: string | null;
  personName: string | null;
  candidate: { fullName: string } | null;
}): PollSubject {
  if (score.candidateId && score.candidate) {
    return { key: `c:${score.candidateId}`, kind: "candidate", candidateId: score.candidateId, name: score.candidate.fullName };
  }
  if (score.personName) return { key: `p:${score.personName}`, kind: "person", name: score.personName };
  throw new Error("Score sans candidat ni personnalité (contrainte PollScore_one_subject_check).");
}

async function loadHypotheses(electionId: string, round: PollRound) {
  const polls = await prisma.poll.findMany({
    where: { electionId, round },
    select: {
      pollGroup: true,
      institute: true,
      fieldworkEnd: true,
      scores: {
        select: { candidateId: true, personName: true, value: true, candidate: { select: { fullName: true } } },
      },
    },
  });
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
  }));
  return { hypotheses, subjects };
}

function seriesOf(points: PollPoint[], subject: PollSubject): SubjectSeries {
  return { subject, points: points.filter((p) => p.values.has(subject.key)), average: averageSeries(points, subject.key) };
}

/** 1er tour : une série par sujet (points de chaque sondage et moyenne quotidienne). */
export async function getFirstRoundSeries(electionId: string): Promise<SubjectSeries[]> {
  const { hypotheses, subjects } = await loadHypotheses(electionId, PollRound.TOUR_1);
  const points = toPollPoints(hypotheses);
  return [...subjects.values()].map((subject) => seriesOf(points, subject));
}

/** 2nd tour : une série par duel testé, chaque duel calculé sur ses seuls sondages (tours strictement séparés). */
export async function getSecondRoundDuels(electionId: string): Promise<DuelSeries[]> {
  const { hypotheses, subjects } = await loadHypotheses(electionId, PollRound.TOUR_2);
  const byDuel = new Map<string, HypothesisInput[]>();
  for (const h of hypotheses) {
    const keys = [...h.scores.keys()].sort();
    if (keys.length !== 2) throw new Error(`Sondage ${h.pollGroup} : un duel doit avoir 2 sujets.`);
    const duelKey = keys.join("|");
    byDuel.set(duelKey, [...(byDuel.get(duelKey) ?? []), h]);
  }
  return [...byDuel].map(([duelKey, duelHypotheses]) => {
    const points = toPollPoints(duelHypotheses);
    const [a, b] = duelKey.split("|").map((key) => {
      const subject = subjects.get(key);
      if (!subject) throw new Error(`Sujet inconnu : ${key}.`);
      return seriesOf(points, subject);
    });
    return { key: duelKey, subjects: [a, b], polls: points.length };
  });
}
