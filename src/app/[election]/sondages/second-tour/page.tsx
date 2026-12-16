import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CHART_PERIODS,
  averageWindow,
  chartPeriod,
  COMPARISON_CHART_TYPES,
  comparisonChartType,
  dayMonthYear,
  DuelCards,
  duelLastTime,
  filterPoints,
  hrefWith,
  InstituteFilter,
  NoPolls,
  numberFr,
  PollsHeader,
  periodDates,
  PollExportLink,
  PollSettings,
  PollTable,
  ReserveBanner,
  requestedPage,
  selectedInstitutes,
  SubjectComparison,
  timeDomain,
} from "@/components/poll-parts";
import { PollRound } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import { activeReserve, firstRoundClosed } from "@/lib/electoral-reserve";
import { AVERAGE_WINDOW_DAYS } from "@/lib/poll-average";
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

/**
 * Sondages du 2nd tour, même présentation que le 1er tour (demande de Pablo du 15/12/2026) : une carte par duel testé,
 * du plus testé au moins testé ; le duel choisi (?duel=, par défaut le plus testé) montre ses derniers sondages en
 * colonnes, ses courbes ou ses points, puis l'historique de ses sondages ; enfin la liste compacte de tous les sondages.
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
  // Fenêtre de la moyenne au choix (30 par défaut, 60, 90, 120 jours ; choix de Pablo du 15/12/2026)
  const windowDays = averageWindow(query);
  const view = await getSecondRoundView(election.id, publishedBefore, windowDays);
  const path = `/${election.slug}/sondages/second-tour`;
  const institutes = selectedInstitutes(query, view.institutes);
  // Après le 1er tour (décision de Pablo du 15/12/2026, option A) : le vrai duel est le seul dont un sondage a fini son
  // terrain après le jour du vote ; il passe seul en tête, les duels testés avant restent consultables dans une section repliée.
  // Sans duel unique de ce type (soir du vote, anomalie), tous les duels restent affichés comme avant le 1er tour.
  const afterVote = firstRoundClosed(election, new Date())
    ? view.duels.filter((d) =>
        d.subjects[0].points.some((p) => p.fieldworkEnd.getTime() > election.round1Date.getTime()),
      )
    : [];
  const finalDuel = afterVote.length === 1 ? afterVote[0] : null;
  const mainDuels = finalDuel === null ? view.duels : [finalDuel];
  const earlierDuels = finalDuel === null ? [] : view.duels.filter((d) => d !== finalDuel);
  const defaultDuel = mainDuels[0] ?? null;
  const duel = view.duels.find((d) => d.key === query.duel) ?? defaultDuel;
  const period = chartPeriod(query);
  const chartType = comparisonChartType(query);
  // Réglages de la page, gardés d'un lien et d'un formulaire à l'autre
  const settings = {
    duel: duel !== null && duel !== defaultDuel ? duel.key : null,
    periode: period.value === CHART_PERIODS[0].value ? null : period.value,
    graphe: chartType.value === COMPARISON_CHART_TYPES[0].value ? null : chartType.value,
    moyenne: windowDays === AVERAGE_WINDOW_DAYS ? null : String(windowDays),
    ...periodDates(period),
  };
  const exportSettings = {
    election: election.slug,
    tour: "2",
    institut: institutes,
    moyenne: settings.moyenne,
    du: settings.du,
    au: settings.au,
  };
  const href = (changes: Record<string, string | readonly string[] | null>, anchor: string) =>
    `${hrefWith(path, { ...settings, institut: institutes, ...changes })}#${anchor}`;
  const selectDuel = (key: string) =>
    href({ duel: defaultDuel !== null && key === defaultDuel.key ? null : key, hpage: null }, "compare-subjects");
  const { cards, page, totalPages } = await getPollCards(
    election.id,
    PollRound.TOUR_2,
    requestedPage(query.page),
    institutes,
    publishedBefore,
  );
  const history =
    duel === null
      ? null
      : await getPollCards(
          election.id,
          PollRound.TOUR_2,
          requestedPage(query.hpage),
          institutes,
          publishedBefore,
          duel.subjects.map((s) => s.subject.key),
          "all",
        );

  return (
    <>
      <PollsHeader electionSlug={election.slug} round={2} />
      {reserve ? <ReserveBanner window={reserve} /> : null}

      {view.pollCount === 0 || duel === null || history === null ? (
        <NoPolls election={election} other={await getLatestOtherElectionWithPolls(election.id)} />
      ) : (
        <>
          <PollSettings
            windowDays={windowDays}
            windowHref={(w) => href({ moyenne: w === AVERAGE_WINDOW_DAYS ? null : String(w), page: null }, "compare-subjects")}
            period={period}
            path={path}
            keep={{ ...settings, du: null, au: null, periode: null, institut: institutes }}
            clearDatesHref={href({ du: null, au: null }, "compare-subjects")}
            bounds={timeDomain(view.duels.flatMap((d) => d.subjects))}
          />
          <PollExportLink
            href={hrefWith("/api/sondages/export", { ...exportSettings, duel: duel.key })}
            selection={`duel ${duel.subjects[0].subject.name} – ${duel.subjects[1].subject.name}${institutes === null ? "" : `, ${institutes.length} instituts`} ; sondages et moyennes`}
            all={{
              href: hrefWith("/api/sondages/export", exportSettings),
              label: "tous les duels",
            }}
          />
          <p className="-mt-4 mb-6 text-sm text-mute">
            {numberFr.format(view.pollCount)} sondages de {view.institutes.length} instituts · {view.duels.length} duels testés
            {view.lastPoll ? ` · dernier terrain terminé le ${dayMonthYear.format(view.lastPoll)}` : ""}. Couleurs :{" "}
            {POLITICAL_FAMILY_NOTICE.toLowerCase()}
            {view.duels.some((d) => d.subjects.some((s) => s.subject.kind === "person"))
              ? " ; en gris et en italique, les personnalités testées qui ne sont pas candidates"
              : ""}
            .
          </p>

          <DuelCards
            duels={mainDuels}
            title={finalDuel === null ? "Duels testés" : "Le duel du 2nd tour"}
            intro={
              finalDuel === null
                ? "Du plus testé au moins testé ; chaque duel est calculé sur ses seuls sondages. Avant le 1er tour, les instituts testent plusieurs duels possibles. Cliquez sur un duel pour voir ses sondages et son évolution."
                : "Les deux candidats qualifiés au 1er tour ; la courbe reprend aussi les sondages de ce duel publiés avant le 1er tour."
            }
            selectedKey={duel.key}
            selectHref={selectDuel}
          />
          {earlierDuels.length > 0 ? (
            <details className="-mt-6 mb-10" open={earlierDuels.includes(duel)}>
              <summary className="cursor-pointer text-sm font-semibold">
                Duels testés avant le 1er tour ({earlierDuels.length})
              </summary>
              <div className="mt-4">
                <DuelCards
                  duels={earlierDuels}
                  title={null}
                  intro="Duels hypothétiques publiés pendant la campagne du 1er tour, du plus testé au moins testé."
                  selectedKey={duel.key}
                  selectHref={selectDuel}
                />
              </div>
            </details>
          ) : null}

          <details className="mb-4" open={institutes !== null}>
            <summary className="cursor-pointer text-sm font-semibold">
              Instituts : {institutes === null ? "tous" : `${institutes.length} sur ${view.institutes.length}`}
            </summary>
            <div className="mt-3">
              <InstituteFilter path={path} institutes={view.institutes} selected={institutes} keep={{ ...settings }} />
            </div>
          </details>

          <SubjectComparison
            subjects={filterPoints(duel.subjects, institutes)}
            clearHref={null}
            title={`${duel.subjects[0].subject.name} – ${duel.subjects[1].subject.name}`}
            electionSlug={election.slug}
            details={view.details}
            lastTime={duelLastTime(duel)}
            period={period}
            periodHref={(p) =>
              href({ periode: p.value === CHART_PERIODS[0].value ? null : p.value, du: null, au: null, hpage: null }, "compare-subjects")
            }
            chartType={chartType}
            hrefForChartType={(t) =>
              href({ graphe: t.value === COMPARISON_CHART_TYPES[0].value ? null : t.value }, "compare-subjects")
            }
          >
            <PollTable
              cards={history.cards}
              columns={duel.subjects.map((s) => s.subject)}
              page={history.page}
              totalPages={history.totalPages}
              hrefForPage={(n) => href({ hpage: String(n) }, "history-title")}
              electionSlug={election.slug}
              showPublication={reserve !== null}
              titleId="history-title"
              title={`Historique du duel : ${numberFr.format(history.total)} sondages`}
              duels
            />
          </SubjectComparison>

          <PollTable
            cards={cards}
            columns={[]}
            page={page}
            totalPages={totalPages}
            hrefForPage={(n) => href({ page: String(n) }, "list-title")}
            electionSlug={election.slug}
            showPublication={reserve !== null}
            duels
          />
        </>
      )}
    </>
  );
}
