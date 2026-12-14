import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InfoDot } from "@/components/info-dot";
import { PollChart, type ChartSeries } from "@/components/poll-chart";
import { SourceLink } from "@/components/source-link";
import { PollRound } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import { familyColor, POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";
import {
  getFirstRoundView,
  getPollCards,
  POLL_LAW_RULE,
  POLL_METHOD_RULE,
  POLLS_PER_PAGE,
  type PollCard,
  type PollSubject,
} from "@/lib/polls";
import { SOURCE_ANCHORS, sourcesHref } from "@/lib/sources";

type Props = {
  params: Promise<{ election: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const numberFr = new Intl.NumberFormat("fr-FR");
const percentFr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const marginFr = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dayMonthYear = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const dayMonth = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" });
const dayOnly = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric" });

/** Couleur neutre d'une personnalité testée qui n'est pas candidate (pas de famille enregistrée). */
const PERSON_COLOR = "var(--faint)";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return { title: election ? `Sondages · ${electionName(election)} · Observatoire Électoral` : undefined };
}

/** Dates de terrain (« 8 au 12 avril 2022 », « 28 février au 3 mars 2022 », « 12 avril 2022 »). Colonnes @db.Date, UTC. */
function fieldworkLabel(start: Date, end: Date): string {
  if (start.getTime() === end.getTime()) return dayMonthYear.format(end);
  if (start.getUTCFullYear() !== end.getUTCFullYear()) return `${dayMonthYear.format(start)} au ${dayMonthYear.format(end)}`;
  if (start.getUTCMonth() !== end.getUTCMonth()) return `${dayMonth.format(start)} au ${dayMonthYear.format(end)}`;
  return `${dayOnly.format(start)} au ${dayMonthYear.format(end)}`;
}

function sampleLabel(size: number, population: string | null): string {
  return `${numberFr.format(size)} (${population ? population.toLowerCase() : "population non communiquée"})`;
}

function colorOf(subject: PollSubject): string {
  if (subject.kind === "person") return PERSON_COLOR;
  return subject.family ? familyColor(subject.family) : "var(--mute)";
}

function SubjectName({ subject, electionSlug }: { subject: PollSubject; electionSlug: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="inline-block size-2.5 flex-none rounded-full" style={{ background: colorOf(subject) }} />
      {subject.kind === "candidate" ? (
        <Link href={`/${electionSlug}/parrainages/${subject.slug}`} className="text-ink underline-offset-2 hover:underline">
          {subject.name}
        </Link>
      ) : (
        <span className="italic">{subject.name}</span>
      )}
    </span>
  );
}

function PollCardView({ card, electionSlug }: { card: PollCard; electionSlug: string }) {
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-[17px] font-bold">
          {card.institute}
          <span className="font-sans text-sm font-normal text-mute"> pour {card.sponsor ?? "commanditaire non communiqué"}</span>
        </h3>
        <a href={card.noticeUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue underline">
          Notice<span className="sr-only"> du sondage {card.institute} (nouvel onglet)</span>
        </a>
      </div>
      <p className="mb-3 text-sm text-mute">
        Terrain : {fieldworkLabel(card.fieldworkStart, card.fieldworkEnd)} · Échantillon :{" "}
        {sampleLabel(card.sampleSize, card.samplePopulation)}
        {card.buyer ? ` · Acheteur : ${card.buyer}` : ""}
      </p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {card.hypotheses.map((h) => (
          <div key={h.label} className="rounded-lg bg-soft p-3">
            {h.label ? <p className="mb-1.5 text-sm font-semibold">{h.label}</p> : null}
            <ul className="space-y-0.5 text-sm">
              {h.scores.map((s) => (
                <li key={s.subject.key} className="flex items-baseline justify-between gap-3">
                  <SubjectName subject={s.subject} electionSlug={electionSlug} />
                  <span className="tabular-nums">
                    {percentFr.format(s.value)} %
                    <span className="text-mute">
                      {" "}
                      {s.margin === null ? "(marge non communiquée)" : `± ${marginFr.format(s.margin)}`}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </li>
  );
}

export default async function PollsPage({ params, searchParams }: Props) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  if (!election) {
    notFound();
  }
  const query = await searchParams;
  const view = await getFirstRoundView(election.id);
  const totalPages = Math.max(1, Math.ceil(view.pollCount / POLLS_PER_PAGE));
  const requested = typeof query.page === "string" && /^\d+$/.test(query.page) ? Number(query.page) : 1;
  const page = requested >= 1 && requested <= totalPages ? requested : 1;
  const { cards } = await getPollCards(election.id, PollRound.TOUR_1, page);
  const basePath = `/${election.slug}/sondages`;
  const electionSlug = election.slug;

  const lastTime = view.lastPoll?.getTime() ?? null;
  const series: ChartSeries[] = view.current.map((s) => {
    const average: ChartSeries["average"] = s.average.map((a) => ({ x: a.date.getTime(), y: a.value }));
    const last = average.at(-1);
    if (last) last.label = s.subject.name;
    return {
      key: s.subject.key,
      name: s.subject.name,
      color: colorOf(s.subject),
      points: s.points.flatMap((p) => {
        const value = p.values.get(s.subject.key);
        const detail = view.details.get(p.pollGroup);
        if (value === undefined || !detail) return [];
        return [
          {
            x: p.fieldworkEnd.getTime(),
            y: value,
            institute: p.institute,
            sponsor: detail.sponsor,
            fieldwork: fieldworkLabel(detail.fieldworkStart, p.fieldworkEnd),
            sample: sampleLabel(detail.sampleSize, detail.samplePopulation),
            hypotheses: detail.hypotheses,
          },
        ];
      }),
      average,
    };
  });
  const allTimes = view.current.flatMap((s) => s.points.map((p) => p.fieldworkEnd.getTime()));
  const domain: [number, number] = allTimes.length > 0 ? [Math.min(...allTimes), Math.max(...allTimes)] : [0, 1];

  return (
    <>
      <div className="relative mb-2 flex items-center gap-3">
        <h1 className="font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">Sondages</h1>
        <InfoDot
          label={POLL_METHOD_RULE.label}
          sentence={POLL_METHOD_RULE.sentence}
          source={{ label: POLL_METHOD_RULE.sourceLabel, url: sourcesHref(election.slug, SOURCE_ANCHORS.polls) }}
          kind="method"
        />
        <InfoDot label={POLL_LAW_RULE.label} sentence={POLL_LAW_RULE.sentence} source={POLL_LAW_RULE.source} />
        <SourceLink href={sourcesHref(election.slug, SOURCE_ANCHORS.polls)} label="sondages" />
      </div>

      {view.pollCount === 0 ? (
        <p className="rounded-xl border border-line p-4 text-sm text-mute">
          Aucun sondage enregistré dans l&apos;Observatoire pour cette élection.
        </p>
      ) : (
        <>
          <p className="mb-6 text-sm text-mute">
            1er tour · {numberFr.format(view.pollCount)} sondages de {view.instituteCount} instituts
            {view.lastPoll ? ` · dernier terrain terminé le ${dayMonthYear.format(view.lastPoll)}` : ""}
          </p>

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
            <PollChart series={series} domain={domain} />
            <h3 className="mb-2 mt-6 text-sm font-semibold">
              {lastTime !== null ? `Au ${dayMonthYear.format(new Date(lastTime))}` : "Moyenne"}
            </h3>
            <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {view.current.map((s) => {
                const avg = s.average.at(-1);
                const isLast = avg !== undefined && avg.date.getTime() === lastTime;
                return (
                  <li key={s.subject.key} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                    <SubjectName subject={s.subject} electionSlug={electionSlug} />
                    <span className="tabular-nums">
                      {isLast ? (
                        `${percentFr.format(avg.value)} % (${avg.institutes} instituts)`
                      ) : (
                        <span className="text-mute">pas de moyenne (moins de 3 instituts)</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {view.former.length > 0 ? (
              <p className="mt-4 text-sm text-mute">
                Plus testés depuis plus de 30 jours, absents du graphique :{" "}
                {view.former.map((f) => `${f.subject.name} (${dayMonthYear.format(f.lastPoll)})`).join(", ")}.
              </p>
            ) : null}
          </section>

          <section aria-labelledby="list-title">
            <h2 id="list-title" className="mb-1 font-display text-[22px] font-bold">
              Tous les sondages
            </h2>
            <p className="mb-4 text-sm text-mute">
              Du plus récent au plus ancien. Tout sondage est affecté de marges d&apos;erreur (± points, à 95 %). La
              notice de chaque sondage est consultable auprès de la Commission des sondages.
            </p>
            <ol className="space-y-3">
              {cards.map((card) => (
                <PollCardView key={card.pollGroup} card={card} electionSlug={election.slug} />
              ))}
            </ol>
            {totalPages > 1 ? (
              <nav aria-label="Pages de la liste des sondages" className="mt-4 flex items-center gap-4 text-sm">
                {page > 1 ? (
                  <Link href={`${basePath}?page=${page - 1}#list-title`} className="text-blue underline">
                    Plus récents
                  </Link>
                ) : null}
                <span className="text-mute">
                  Page {page} sur {totalPages}
                </span>
                {page < totalPages ? (
                  <Link href={`${basePath}?page=${page + 1}#list-title`} className="text-blue underline">
                    Plus anciens
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </section>
        </>
      )}
    </>
  );
}
