import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PollChart } from "@/components/poll-chart";
import {
  dayMonthYear,
  LatestAverage,
  NoPolls,
  numberFr,
  PollList,
  PollsHeader,
  requestedPage,
  SubjectName,
  timeDomain,
  toChartSeries,
} from "@/components/poll-parts";
import { PollRound } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import { POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";
import { getPollCards, getSecondRoundView, POLLS_PER_PAGE } from "@/lib/polls";

type Props = {
  params: Promise<{ election: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return { title: election ? `Sondages du 2nd tour · ${electionName(election)} · Observatoire Électoral` : undefined };
}

/**
 * Sondages du 2nd tour (étape 6) : un graphique par duel testé, calculé sur les seuls sondages de ce duel, axe de 0 à
 * 100 % pour tous les duels ; duels du plus testé au moins testé ; puis la liste de tous les sondages du 2nd tour.
 */
export default async function SecondRoundPollsPage({ params, searchParams }: Props) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  if (!election) {
    notFound();
  }
  const query = await searchParams;
  const view = await getSecondRoundView(election.id);
  const totalPages = Math.max(1, Math.ceil(view.pollCount / POLLS_PER_PAGE));
  const page = requestedPage(query.page, totalPages);
  const { cards } = await getPollCards(election.id, PollRound.TOUR_2, page);

  return (
    <>
      <PollsHeader electionSlug={election.slug} round={2} />

      {view.pollCount === 0 ? (
        <NoPolls />
      ) : (
        <>
          <p className="mb-2 text-sm text-mute">
            {numberFr.format(view.pollCount)} sondages de {view.instituteCount} instituts · {view.duels.length} duels testés
            {view.lastPoll ? ` · dernier terrain terminé le ${dayMonthYear.format(view.lastPoll)}` : ""}
          </p>
          <p className="mb-6 text-sm text-mute">
            Chaque duel est calculé sur ses seuls sondages, du plus testé au moins testé. Couleurs :{" "}
            {POLITICAL_FAMILY_NOTICE.toLowerCase()}
            {view.duels.some((d) => d.subjects.some((s) => s.subject.kind === "person"))
              ? " ; en gris et en italique, les personnalités testées qui ne sont pas candidates"
              : ""}
            . Chaque point est un sondage.
          </p>

          {view.duels.map((duel, index) => {
            const [a, b] = duel.subjects;
            const lastTime = timeDomain(duel.subjects)[1];
            const titleId = `duel-${index + 1}`;
            return (
              <section key={duel.key} aria-labelledby={titleId} className="mb-10">
                <h2 id={titleId} className="mb-1 font-display text-[20px] font-bold">
                  {a.subject.name} – {b.subject.name}
                </h2>
                <p className="mb-3 text-sm text-mute">
                  {numberFr.format(duel.polls)} sondage{duel.polls > 1 ? "s" : ""} · dernier terrain terminé le{" "}
                  {dayMonthYear.format(new Date(lastTime))}
                </p>
                <PollChart
                  series={toChartSeries(duel.subjects, view.details)}
                  domain={timeDomain(duel.subjects)}
                  height={320}
                  yStep={10}
                  yMax={100}
                />
                <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  {duel.subjects.map((s) => (
                    <li key={s.subject.key} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                      <SubjectName subject={s.subject} electionSlug={election.slug} />
                      <span className="tabular-nums">
                        <LatestAverage series={s} lastTime={lastTime} />
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <PollList
            cards={cards}
            page={page}
            totalPages={totalPages}
            basePath={`/${election.slug}/sondages/second-tour`}
            electionSlug={election.slug}
          />
        </>
      )}
    </>
  );
}
