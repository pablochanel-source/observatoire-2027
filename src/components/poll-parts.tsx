import Link from "next/link";
import { CandidatePhotoBlock } from "@/components/candidate-photo";
import { InfoDot } from "@/components/info-dot";
import { PollChart, type ChartSeries } from "@/components/poll-chart";
import { PollColumns, type PollColumnsRow } from "@/components/poll-columns";
import { SourceLink } from "@/components/source-link";
import type { Election } from "@/generated/prisma/client";
import { electionName } from "@/lib/election";
import type { ReserveWindow } from "@/lib/electoral-reserve";
import { AVERAGE_WINDOW_DAYS, AVERAGE_WINDOWS, type AverageWindow, averageWindowOf } from "@/lib/poll-average";
import { familyColor } from "@/lib/political-families";
import {
  POLL_LAW_RULE,
  POLL_METHOD_RULE,
  clipSeries,
  type DateRange,
  dateRangeOf,
  type DuelSeries,
  type PollCard,
  type PollDetail,
  type PollSubject,
  type SubjectSeries,
  summaryOf,
} from "@/lib/polls";
import { SOURCE_ANCHORS, sourcesHref } from "@/lib/sources";

/** Éléments communs aux onglets « 1er tour » et « 2nd tour » de la page Sondages. */

export const numberFr = new Intl.NumberFormat("fr-FR");
export const percentFr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** Score d'un sondage : « < 1 % » s'il est publié ainsi (enregistré à 0, décision de Pablo du 16/12/2026). */
export function scoreText(value: number, belowOne: boolean): string {
  return belowOne ? "< 1 %" : `${percentFr.format(value)} %`;
}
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
            belowOne: p.belowOne.has(s.subject.key),
          },
        ];
      }),
      average,
    };
  });
}

