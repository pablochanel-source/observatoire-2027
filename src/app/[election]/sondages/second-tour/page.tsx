import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PollChart } from "@/components/poll-chart";
import {
  dayMonthYear,
  filterPoints,
  hrefWith,
  InstituteFilter,
  LatestAverage,
  NoPolls,
  numberFr,
  percentFr,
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
import { getLatestOtherElectionWithPolls, getPollCards, getSecondRoundView } from "@/lib/polls";

type Props = {
  params: Promise<{ election: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return { title: election ? `Sondages du 2nd tour · ${electionName(election)} · Observatoire Électoral` : undefined };
}

function scoreLabel(value: number | undefined): string {
  return value === undefined ? "Non communiqué" : `${percentFr.format(value)} %`;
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
  // Réserve électorale (décision 7A) : page figée sur les sondages publiés avant le début de la plage
  const reserve = activeReserve(election, new Date());
  const publishedBefore = reserve?.start ?? null;
  const view = await getSecondRoundView(election.id, publishedBefore);
  const path = `/${election.slug}/sondages/second-tour`;
  const institutes = selectedInstitutes(query, view.institutes);
  const { cards, page, totalPages } = await getPollCards(election.id, PollRound.TOUR_2, requestedPage(query.page), institutes, publishedBefore);
  const comparisonKeep = {};
  // Choix de Pablo du 14/12/2026 (option A) : graphique seulement pour un duel qui a une moyenne (3 instituts ou plus)
  const hasAverage = (duel: (typeof view.duels)[number]) => duel.subjects.some((s) => s.average.length > 0);
  const charted = view.duels.filter(hasAverage);
  const compact = view.duels.filter((duel) => !hasAverage(duel));

  return (
    <>
      <PollsHeader electionSlug={election.slug} round={2} />
      {reserve ? <ReserveBanner window={reserve} /> : null}

      {view.pollCount === 0 ? (
        <NoPolls election={election} other={await getLatestOtherElectionWithPolls(election.id)} />
      ) : (
        <>
          <p className="mb-2 text-sm text-mute">
            {numberFr.format(view.pollCount)} sondages de {view.institutes.length} instituts · {view.duels.length} duels testés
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

          <InstituteFilter path={path} institutes={view.institutes} selected={institutes} keep={comparisonKeep} />

          {charted.map((duel, index) => {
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
                  series={toChartSeries(filterPoints(duel.subjects, institutes), view.details)}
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

          {compact.length > 0 ? (
            <section aria-labelledby="small-duels-title" className="mb-10">
              <h2 id="small-duels-title" className="mb-1 font-display text-[20px] font-bold">
                Duels peu testés
              </h2>
              <p className="mb-3 text-sm text-mute">
                Moins de 3 instituts sur 30 jours : pas de moyenne ni de graphique, chaque sondage est listé.
              </p>
              <ul className="space-y-3">
                {compact.map((duel) => {
                  const [a, b] = duel.subjects;
                  const polls = filterPoints([a], institutes)[0].points.sort((x, y) => y.fieldworkEnd.getTime() - x.fieldworkEnd.getTime());
                  return (
                    <li key={duel.key} className="rounded-xl border border-line p-3 text-sm">
                      <p className="mb-1.5 flex flex-wrap items-baseline gap-x-2 font-semibold">
                        <SubjectName subject={a.subject} electionSlug={election.slug} /> –{" "}
                        <SubjectName subject={b.subject} electionSlug={election.slug} />
                        <span className="font-normal text-mute">
                          · {numberFr.format(duel.polls)} sondage{duel.polls > 1 ? "s" : ""}
                        </span>
                      </p>
                      {polls.length === 0 ? (
                        <p className="text-mute">Aucun sondage des instituts choisis.</p>
                      ) : null}
                      <ul className="space-y-0.5">
                        {polls.map((p) => (
                          <li key={p.pollGroup} className="flex flex-wrap justify-between gap-x-4">
                            <span className="text-mute">
                              {p.institute}, terrain terminé le {dayMonthYear.format(p.fieldworkEnd)}
                            </span>
                            <span className="tabular-nums">
                              {a.subject.name} {scoreLabel(p.values.get(a.subject.key))} · {b.subject.name}{" "}
                              {scoreLabel(p.values.get(b.subject.key))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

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
