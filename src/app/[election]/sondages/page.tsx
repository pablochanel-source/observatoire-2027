import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PollChart } from "@/components/poll-chart";
import { AVERAGE_WINDOW_DAYS } from "@/lib/poll-average";
import {
  averageWindow,
  CHART_PERIODS,
  chartPeriod,
  periodDates,
  PollSettings,
  chartWindow,
  dayMonthYear,
  filterPoints,
  hrefWith,
  InstituteFilter,
  comparisonRequest,
  InstituteComparison,
  NoPolls,
  numberFr,
  Pill,
  PollExportLink,
  PollTable,
  PollsHeader,
  ReserveBanner,
  requestedPage,
  selectedInstitutes,
  SubjectCards,
  SubjectComparison,
  COMPARISON_CHART_TYPES,
  DOWNLOAD_PARAM,
  comparisonChartType,
  selectedSubjects,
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
 * Sondages du 1er tour (piste B choisie par Pablo le 14/12/2026) : une carte par candidat encore testé, puis le graphique
 * commun (période, points sur demande, filtre par institut), la comparaison de deux instituts et la liste compacte de
 * tous les sondages.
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
  // Fenêtre de la moyenne au choix (30 par défaut, 60, 90, 120 jours ; choix de Pablo du 15/12/2026)
  const windowDays = averageWindow(query);
  const view = await getFirstRoundView(election.id, publishedBefore, windowDays);
  const path = `/${election.slug}/sondages`;
  const institutes = selectedInstitutes(query, view.institutes);
  const { cards, page, totalPages } = await getPollCards(
    election.id,
    PollRound.TOUR_1,
    requestedPage(query.page),
    institutes,
    publishedBefore,
  );
  const comparison = comparisonRequest(query, view.all, view.institutes);
  const period = chartPeriod(query);
  const withPoints = query.points === "1";
  const compared = selectedSubjects(query, view.current);
  const compareChart = comparisonChartType(query);
  const exportHref = hrefWith("/api/sondages/export", {
    election: election.slug,
    tour: "1",
    candidat: compared,
    institut: institutes,
    moyenne: windowDays === AVERAGE_WINDOW_DAYS ? null : String(windowDays),
    ...periodDates(period),
  });
  // Bouton « Télécharger les candidats cochés » des cartes : le fichier suit les cases cochées
  if (query[DOWNLOAD_PARAM] === "excel") redirect(exportHref);
  // Réglages de la page, gardés d'un lien et d'un formulaire à l'autre
  const settings = {
    periode: period.value === CHART_PERIODS[0].value ? null : period.value,
    points: withPoints ? "1" : null,
    sujet: comparison.subjectKey,
    institutA: comparison.pair?.[0] ?? null,
    institutB: comparison.pair?.[1] ?? null,
    candidat: compared,
    graphe: compareChart.value === COMPARISON_CHART_TYPES[0].value ? null : compareChart.value,
    moyenne: windowDays === AVERAGE_WINDOW_DAYS ? null : String(windowDays),
    ...periodDates(period),
  };
  const href = (changes: Record<string, string | readonly string[] | null>, anchor: string) =>
    `${hrefWith(path, { ...settings, institut: institutes, ...changes })}#${anchor}`;
  const lastTime = view.lastPoll?.getTime() ?? null;
  const comparedSeries = compared.flatMap((key) => view.current.filter((s) => s.subject.key === key));
  // Candidats sélectionnés : le graphique « Évolution » ne montre qu'eux (demande de Pablo du 14/12/2026)
  const chartSeries = chartWindow(
    filterPoints(compared.length > 0 ? comparedSeries : view.current, institutes),
    period,
    lastTime,
    withPoints,
  );
  const history =
    compared.length > 0
      ? await getPollCards(
          election.id,
          PollRound.TOUR_1,
          requestedPage(query.hpage),
          null,
          publishedBefore,
          compared,
        )
      : null;

  return (
    <>
      <PollsHeader electionSlug={election.slug} round={1} />
      {reserve ? <ReserveBanner window={reserve} /> : null}

      {view.pollCount === 0 ? (
        <NoPolls election={election} other={await getLatestOtherElectionWithPolls(election.id)} />
      ) : (
        <>
          <PollSettings
            windowDays={windowDays}
            windowHref={(w) => href({ moyenne: w === AVERAGE_WINDOW_DAYS ? null : String(w), page: null }, "cards-title")}
            period={period}
            path={path}
            keep={{ ...settings, du: null, au: null, periode: null, institut: institutes }}
            clearDatesHref={href({ du: null, au: null }, "chart-title")}
            bounds={timeDomain(view.all)}
          />
          <PollExportLink
            href={exportHref}
            selection={`${compared.length === 0 ? "tous les candidats" : compared.length === 1 ? "candidat sélectionné" : `${compared.length} candidats sélectionnés`}${institutes === null ? "" : `, ${institutes.length} instituts`} ; sondages et moyennes`}
          />
          <p className="-mt-4 mb-6 text-sm text-mute">
            {numberFr.format(view.pollCount)} sondages de {view.institutes.length} instituts
            {view.lastPoll ? ` · dernier terrain terminé le ${dayMonthYear.format(view.lastPoll)}` : ""}
          </p>

          <SubjectCards
            series={view.current}
            lastTime={lastTime}
            path={path}
            selected={compared}
            keep={{ ...settings, candidat: null, institut: institutes }}
            selectHref={(key) => href({ candidat: key, hpage: null }, "compare-subjects")}
            allHref={href({ candidat: view.current.map((s) => s.subject.key), hpage: null }, "compare-subjects")}
          />
          {view.former.length > 0 ? (
            <p className="-mt-6 mb-10 text-sm text-mute">
              Plus testés depuis plus de {windowDays} jours :{" "}
              {view.former.map((f) => `${f.subject.name} (${dayMonthYear.format(f.lastPoll)})`).join(", ")}.
            </p>
          ) : null}

          {history !== null ? (
            <SubjectComparison
              subjects={comparedSeries}
              clearHref={href({ candidat: null }, "cards-title")}
              electionSlug={election.slug}
              details={view.details}
              lastTime={lastTime}
              period={period}
              chartType={compareChart}
              hrefForChartType={(t) =>
                href({ graphe: t.value === COMPARISON_CHART_TYPES[0].value ? null : t.value }, "compare-subjects")
              }
            >
              <PollTable
                cards={history.cards}
                columns={comparedSeries.map((s) => s.subject)}
                page={history.page}
                totalPages={history.totalPages}
                hrefForPage={(n) => href({ hpage: String(n) }, "history-title")}
                electionSlug={election.slug}
                showPublication={reserve !== null}
                titleId="history-title"
                title={`Historique : ${numberFr.format(history.total)} sondages`}
              />
            </SubjectComparison>
          ) : null}

          <section aria-labelledby="chart-title" className="mb-10 scroll-mt-4">
            <h2 id="chart-title" className="mb-3 font-display text-[22px] font-bold">
              Évolution
              {compared.length > 0 ? (
                <span className="font-sans text-base font-normal text-mute">
                  {" "}
                  · {compared.length === 1 ? "candidat sélectionné" : `${compared.length} candidats sélectionnés`} ·{" "}
                  <Link href={href({ candidat: null, hpage: null }, "chart-title")} className="text-blue underline">
                    voir tous les candidats
                  </Link>
                </span>
              ) : null}
            </h2>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {CHART_PERIODS.map((p) => (
                <Pill
                  key={p.value}
                  href={href(
                    { periode: p.value === CHART_PERIODS[0].value ? null : p.value, du: null, au: null, page: null },
                    "chart-title",
                  )}
                  active={p.value === period.value}
                >
                  {p.label}
                </Pill>
              ))}
              <span className="mx-2 h-6 w-px bg-line" aria-hidden="true" />
              <Pill href={href({ points: withPoints ? null : "1", page: null }, "chart-title")} active={withPoints}>
                Afficher chaque sondage
              </Pill>
            </div>
            <details className="mb-4" open={institutes !== null}>
              <summary className="cursor-pointer text-sm font-semibold">
                Instituts : {institutes === null ? "tous" : `${institutes.length} sur ${view.institutes.length}`}
              </summary>
              <div className="mt-3">
                <InstituteFilter
                  path={path}
                  institutes={view.institutes}
                  selected={institutes}
                  keep={{ ...settings }}
                />
              </div>
            </details>
            <div className="rounded-2xl border border-line p-4">
              <PollChart
                series={toChartSeries(chartSeries, view.details)}
                domain={timeDomain(chartSeries)}
                height={480}
                yStep={5}
                toggleable
                windowDays={windowDays}
              />
            </div>
            <p className="mt-2 text-sm text-mute">
              Couleurs : {POLITICAL_FAMILY_NOTICE.toLowerCase()}
              {view.current.some((s) => s.subject.kind === "person")
                ? " ; en gris et en italique, les personnalités testées qui ne sont pas candidates"
                : ""}
              . Cliquez sur un nom pour le masquer ou l&apos;afficher : l&apos;échelle se resserre sur les candidats affichés.
              {withPoints ? " Chaque point est un sondage." : ""} Survol : date, moyenne de chaque candidat et sondages du jour.
            </p>
          </section>

          <details className="mb-10" open={comparison.pair !== null}>
            <summary className="cursor-pointer font-display text-[22px] font-bold">Comparer deux instituts</summary>
            <div className="mt-4">
              <InstituteComparison
                path={path}
                subjects={view.all}
                institutes={view.institutes}
                subjectKey={comparison.subjectKey}
                pair={comparison.pair}
                keep={institutes}
                details={view.details}
              />
            </div>
          </details>

          <PollTable
            cards={cards}
            columns={view.current.slice(0, 5).map((s) => s.subject)}
            page={page}
            totalPages={totalPages}
            hrefForPage={(n) => href({ page: String(n) }, "list-title").replace(/#list-title$/, "")}
            electionSlug={election.slug}
            showPublication={reserve !== null}
          />
        </>
      )}
    </>
  );
}
