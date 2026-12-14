import Link from "next/link";
import { InfoDot } from "@/components/info-dot";
import { PollChart, type ChartSeries } from "@/components/poll-chart";
import { SourceLink } from "@/components/source-link";
import type { Election } from "@/generated/prisma/client";
import { electionName } from "@/lib/election";
import type { ReserveWindow } from "@/lib/electoral-reserve";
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
/** Date de publication (instant) : jour et heure de Paris */
const publicationFr = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long", timeStyle: "short" });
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

function PollCardView({
  card,
  electionSlug,
  showPublication,
}: {
  card: PollCard;
  electionSlug: string;
  showPublication: boolean;
}) {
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
        {showPublication ? ` · 1re publication : ${publicationFr.format(card.publishedAt)}` : ""}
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
  hrefForPage,
  electionSlug,
  showPublication,
}: {
  cards: PollCard[];
  page: number;
  totalPages: number;
  /** Adresse d'une page de la liste, filtres conservés */
  hrefForPage: (page: number) => string;
  electionSlug: string;
  /** Réserve électorale en cours : date de première publication affichée sur chaque sondage */
  showPublication: boolean;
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
          <PollCardView key={card.pollGroup} card={card} electionSlug={electionSlug} showPublication={showPublication} />
        ))}
      </ol>
      {totalPages > 1 ? (
        <nav aria-label="Pages de la liste des sondages" className="mt-4 flex items-center gap-4 text-sm">
          {page > 1 ? (
            <Link href={`${hrefForPage(page - 1)}#list-title`} className="text-blue underline">
              Plus récents
            </Link>
          ) : null}
          <span className="text-mute">
            Page {page} sur {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={`${hrefForPage(page + 1)}#list-title`} className="text-blue underline">
              Plus anciens
            </Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}

/** Numéro de page demandé (?page=) ; 1 s'il est absent ou mal écrit (getPollCards ramène une page hors limites à 1). */
export function requestedPage(value: string | string[] | undefined): number {
  return typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 1;
}

export type SearchQuery = Record<string, string | string[] | undefined>;

function valuesOf(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return typeof value === "string" ? [value] : value;
}

/** Instituts cochés (?institut=… répété) parmi ceux du tour ; null : tous (aucun filtre, ou tous cochés). */
export function selectedInstitutes(query: SearchQuery, all: readonly string[]): string[] | null {
  const asked = new Set(valuesOf(query.institut));
  const kept = all.filter((name) => asked.has(name));
  return kept.length === 0 || kept.length === all.length ? null : kept;
}

/** Points limités aux instituts cochés ; la moyenne reste celle de tous les instituts (choix de Pablo du 14/12/2026, option A). */
export function filterPoints(list: readonly SubjectSeries[], institutes: readonly string[] | null): SubjectSeries[] {
  if (institutes === null) return [...list];
  const kept = new Set(institutes);
  return list.map((s) => ({ ...s, points: s.points.filter((p) => kept.has(p.institute)) }));
}

/** Adresse de la page avec ses paramètres (les valeurs multiples répètent la clé). */
export function hrefWith(path: string, params: Record<string, string | readonly string[] | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue;
    for (const v of typeof value === "string" ? [value] : value) search.append(key, v);
  }
  const text = search.toString();
  return text ? `${path}?${text}` : path;
}

/**
 * Filtre par institut : formulaire envoyé au serveur (fonctionne sans JavaScript), tous cochés par défaut. Les
 * paramètres d'autres réglages de la page sont gardés en champs cachés.
 */
export function InstituteFilter({
  path,
  institutes,
  selected,
  keep,
}: {
  path: string;
  institutes: readonly string[];
  selected: readonly string[] | null;
  keep: Record<string, string | null>;
}) {
  const checked = new Set(selected ?? institutes);
  return (
    <form action={path} method="get" className="mb-6 rounded-xl border border-line p-3 text-sm">
      <fieldset>
        <legend className="mb-2 font-semibold">Instituts affichés</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {institutes.map((name) => (
            <label key={name} className="inline-flex items-center gap-1.5">
              <input type="checkbox" name="institut" value={name} defaultChecked={checked.has(name)} className="accent-blue" />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      {Object.entries(keep).map(([key, value]) =>
        value === null ? null : <input key={key} type="hidden" name={key} value={value} />,
      )}
      <div className="mt-3 flex items-center gap-4">
        <button type="submit" className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-bg">
          Appliquer
        </button>
        {selected !== null ? (
          <Link href={hrefWith(path, keep)} className="text-blue underline">
            Tous les instituts
          </Link>
        ) : null}
        <span className="text-mute">
          {selected === null
            ? "Tous les instituts sont affichés."
            : `${selected.length} institut${selected.length > 1 ? "s" : ""} sur ${institutes.length} : les points et la liste sont filtrés, la courbe reste la moyenne de tous les instituts.`}
        </span>
      </div>
    </form>
  );
}

/**
 * Page sans sondage (choix de Pablo du 14/12/2026, option A) : message explicite et lien vers les sondages de l'élection
 * précédente qui en a.
 */
export function NoPolls({
  election,
  other,
}: {
  election: Pick<Election, "type" | "year">;
  other: Pick<Election, "slug" | "type" | "year"> | null;
}) {
  return (
    <p className="rounded-xl border border-line p-4 text-sm text-mute">
      Aucun sondage publié pour la {electionName(election)} pour l&apos;instant.
      {other ? (
        <>
          {" "}
          <Link href={`/${other.slug}/sondages`} className="text-blue underline">
            Voir les sondages de la {electionName(other)}
          </Link>
          .
        </>
      ) : null}
    </p>
  );
}

const parisDay = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long", year: "numeric" });

/**
 * Bandeau de la réserve électorale (décision 7A) : la page reste visible, figée sur les sondages publiés avant le début
 * de la plage.
 */
export function ReserveBanner({ window }: { window: ReserveWindow }) {
  return (
    <div role="status" className="mb-6 rounded-xl border-2 border-red p-4 text-sm">
      <p className="mb-1 font-semibold">
        Réserve électorale du {window.round === 1 ? "1er" : "2nd"} tour : aucun nouveau sondage n&apos;est publié ni
        commenté du {parisDay.format(window.start)} à 0 h au {parisDay.format(window.end)} à 20 h (heure de Paris).
      </p>
      <p className="text-mute">
        Page figée : moyenne et sondages publiés avant le {parisDay.format(window.start)}, avec pour chacun sa date de
        première publication, son commanditaire et son institut.{" "}
        <a href={POLL_LAW_RULE.source.url} target="_blank" rel="noopener noreferrer" className="text-blue underline">
          {POLL_LAW_RULE.source.label}
          <span className="sr-only"> (nouvel onglet)</span>
        </a>
      </p>
    </div>
  );
}

/** Couleurs neutres des deux instituts comparés (aucune couleur de parti). */
const COMPARISON_COLORS = ["var(--ink)", "var(--faint)"] as const;

/**
 * Comparaison de deux instituts pour un sujet (étape 7) : les sondages de chaque institut en points reliés dans l'ordre
 * des dates, sans moyenne. Formulaire envoyé au serveur ; le filtre par institut est gardé en champs cachés.
 */
export function InstituteComparison({
  path,
  subjects,
  institutes,
  subjectKey,
  pair,
  keep,
  details,
}: {
  path: string;
  subjects: readonly SubjectSeries[];
  institutes: readonly string[];
  subjectKey: string | null;
  pair: [string, string] | null;
  keep: readonly string[] | null;
  details: ReadonlyMap<string, PollDetail>;
}) {
  const subject = subjects.find((s) => s.subject.key === subjectKey) ?? null;
  const compared =
    subject && pair
      ? pair.map((institute, i) => {
          const one = { ...subject, points: subject.points.filter((p) => p.institute === institute) };
          const [chart] = toChartSeries([one], details);
          const points = [...chart.points].sort((a, b) => a.x - b.x);
          const line: ChartSeries["average"] = points.map((p, index) => ({
            ...p,
            label: index === points.length - 1 ? institute : undefined,
          }));
          return { ...chart, key: institute, name: `${subject.subject.name} · ${institute}`, color: COMPARISON_COLORS[i], points, average: line };
        })
      : null;
  return (
    <section aria-labelledby="compare-title" className="mb-10">
      <h2 id="compare-title" className="mb-1 font-display text-[22px] font-bold">
        Comparer deux instituts
      </h2>
      <p className="mb-3 text-sm text-mute">
        Pour un candidat ou une personnalité : les sondages de chaque institut, reliés dans l&apos;ordre des dates, sans
        moyenne.
      </p>
      <form action={`${path}#compare-title`} method="get" className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          Sujet
          <select name="sujet" defaultValue={subject?.subject.key ?? ""} className="rounded-lg border border-line bg-bg px-2 py-1.5">
            <option value="" disabled>
              Choisir
            </option>
            {subjects.map((s) => (
              <option key={s.subject.key} value={s.subject.key}>
                {s.subject.name}
              </option>
            ))}
          </select>
        </label>
        {(["institutA", "institutB"] as const).map((name, i) => (
          <label key={name} className="flex flex-col gap-1">
            Institut {i + 1}
            <select name={name} defaultValue={pair?.[i] ?? ""} className="rounded-lg border border-line bg-bg px-2 py-1.5">
              <option value="" disabled>
                Choisir
              </option>
              {institutes.map((institute) => (
                <option key={institute} value={institute}>
                  {institute}
                </option>
              ))}
            </select>
          </label>
        ))}
        {(keep ?? []).map((institute) => (
          <input key={institute} type="hidden" name="institut" value={institute} />
        ))}
        <button type="submit" className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-bg">
          Comparer
        </button>
      </form>
      {compared ? (
        compared.every((c) => c.points.length === 0) ? (
          <p className="text-sm text-mute">Aucun sondage de ces deux instituts ne teste ce sujet.</p>
        ) : (
          <>
            <PollChart series={compared} domain={timeDomain([subject as SubjectSeries])} height={360} yStep={5} />
            <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {compared.map((c, i) => (
                <li key={c.key} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="inline-block size-2.5 rounded-full" style={{ background: COMPARISON_COLORS[i] }} />
                    {pair?.[i]}
                  </span>
                  <span className="tabular-nums text-mute">
                    {c.points.length} sondage{c.points.length > 1 ? "s" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )
      ) : null}
    </section>
  );
}

/** Sujet et paire d'instituts demandés pour la comparaison (?sujet=…&institutA=…&institutB=…), s'ils existent. */
export function comparisonRequest(
  query: SearchQuery,
  subjects: readonly SubjectSeries[],
  institutes: readonly string[],
): { subjectKey: string | null; pair: [string, string] | null } {
  const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null);
  const key = one(query.sujet);
  const a = one(query.institutA);
  const b = one(query.institutB);
  const subjectKey = key !== null && subjects.some((s) => s.subject.key === key) ? key : null;
  const pair = a !== null && b !== null && a !== b && institutes.includes(a) && institutes.includes(b) ? ([a, b] as [string, string]) : null;
  return { subjectKey, pair };
}