/** Intervalle de l'axe du temps : du premier au dernier sondage ou jour de moyenne des séries. */
export function timeDomain(list: readonly SubjectSeries[]): [number, number] {
  const times = list.flatMap((s) => [
    ...s.points.map((p) => p.fieldworkEnd.getTime()),
    ...s.average.map((a) => a.date.getTime()),
  ]);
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
  const reportUrl = card.reportUrl;
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-[17px] font-bold">
          {card.institute}
          <span className="font-sans text-sm font-normal text-mute"> pour {card.sponsor ?? "commanditaire non communiqué"}</span>
        </h3>
        <span className="flex gap-3 text-sm">
          {reportUrl ? (
            <a href={reportUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
              Rapport de l&apos;institut<span className="sr-only"> {card.institute}, source des scores (nouvel onglet)</span>
            </a>
          ) : null}
          <a href={card.noticeUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
            Notice<span className="sr-only"> du sondage {card.institute} (nouvel onglet)</span>
          </a>
        </span>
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
            {h.noticeUrl !== card.noticeUrl ? (
              <p className="mb-1.5 text-xs">
                <a href={h.noticeUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                  Notice de cette hypothèse<span className="sr-only"> (nouvel onglet)</span>
                </a>
              </p>
            ) : null}
            <ul className="space-y-0.5 text-sm">
              {h.scores.map((s) => (
                <li key={s.subject.key} className="flex items-baseline justify-between gap-3">
                  <SubjectName subject={s.subject} electionSlug={electionSlug} />
                  <span className="tabular-nums">
                    {scoreText(s.value, s.belowOne)}
                    {s.belowOne ? null : (
                      <span className="text-mute">
                        {" "}
                        {s.margin === null ? "(marge non communiquée)" : `± ${marginFr.format(s.margin)}`}
                      </span>
                    )}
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


function Pagination({
  page,
  totalPages,
  hrefForPage,
}: {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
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
  keep: Record<string, string | readonly string[] | null>;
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
      {Object.entries(keep).flatMap(([key, value]) =>
        value === null
          ? []
          : (typeof value === "string" ? [value] : value).map((v) => (
              <input key={`${key}-${v}`} type="hidden" name={key} value={v} />
            )),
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
    <div id="compare-title" className="scroll-mt-4">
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
            <PollChart
              series={compared}
              domain={timeDomain([subject as SubjectSeries])}
              height={360}
              yStep={5}
              windowDays={(subject as SubjectSeries).windowDays}
            />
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
    </div>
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

/** Variation en points (« +6,5 pts », « −0,8 pt », « stable »). */
export function changeLabel(change: number | null): string {
  if (change === null) return "—";
  if (Math.abs(change) < 0.05) return "stable";
  const sign = change > 0 ? "+" : "−";
  const value = Math.abs(change);
  return `${sign}${percentFr.format(value)} pt${value >= 2 ? "s" : ""}`;
}

/**
 * Petite courbe de la moyenne d'un ou plusieurs sujets (duel du 2nd tour), sur une échelle commune propre à la carte
 * (du plus bas au plus haut de la période, plus une marge) et un axe du temps réel.
 */
function Sparkline({ lines, from }: { lines: { series: SubjectSeries; color: string }[]; from: number }) {
  const kept = lines.map((l) => ({ color: l.color, values: l.series.average.filter((a) => a.date.getTime() >= from) }));
  const all = kept.flatMap((l) => l.values);
  if (all.length < 2) return <div className="h-[72px]" />;
  const low = Math.min(...all.map((a) => a.value));
  const high = Math.max(...all.map((a) => a.value));
  const start = Math.min(...all.map((a) => a.date.getTime()));
  const end = Math.max(...all.map((a) => a.date.getTime()));
  const pad = Math.max((high - low) * 0.15, 0.5);
  const bottom = low - pad;
  const span = high + pad - bottom;
  const x = (time: number) => (end === start ? 0 : ((time - start) * 252) / (end - start));
  return (
    <svg viewBox="0 0 252 90" preserveAspectRatio="none" aria-hidden="true" className="h-[72px] w-full">
      {kept.map((l, i) => (
        <polyline
          key={i}
          points={l.values.map((a) => `${x(a.date.getTime()).toFixed(1)},${(90 - ((a.value - bottom) * 90) / span).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={l.color}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

const monthYear = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "short", year: "numeric" });

/**
 * Piste B (choix de Pablo du 14/12/2026) : une carte par sujet encore testé, dans l'ordre des moyennes (ordre factuel) :
 * photo, moyenne, variation sur la fenêtre de la moyenne, petite courbe des 6 derniers mois à sa propre échelle, plus bas et plus haut
 * des sondages des 30 derniers jours.
 */
export function SubjectCards({
  series,
  lastTime,
  path,
  selected,
  keep,
  selectHref,
  allHref,
}: {
  series: readonly SubjectSeries[];
  lastTime: number | null;
  /** Adresse de la page : la sélection de candidats à comparer est envoyée au serveur (?candidat=…) */
  path: string;
  selected: readonly string[];
  /** Autres réglages de la page, gardés en champs cachés */
  keep: Record<string, string | readonly string[] | null>;
  /** Lien qui sélectionne un seul sujet : son historique et son évolution (demande de Pablo du 14/12/2026) */
  selectHref: (key: string) => string;
  /** Lien qui sélectionne tous les sujets */
  allHref: string;
}) {
  const checked = new Set(selected);
  const from = (lastTime ?? 0) - 182 * 24 * 60 * 60 * 1000;
  const firstDay = series.flatMap((s) => s.average.filter((a) => a.date.getTime() >= from)).map((a) => a.date.getTime());
  const fromLabel = firstDay.length > 0 ? monthYear.format(new Date(Math.min(...firstDay))) : null;
  return (
    <section aria-labelledby="cards-title" className="mb-10">
      <h2 id="cards-title" className="mb-1 font-display text-[22px] font-bold">
        Moyenne sur {series[0]?.windowDays ?? AVERAGE_WINDOW_DAYS} jours
      </h2>
      <p className="mb-4 text-sm text-mute">
        Une carte par candidat, de la plus haute à la plus basse moyenne. Chaque petite courbe
        {fromLabel && lastTime !== null ? ` (${fromLabel} → ${monthYear.format(new Date(lastTime))})` : ""} a sa propre
        échelle : on compare les candidats par le chiffre, pas par la hauteur de la courbe.
      </p>
      <form action={`${path}#compare-subjects`} method="get">
      {Object.entries(keep).flatMap(([key, value]) =>
        value === null ? [] : (typeof value === "string" ? [value] : value).map((v) => (
          <input key={`${key}-${v}`} type="hidden" name={key} value={v} />
        )),
      )}
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <button type="submit" className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-bg">
          Comparer les candidats cochés
        </button>
        {/* Export des cases cochées, même sans avoir cliqué « Comparer » (bug signalé par Pablo le 15/12/2026) : la page
            renvoie vers /api/sondages/export avec ces candidats (paramètre telecharger=excel). */}
        <button
          type="submit"
          name={DOWNLOAD_PARAM}
          value="excel"
          className="rounded-lg border border-ink px-3 py-1.5 font-semibold"
        >
          Télécharger les candidats cochés (Excel)
        </button>
        <Link href={allHref} className="text-blue underline">
          Comparer tous les candidats
        </Link>
        <span className="text-mute">Cliquez sur un nom pour voir ses sondages et son évolution.</span>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {series.map((s) => {
          const summary = summaryOf(s, lastTime);
          const name = (
            <Link href={selectHref(s.subject.key)} className="inline-flex items-center gap-1.5 hover:underline">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 flex-none rounded-full"
                style={{ background: colorOf(s.subject) }}
              />
              <span className={s.subject.kind === "person" ? "italic text-mute" : undefined}>{s.subject.name}</span>
            </Link>
          );
          return (
            <li key={s.subject.key} className="flex flex-col gap-2 rounded-2xl border border-line p-4">
              {s.subject.kind === "candidate" ? (
                <CandidatePhotoBlock fullName={s.subject.name} photoUrl={s.subject.photoUrl} size="small">
                  <span className="text-sm font-semibold leading-snug">{name}</span>
                </CandidatePhotoBlock>
              ) : (
                <span className="text-sm font-semibold">{name}</span>
              )}
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-[34px] font-extrabold leading-none tabular-nums">
                  {summary.average ? `${percentFr.format(summary.average.value)} %` : "—"}
                </span>
                <span className="text-right text-[13px] text-mute">
                  {summary.average ? `${changeLabel(summary.change)} / ${s.windowDays} j` : "pas de moyenne (moins de 3 instituts)"}
                </span>
              </div>
              <Sparkline lines={[{ series: s, color: colorOf(s.subject) }]} from={from} />
              <label className="mt-1 inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="candidat"
                  value={s.subject.key}
                  defaultChecked={checked.has(s.subject.key)}
                  className="size-4 accent-blue"
                />
                Comparer<span className="sr-only"> {s.subject.name}</span>
              </label>
              <span className="text-xs text-mute">
                Sondages des 30 derniers jours :{" "}
                {summary.recentRange
                  ? `${summary.recentRange.minBelowOne ? "< 1" : percentFr.format(summary.recentRange.min)} – ${percentFr.format(summary.recentRange.max)} %`
                  : "aucun"}
                {summary.average ? ` · ${summary.average.institutes} instituts` : ""}
              </span>
            </li>
          );
        })}
      </ol>
      </form>
    </section>
  );
}

/** Périodes du graphique (?periode=), 3 mois par défaut (piste A). */
export const CHART_PERIODS = [
  { value: "3m", label: "3 mois", days: 91 },
  { value: "6m", label: "6 mois", days: 182 },
  { value: "tout", label: "Toute la campagne", days: null },
] as const;
/** Période du graphique : un choix de CHART_PERIODS, ou des dates libres (?du=&au=, prioritaires ; demande du 15/12/2026). */
export type ChartPeriod =
  | (typeof CHART_PERIODS)[number]
  | { value: "dates"; label: string; days: null; range: DateRange };

export function chartPeriod(query: SearchQuery): ChartPeriod {
  const range = dateRangeOf(query.du, query.au);
  if (range !== null) {
    return {
      value: "dates",
      label: `du ${dayMonthYear.format(new Date(range.from))} au ${dayMonthYear.format(new Date(range.to))}`,
      days: null,
      range,
    };
  }
  return CHART_PERIODS.find((p) => p.value === query.periode) ?? CHART_PERIODS[0];
}

/** Valeurs ?du= et ?au= à garder dans les liens (null sans dates libres). */
export function periodDates(period: ChartPeriod): { du: string | null; au: string | null } {
  if (period.value !== "dates") return { du: null, au: null };
  const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
  return { du: iso(period.range.from), au: iso(period.range.to) };
}

/** Fenêtre de la moyenne demandée (?moyenne=), 30 jours par défaut. */
export function averageWindow(query: SearchQuery): AverageWindow {
  return averageWindowOf(query.moyenne);
}

/**
 * Réglages communs aux deux tours (demande de Pablo du 15/12/2026, option A) : fenêtre de la moyenne (30, 60, 90 ou
 * 120 jours) et période en dates libres pour les graphiques et l'export. Formulaire envoyé au serveur (sans JavaScript).
 */
export function PollSettings({
  windowDays,
  windowHref,
  period,
  path,
  keep,
  clearDatesHref,
  bounds,
}: {
  windowDays: AverageWindow;
  windowHref: (w: AverageWindow) => string;
  period: ChartPeriod;
  path: string;
  /** Réglages gardés en champs cachés quand on envoie les dates (sans du, au, periode) */
  keep: Record<string, string | readonly string[] | null>;
  clearDatesHref: string;
  /** Premier et dernier jour des sondages du tour, bornes des champs de date */
  bounds: [number, number];
}) {
  const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
  const dates = periodDates(period);
  return (
    <section aria-label="Réglages" className="mb-8 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl border border-line p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">Moyenne sur</span>
        {AVERAGE_WINDOWS.map((w) => (
          <Pill key={w} href={windowHref(w)} active={w === windowDays}>
            {w} jours
          </Pill>
        ))}
      </div>
      <form action={path} method="get" className="flex flex-wrap items-center gap-2">
        {Object.entries(keep).flatMap(([key, value]) =>
          value === null ? [] : (typeof value === "string" ? [value] : value).map((v) => (
            <input key={`${key}-${v}`} type="hidden" name={key} value={v} />
          )),
        )}
        <span className="font-semibold">Période</span>
        <label className="inline-flex items-center gap-1.5">
          du
          <input type="date" name="du" required defaultValue={dates.du ?? ""} min={iso(bounds[0])} max={iso(bounds[1])} className="rounded-lg border border-line bg-bg px-2 py-1" />
        </label>
        <label className="inline-flex items-center gap-1.5">
          au
          <input type="date" name="au" required defaultValue={dates.au ?? ""} min={iso(bounds[0])} max={iso(bounds[1])} className="rounded-lg border border-line bg-bg px-2 py-1" />
        </label>
        <button type="submit" className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-bg">
          Afficher
        </button>
        {period.value === "dates" ? (
          <Link href={clearDatesHref} className="text-blue underline">
            Effacer les dates
          </Link>
        ) : null}
      </form>
      <p className="basis-full text-mute">
        La moyenne de chaque jour donne une voix à chaque institut : la moyenne de ses sondages des {windowDays} jours
        précédents ; plus la fenêtre est longue, plus la courbe est lisse et lente à réagir. Les dates choisissent la période des graphiques
        et de l&apos;export.
      </p>
    </section>
  );
}

/** Séries limitées à la période ; points de chaque sondage seulement si demandés (?points=1). */
export function chartWindow(
  list: readonly SubjectSeries[],
  period: ChartPeriod,
  lastTime: number | null,
  withPoints: boolean,
): SubjectSeries[] {
  if (period.value === "dates") {
    return list.map((s) => {
      const clipped = clipSeries(s, period.range);
      return { ...clipped, points: withPoints ? clipped.points : [] };
    });
  }
  const from = period.days === null || lastTime === null ? -Infinity : lastTime - period.days * 24 * 60 * 60 * 1000;
  return list.map((s) => ({
    ...s,
    points: withPoints ? s.points.filter((p) => p.fieldworkEnd.getTime() >= from) : [],
    average: s.average.filter((a) => a.date.getTime() >= from),
  }));
}

/** Pastille de choix (lien) : période, points. */
export function Pill({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`rounded-full border px-4 py-2 text-[13px] ${
        active ? "border-ink bg-ink font-semibold text-bg" : "border-line font-medium hover:border-mute"
      }`}
    >
      {children}
    </Link>
  );
}

/**
 * Liste compacte du 1er tour (piste A) : une ligne par sondage avec les scores des premiers sujets en colonnes (moyenne
 * des hypothèses, décision 4A) ; « Détail » déplie la fiche complète (mentions, marges, notice, hypothèses).
 */
export function PollTable({
  cards,
  columns,
  page,
  totalPages,
  hrefForPage,
  electionSlug,
  showPublication,
  titleId = "list-title",
  title = "Tous les sondages",
  duels = false,
}: {
  cards: PollCard[];
  columns: readonly PollSubject[];
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  electionSlug: string;
  showPublication: boolean;
  titleId?: string;
  title?: string;
  /**
   * 2nd tour : une hypothèse = un duel. Les colonnes ne lisent que les hypothèses qui opposent exactement les sujets
   * des colonnes, et la colonne « Résultats » donne chaque duel du sondage.
   */
  duels?: boolean;
}) {
  const columnKeys = new Set(columns.map((c) => c.key));
  const counted = (h: PollCard["hypotheses"][number]) =>
    !duels || (h.scores.length === columnKeys.size && h.scores.every((sc) => columnKeys.has(sc.subject.key)));
  // Score sans « % » ; « < 1 » quand toutes les hypothèses le publient ainsi
  const scoreNumber = (value: number, belowOne: boolean) => (belowOne ? "< 1" : percentFr.format(value));
  const valueOf = (card: PollCard, key: string) => {
    const scores = card.hypotheses.filter(counted).flatMap((h) => h.scores.filter((s) => s.subject.key === key));
    return scores.length === 0
      ? null
      : {
          value: scores.reduce((a, s) => a + s.value, 0) / scores.length,
          belowOne: scores.every((s) => s.belowOne),
        };
  };
  const shortName = (subject: PollSubject) => subject.name.split(" ").slice(1).join(" ") || subject.name;
  // Sujets d'un sondage avec leur score (moyenne des hypothèses qui les testent), du plus haut au plus bas
  const resultsOf = (card: PollCard) => {
    const bySubject = new Map<string, { subject: PollSubject; values: number[]; belowOne: boolean }>();
    for (const score of card.hypotheses.flatMap((h) => h.scores)) {
      const entry = bySubject.get(score.subject.key) ?? { subject: score.subject, values: [], belowOne: true };
      entry.values.push(score.value);
      entry.belowOne &&= score.belowOne;
      bySubject.set(score.subject.key, entry);
    }
    return [...bySubject.values()]
      .map((e) => ({
        subject: e.subject,
        value: e.values.reduce((a, b) => a + b, 0) / e.values.length,
        belowOne: e.belowOne,
      }))
      .sort((a, b) => b.value - a.value);
  };
  const grid =
    columns.length === 0 ? "180px 190px 1fr 64px" : `180px 190px repeat(${columns.length}, minmax(72px, 1fr)) 64px`;
  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="mb-1 scroll-mt-4 font-display text-[22px] font-bold">
        {title}
      </h2>
      <p className="mb-4 text-sm text-mute">
        Du plus récent au plus ancien ; scores en %, moyenne des hypothèses quand il y en a plusieurs. « Détail » donne le
        commanditaire, l&apos;échantillon, les marges d&apos;erreur (95 %), chaque hypothèse et la notice de la Commission
        des sondages.
      </p>
      <div className="overflow-x-auto">
        <div className="text-sm" style={{ minWidth: Math.max(760, 440 + columns.length * 84) }}>
          {/* Sans colonnes (tous les sondages du 2nd tour) : une colonne « Résultats » avec les sujets de chaque sondage */}
          <div
            aria-hidden="true"
            className="grid gap-3 border-b border-line py-2 text-xs text-mute"
            style={{ gridTemplateColumns: grid }}
          >
            <span>Institut</span>
            <span>Terrain</span>
            {columns.length === 0 ? <span>Résultats (%)</span> : null}
            {columns.map((c) => (
              <span key={c.key} className="text-right">
                {shortName(c)}
              </span>
            ))}
            <span />
          </div>
          {cards.map((card) => (
            <details key={card.pollGroup} className="group border-b border-soft">
              <summary
                className="grid cursor-pointer list-none items-baseline gap-3 py-2 [&::-webkit-details-marker]:hidden"
                style={{ gridTemplateColumns: grid }}
              >
                <span className="font-semibold">{card.institute}</span>
                <span className="text-mute">{fieldworkLabel(card.fieldworkStart, card.fieldworkEnd)}</span>
                {columns.length === 0 ? (
                  <span className="tabular-nums">
                    {duels
                      ? card.hypotheses
                          .map((h) =>
                            [...h.scores]
                              .sort((a, b) => b.value - a.value)
                              .map((sc) => `${sc.subject.name} ${scoreNumber(sc.value, sc.belowOne)}`)
                              .join(" – "),
                          )
                          .join(" ; ")
                      : resultsOf(card)
                          .map((r) => `${r.subject.name} ${scoreNumber(r.value, r.belowOne)}`)
                          .join(" · ")}
                  </span>
                ) : null}
                {columns.map((c) => {
                  const value = valueOf(card, c.key);
                  return (
                    <span key={c.key} className="text-right tabular-nums">
                      <span className="sr-only">{c.name} : </span>
                      {value === null ? <span className="text-mute">—</span> : scoreNumber(value.value, value.belowOne)}
                    </span>
                  );
                })}
                <span className="text-right text-blue underline group-open:no-underline">Détail</span>
              </summary>
              <ul className="pb-3">
                <PollCardView card={card} electionSlug={electionSlug} showPublication={showPublication} />
              </ul>
            </details>
          ))}
        </div>
      </div>
      <Pagination page={page} totalPages={totalPages} hrefForPage={hrefForPage} />
    </section>
  );
}

/** Nombre de sondages montrés en colonnes : 12 pour 3 sujets au plus, 6 au-delà pour rester lisible. */
function pollColumnsCount(subjects: number): number {
  return subjects <= 3 ? 12 : 6;
}

/** Sujets cochés (?candidat=… répété) parmi les sujets affichés, dans l'ordre des cartes, sans limite (demande du 14/12/2026). */
/** Paramètre du bouton « Télécharger les candidats cochés » : la page redirige vers l'export Excel. */
export const DOWNLOAD_PARAM = "telecharger";

export function selectedSubjects(query: SearchQuery, subjects: readonly SubjectSeries[]): string[] {
  const asked = new Set(valuesOf(query.candidat));
  return subjects.filter((s) => asked.has(s.subject.key)).map((s) => s.subject.key);
}

/** Couleurs neutres quand deux des 3 sujets comparés au plus ont la même couleur de famille ; au-delà, couleurs de famille. */
const NEUTRAL_COLORS = ["var(--ink)", "var(--mute)", "var(--faint)"] as const;

/** Types de graphique de la comparaison de candidats (?graphe=, demande de Pablo du 14/12/2026), colonnes par défaut. */
export const COMPARISON_CHART_TYPES = [
  { value: "colonnes", label: "Colonnes" },
  { value: "courbes", label: "Courbes" },
  { value: "points", label: "Points" },
] as const;
export type ComparisonChartType = (typeof COMPARISON_CHART_TYPES)[number];

export function comparisonChartType(query: SearchQuery): ComparisonChartType {
  return COMPARISON_CHART_TYPES.find((t) => t.value === query.graphe) ?? COMPARISON_CHART_TYPES[0];
}

/**
 * Comparaison de 1 à 3 candidats (demande de Pablo du 14/12/2026) : photos et moyenne actuelle, puis, au choix, leurs
 * scores dans les derniers sondages qui testent au moins l'un d'eux en colonnes groupées par sondage (moyenne des
 * hypothèses, décision 4A), leurs courbes de moyenne, ou leurs courbes avec chaque sondage en point, sur la période
 * choisie pour le graphique « Évolution ».
 */
export function SubjectComparison({
  subjects,
  clearHref,
  electionSlug,
  details,
  lastTime,
  period,
  chartType,
  hrefForChartType,
  children,
  title,
  periodHref,
}: {
  subjects: readonly SubjectSeries[];
  /** Lien « Effacer la sélection » ; null : pas de lien (duel du 2nd tour) */
  clearHref: string | null;
  electionSlug: string;
  details: ReadonlyMap<string, PollDetail>;
  lastTime: number | null;
  period: ChartPeriod;
  chartType: ComparisonChartType;
  hrefForChartType: (type: ComparisonChartType) => string;
  /** Historique des sondages des sujets comparés, affiché sous le graphique */
  children?: React.ReactNode;
  /** Début du titre (« Emmanuel MACRON – Marine LE PEN ») ; sinon « Leurs… » */
  title?: string;
  /** Pastilles de période propres à la section (2nd tour) ; sinon la période est celle du graphique « Évolution » */
  periodHref?: (period: ChartPeriod) => string;
}) {
  const familyColors = subjects.map((s) => colorOf(s.subject));
  const colors =
    subjects.length > NEUTRAL_COLORS.length || new Set(familyColors).size === familyColors.length
      ? familyColors
      : subjects.map((_, i) => NEUTRAL_COLORS[i]);
  const columnsCount = pollColumnsCount(subjects.length);
  const polls = new Map<string, PollColumnsRow>();
  for (const s of subjects) {
    for (const p of s.points) {
      const value = p.values.get(s.subject.key);
      if (value === undefined) continue;
      const detail = details.get(p.pollGroup);
      const row = polls.get(p.pollGroup) ?? {
        key: p.pollGroup,
        time: p.fieldworkEnd.getTime(),
        label: `${p.institute} · ${shortDay.format(p.fieldworkEnd)}`,
        title: `${p.institute}${detail?.sponsor ? ` pour ${detail.sponsor}` : ""}, terrain ${detail ? fieldworkLabel(detail.fieldworkStart, p.fieldworkEnd) : dayMonthYear.format(p.fieldworkEnd)}`,
        values: {},
        belowOne: [],
      };
      row.values[s.subject.key] = value;
      if (p.belowOne.has(s.subject.key)) row.belowOne.push(s.subject.key);
      polls.set(p.pollGroup, row);
    }
  }
  const averages = subjects.map((s) => summaryOf(s, lastTime).average);
  const windowed = chartWindow(subjects, period, lastTime, chartType.value === "points");
  const rows = [...polls.values()].sort((a, b) => b.time - a.time || a.label.localeCompare(b.label, "fr")).slice(0, columnsCount).reverse();
  return (
    <section id="compare-subjects" aria-labelledby="compare-subjects-title" className="mb-10 scroll-mt-4 rounded-2xl border border-line p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="compare-subjects-title" className="font-display text-[22px] font-bold">
          {title !== undefined
            ? `${title} : ${chartType.value === "colonnes" ? `${rows.length} derniers sondages` : `évolution (${period.label.toLowerCase()})`}`
            : chartType.value === "colonnes"
              ? `${subjects.length === 1 ? "Ses" : "Leurs"} ${rows.length} derniers sondages`
              : `${subjects.length === 1 ? "Son" : "Leur"} évolution (${period.label.toLowerCase()})`}
        </h2>
        {clearHref !== null ? (
          <Link href={clearHref} className="text-sm text-blue underline">
            Effacer la sélection
          </Link>
        ) : null}
      </div>
      <ul className="mb-4 flex flex-wrap gap-6">
        {subjects.map((s, i) => (
          <li key={s.subject.key} className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-3 w-6 rounded-sm" style={{ background: colors[i] }} />
            {s.subject.kind === "candidate" ? (
              <CandidatePhotoBlock fullName={s.subject.name} photoUrl={s.subject.photoUrl}>
                <Link href={`/${electionSlug}/parrainages/${s.subject.slug}`} className="font-semibold hover:underline">
                  {s.subject.name}
                </Link>
              </CandidatePhotoBlock>
            ) : (
              <SubjectName subject={s.subject} electionSlug={electionSlug} />
            )}
            <span className="font-display text-xl font-bold tabular-nums">
              {averages[i] ? (
                `${percentFr.format(averages[i].value)} %`
              ) : (
                <span className="text-sm font-normal text-mute">pas de moyenne</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <div role="group" aria-label="Type de graphique" className="mb-4 flex flex-wrap gap-2">
        {COMPARISON_CHART_TYPES.map((t) => (
          <Pill key={t.value} href={hrefForChartType(t)} active={t.value === chartType.value}>
            {t.label}
          </Pill>
        ))}
        {periodHref && chartType.value !== "colonnes" ? (
          <>
            <span className="mx-2 h-6 w-px self-center bg-line" aria-hidden="true" />
            {CHART_PERIODS.map((p) => (
              <Pill key={p.value} href={periodHref(p)} active={p.value === period.value}>
                {p.label}
              </Pill>
            ))}
          </>
        ) : null}
      </div>
      {chartType.value === "colonnes" ? (
        <PollColumns
          rows={rows}
          bars={subjects.map((s, i) => ({ key: s.subject.key, name: s.subject.name, color: colors[i] }))}
        />
      ) : (
        <PollChart
          windowDays={subjects[0]?.windowDays ?? AVERAGE_WINDOW_DAYS}
          series={toChartSeries(windowed, details).map((s, i) => ({ ...s, color: colors[i] }))}
          domain={timeDomain(windowed)}
          height={380}
          yStep={5}
        />
      )}
      <p className="mt-2 text-sm text-mute">
        {chartType.value === "colonnes"
          ? `Une colonne par candidat et par sondage, du plus ancien au plus récent ; survol : institut, commanditaire, dates. Sondages des ${columnsCount} plus récents qui testent au moins l'un d'eux.`
          : `Moyenne glissante sur ${subjects[0]?.windowDays ?? AVERAGE_WINDOW_DAYS} jours${chartType.value === "points" ? ", et chaque sondage en point ; survol : institut, dates, échantillon" : ""}${periodHref ? "" : ". Période réglée avec le graphique « Évolution »"}.`}{" "}
        {title !== undefined ? "Dernière moyenne" : "Moyenne actuelle"} à droite de chaque nom ; tous instituts, quels que soient
        ceux cochés plus bas.
      </p>
      {children ? <div className="mt-8">{children}</div> : null}
    </section>
  );
}

const shortDay = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "short" });

/** Fin de terrain du dernier sondage d'un duel (millisecondes UTC). */
export function duelLastTime(duel: DuelSeries): number {
  return Math.max(...duel.subjects.flatMap((s) => s.points.map((p) => p.fieldworkEnd.getTime())));
}

/**
 * Cartes des duels du 2nd tour (même présentation que le 1er tour, demande de Pablo du 15/12/2026), du plus testé au
 * moins testé : dernière moyenne de chaque candidat du duel, variation sur la fenêtre de la moyenne, petite courbe commune des 6 derniers
 * mois de test ; un duel sans moyenne (moins de 3 instituts) montre son dernier sondage. Un clic ouvre le duel.
 */
export function DuelCards({
  duels,
  title,
  intro,
  selectedKey,
  selectHref,
}: {
  duels: readonly DuelSeries[];
  /** Titre de la section ; null : pas de titre (cartes dans une section repliée) */
  title: string | null;
  intro: string;
  selectedKey: string | null;
  selectHref: (key: string) => string;
}) {
  return (
    <section aria-label={title ?? undefined} className="mb-10">
      {title !== null ? <h2 className="mb-1 font-display text-[22px] font-bold">{title}</h2> : null}
      <p className="mb-4 text-sm text-mute">{intro}</p>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {duels.map((duel) => {
          const lastTime = duelLastTime(duel);
          const summaries = duel.subjects.map((s) => summaryOf(s, lastTime));
          const hasAverage = summaries.some((sm) => sm.average !== null);
          const last = duel.subjects[0].points.reduce((a, b) => (b.fieldworkEnd.getTime() > a.fieldworkEnd.getTime() ? b : a));
          const selected = duel.key === selectedKey;
          return (
            <li
              key={duel.key}
              className={`flex flex-col gap-2 rounded-2xl border p-4 ${selected ? "border-ink" : "border-line"}`}
            >
              <Link
                href={selectHref(duel.key)}
                aria-current={selected ? "true" : undefined}
                className="flex flex-col gap-2 hover:[&_.duel-name]:underline"
              >
                {duel.subjects.map((s, i) => (
                  <span key={s.subject.key} className="flex items-center justify-between gap-2">
                    {s.subject.kind === "candidate" ? (
                      <CandidatePhotoBlock fullName={s.subject.name} photoUrl={s.subject.photoUrl} size="small">
                        <span className="duel-name text-sm font-semibold leading-snug">{s.subject.name}</span>
                      </CandidatePhotoBlock>
                    ) : (
                      <span className="duel-name text-sm font-semibold italic text-mute">{s.subject.name}</span>
                    )}
                    <span className="font-display text-[26px] font-extrabold leading-none tabular-nums" style={{ color: colorOf(s.subject) }}>
                      {summaries[i].average ? `${percentFr.format(summaries[i].average.value)} %` : ""}
                    </span>
                  </span>
                ))}
              </Link>
              {hasAverage ? (
                <>
                  <Sparkline
                    lines={duel.subjects.map((s) => ({ series: s, color: colorOf(s.subject) }))}
                    from={lastTime - 182 * 24 * 60 * 60 * 1000}
                  />
                  <span className="text-[13px] text-mute">
                    {duel.subjects[0].subject.name.split(" ").slice(1).join(" ")} {changeLabel(summaries[0].change)} / {duel.subjects[0].windowDays} j
                  </span>
                </>
              ) : (
                <span className="text-[13px] text-mute">
                  Pas de moyenne (moins de 3 instituts). Dernier sondage : {last.institute},{" "}
                  {duel.subjects
                    .map((s) => {
                      const value = last.values.get(s.subject.key);
                      return `${s.subject.name.split(" ").slice(1).join(" ")} ${value === undefined ? "non communiqué" : `${percentFr.format(value)} %`}`;
                    })
                    .join(" – ")}
                </span>
              )}
              <span className="mt-auto text-xs text-mute">
                {numberFr.format(duel.polls)} sondage{duel.polls > 1 ? "s" : ""} · dernier terrain terminé le{" "}
                {dayMonthYear.format(new Date(lastTime))}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Lien de téléchargement de l'export Excel des sondages (décision de Pablo du 15/12/2026) : le fichier suit la sélection
 * en cours (candidats ou duel, instituts). Ouvert à tous tant que l'authentification n'existe pas (Pass Pro à brancher).
 */
export function PollExportLink({
  href,
  selection,
  all,
}: {
  href: string;
  selection: string;
  /** Second lien, sans la sélection (2nd tour : tous les duels) */
  all?: { href: string; label: string };
}) {
  return (
    <p className="mb-6 text-sm">
      <a href={href} download className="font-semibold text-blue underline">
        Télécharger les données (Excel)
      </a>
      <span className="text-mute"> · {selection}</span>
      {all ? (
        <>
          {" · "}
          <a href={all.href} download className="text-blue underline">
            {all.label}
          </a>
        </>
      ) : null}
    </p>
  );
}
