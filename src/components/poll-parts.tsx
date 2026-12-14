import Link from "next/link";
import { InfoDot } from "@/components/info-dot";
import type { ChartSeries } from "@/components/poll-chart";
import { SourceLink } from "@/components/source-link";
import { familyColor } from "@/lib/political-families";
import {
  POLL_LAW_RULE,
  POLL_METHOD_RULE,
  type PollCard,
  type PollDetail,
  type PollSubject,
  type SubjectSeries,
} from "@/lib/polls";
import { SOURCE_ANCHORS, sourcesHref } from "@/lib/sources";

/** Éléments communs aux onglets « 1er tour » et « 2nd tour » de la page Sondages. */

export const numberFr = new Intl.NumberFormat("fr-FR");
export const percentFr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const marginFr = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const dayMonthYear = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const dayMonth = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" });
const dayOnly = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric" });

/** Couleur neutre d'une personnalité testée qui n'est pas candidate (pas de famille enregistrée). */
const PERSON_COLOR = "var(--faint)";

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

export function colorOf(subject: PollSubject): string {
  if (subject.kind === "person") return PERSON_COLOR;
  return subject.family ? familyColor(subject.family) : "var(--mute)";
}

/** Séries du graphique : points de chaque sondage (avec leurs mentions) et moyenne, nom sur le dernier jour de moyenne. */
export function toChartSeries(list: readonly SubjectSeries[], details: ReadonlyMap<string, PollDetail>): ChartSeries[] {
  return list.map((s) => {
    const average: ChartSeries["average"] = s.average.map((a) => ({ x: a.date.getTime(), y: a.value }));
    const last = average.at(-1);
    if (last) last.label = s.subject.name;
    return {
      key: s.subject.key,
      name: s.subject.name,
      color: colorOf(s.subject),
      points: s.points.flatMap((p) => {
        const value = p.values.get(s.subject.key);
        const detail = details.get(p.pollGroup);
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
}

/** Intervalle de l'axe du temps : du premier au dernier sondage des séries. */
export function timeDomain(list: readonly SubjectSeries[]): [number, number] {
  const times = list.flatMap((s) => s.points.map((p) => p.fieldworkEnd.getTime()));
  return times.length > 0 ? [Math.min(...times), Math.max(...times)] : [0, 1];
}

export function SubjectName({ subject, electionSlug }: { subject: PollSubject; electionSlug: string }) {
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

/** Moyenne au dernier jour, ou mention qu'il n'y en a pas (seuil de 3 instituts). */
export function LatestAverage({ series, lastTime }: { series: SubjectSeries; lastTime: number | null }) {
  const avg = series.average.at(-1);
  if (avg === undefined || avg.date.getTime() !== lastTime) {
    return <span className="text-mute">pas de moyenne (moins de 3 instituts)</span>;
  }
  return <>{`${percentFr.format(avg.value)} % (${avg.institutes} instituts)`}</>;
}

/** Titre, pastilles « i », icône source et onglets des deux tours (jamais mélangés). */
export function PollsHeader({ electionSlug, round }: { electionSlug: string; round: 1 | 2 }) {
  const tabs = [
    { round: 1, label: "1er tour", href: `/${electionSlug}/sondages` },
    { round: 2, label: "2nd tour", href: `/${electionSlug}/sondages/second-tour` },
  ] as const;
  return (
    <>
      <div className="relative mb-2 flex items-center gap-3">
        <h1 className="font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">Sondages</h1>
        <InfoDot
          label={POLL_METHOD_RULE.label}
          sentence={POLL_METHOD_RULE.sentence}
          source={{ label: POLL_METHOD_RULE.sourceLabel, url: sourcesHref(electionSlug, SOURCE_ANCHORS.polls) }}
          kind="method"
        />
        <InfoDot label={POLL_LAW_RULE.label} sentence={POLL_LAW_RULE.sentence} source={POLL_LAW_RULE.source} />
        <SourceLink href={sourcesHref(electionSlug, SOURCE_ANCHORS.polls)} label="sondages" />
      </div>
      <nav aria-label="Tours de scrutin" className="mb-4 flex gap-1 border-b border-line">
        {tabs.map((tab) => (
          <Link
            key={tab.round}
            href={tab.href}
            aria-current={tab.round === round ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${
              tab.round === round ? "border-red text-ink" : "border-transparent text-mute hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </>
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

/** « Tous les sondages » du tour, du plus récent au plus ancien, paginés (?page=). */
export function PollList({
  cards,
  page,
  totalPages,
  basePath,
  electionSlug,
}: {
  cards: PollCard[];
  page: number;
  totalPages: number;
  basePath: string;
  electionSlug: string;
}) {
  return (
    <section aria-labelledby="list-title">
      <h2 id="list-title" className="mb-1 font-display text-[22px] font-bold">
        Tous les sondages
      </h2>
      <p className="mb-4 text-sm text-mute">
        Du plus récent au plus ancien. Tout sondage est affecté de marges d&apos;erreur (± points, à 95 %). La notice de
        chaque sondage est consultable auprès de la Commission des sondages.
      </p>
      <ol className="space-y-3">
        {cards.map((card) => (
          <PollCardView key={card.pollGroup} card={card} electionSlug={electionSlug} />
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
  );
}

/** Numéro de page demandé (?page=), ramené à 1 s'il est hors limites. */
export function requestedPage(value: string | string[] | undefined, totalPages: number): number {
  const requested = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 1;
  return requested >= 1 && requested <= totalPages ? requested : 1;
}

export function NoPolls() {
  return (
    <p className="rounded-xl border border-line p-4 text-sm text-mute">
      Aucun sondage enregistré dans l&apos;Observatoire pour cette élection.
    </p>
  );
}
