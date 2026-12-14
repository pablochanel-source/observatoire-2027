import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PollChart } from "@/components/poll-chart";
import {
  dayMonthYear,
  filterPoints,
  hrefWith,
  InstituteFilter,
  LatestAverage,
  comparisonRequest,
  InstituteComparison,
  NoPolls,
  numberFr,
  PollList,
  PollsHeader,
  ReserveBanner,
  requestedPage,
  selectedInstitutes,
  SubjectName,
  timeDomain,
  toChartSeries,
} from "@/components/poll-parts";
import { PollRound } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import { activeReserve } from "@/lib/electoral-reserve";
import { POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";
import { getFirstRoundView, getPollCards, getLatestOtherElectionWithPolls } from "@/lib/polls";

type Props = {
  params: Promise<{ election: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return { title: election ? `Sondages du 1er tour · ${electionName(election)} · Observatoire Électoral` : undefined };
}

/**
 * Sondages du 1er tour (étape 5, décisions de Pablo du 14/12/2026) : graphique des sujets encore testés (moyenne sur
 * 30 jours et chaque sondage en point), moyennes du dernier jour, sujets plus testés, liste de tous les sondages.
 */
export default async function FirstRoundPollsPage({ params, searchParams }: Props) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  if (!election) {
    notFound();
  }
  const query = await searchParams;
  // Réserve électorale (décision 7A) : page figée sur les sondages publiés avant le début de la plage
  const reserve = activeReserve(election, new Date());
  const publishedBefore = reserve?.start ?? null;
  const view = await getFirstRoundView(election.id, publishedBefore);
  const path = `/${election.slug}/sondages`;
  const institutes = selectedInstitutes(query, view.institutes);
  const { cards, page, totalPages } = await getPollCards(election.id, PollRound.TOUR_1, requestedPage(query.page), institutes, publishedBefore);
  const comparison = comparisonRequest(query, view.all, view.institutes);
  const comparisonKeep = {
    sujet: comparison.subjectKey,
    institutA: comparison.pair?.[0] ?? null,
    institutB: comparison.pair?.[1] ?? null,
  };
  const lastTime = view.lastPoll?.getTime() ?? null;

  return (
    <>
      <PollsHeader electionSlug={election.slug} round={1} />
      {reserve ? <ReserveBanner window={reserve} /> : null}

      {view.pollCount === 0 ? (
        <NoPolls election={election} other={await getLatestOtherElectionWithPolls(election.id)} />
      ) : (
        <>
          <p className="mb-6 text-sm text-mute">
            {numberFr.format(view.pollCount)} sondages de {view.institutes.length} instituts
            {view.lastPoll ? ` · dernier terrain terminé le ${dayMonthYear.format(view.lastPoll)}` : ""}
          </p>

          <InstituteFilter path={path} institutes={view.institutes} selected={institutes} keep={comparisonKeep} />

          <section aria-labelledby="chart-title" className="mb-10">
            <h2 id="chart-title" className="mb-1 font-display text-[22px] font-bold">
              Moyenne sur 30 jours
            </h2>
            <p className="mb-4 text-sm text-mute">
              Couleurs : {POLITICAL_FAMILY_NOTICE.toLowerCase()}
              {view.current.some((s) => s.subject.kind === "person")
                ? " ; en gris et en italique, les personnalités testées qui ne sont pas candidates"
                : ""}
              . Chaque point est un sondage.
            </p>
            <PollChart
              series={toChartSeries(filterPoints(view.current, institutes), view.details)}
              domain={timeDomain(view.current)}
              height={520}
              yStep={5}
            />
            <h3 className="mb-2 mt-6 text-sm font-semibold">
              {lastTime !== null ? `Au ${dayMonthYear.format(new Date(lastTime))}` : "Moyenne"}
            </h3>
            <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {view.current.map((s) => (
                <li key={s.subject.key} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                  <SubjectName subject={s.subject} electionSlug={election.slug} />
                  <span className="tabular-nums">
                    <LatestAverage series={s} lastTime={lastTime} />
                  </span>
                </li>
              ))}
            </ul>
            {view.former.length > 0 ? (
              <p className="mt-4 text-sm text-mute">
                Plus testés depuis plus de 30 jours, absents du graphique :{" "}
                {view.former.map((f) => `${f.subject.name} (${dayMonthYear.format(f.lastPoll)})`).join(", ")}.
              </p>
            ) : null}
          </section>

          <InstituteComparison
            path={path}
            subjects={view.all}
            institutes={view.institutes}
            subjectKey={comparison.subjectKey}
            pair={comparison.pair}
            keep={institutes}
            details={view.details}
          />

          <PollList
            cards={cards}
            page={page}
            totalPages={totalPages}
            hrefForPage={(n) => hrefWith(path, { ...comparisonKeep, institut: institutes, page: String(n) })}
            electionSlug={election.slug}
            showPublication={reserve !== null}
          />
        </>
      )}
    </>
  );
}
