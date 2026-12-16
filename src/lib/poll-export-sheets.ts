// Onglets « lisibles » de l'export Excel des sondages (décision de Pablo du 15/12/2026, piste B : couleurs, moins de
// données, un graphique en tête de chaque onglet). Couleurs calculées ici et écrites dans chaque case (write-excel-file
// ne propose pas d'échelle de couleurs) : en-têtes aux couleurs des familles, case plus foncée quand le score est plus
// haut pour ce sujet, écarts des instituts en bleu (plus bas) ou orange (plus haut). Les données complètes restent dans
// l'onglet Détail.
import type { Cell, Row } from "write-excel-file/node";
import {
  type ChartImage,
  gapStripImage,
  imageColor,
  type ImageLine,
  type ImageStrip,
  lineChartImage,
} from "@/lib/poll-chart-image";
import { AVERAGE_WINDOW_DAYS } from "@/lib/poll-average";
import type { DuelSeries, PollExportRow, PollSubject, SubjectSeries } from "@/lib/polls";

export const NOT_GIVEN = "Non communiqué";
/** Score publié « < 1 » (enregistré à 0, décision de Pablo du 16/12/2026) */
export const BELOW_ONE_TEXT = "< 1";
const DATE_FORMAT = "dd/mm/yyyy";
const PERCENT_FORMAT = "0.0";
const HEADER_BACKGROUND = "#1F2430";
const BAND_BACKGROUND = "#EEF0F4";
/** Écart des instituts : bleu = mesure plus bas que la moyenne, orange = plus haut (pas de rouge/vert : pas un jugement) */
const LOWER = "#3B6FD9";
const HIGHER = "#E8890C";
/** Un institut avec moins de sondages a un écart peu fiable : texte grisé */
const RELIABLE_POLLS = 5;
/** Hauteur d'une ligne de tableur en pixels (15 points), pour réserver la place d'une image au-dessus d'un tableau */
const ROW_PIXELS = 20;
const MONTHS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

export type Column = { label: string; series: SubjectSeries };

export const date = (value: Date): Cell => ({ value, format: DATE_FORMAT });
export const percent = (value: number | null): Cell =>
  value === null ? null : { value: Math.round(value * 10) / 10, format: PERCENT_FORMAT };
export const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/** En-tête de tableau ; `colors` : fond de chaque case (couleur de famille du sujet), sinon gris foncé. */
export function header(labels: string[], colors: (string | null)[] = []): Row {
  return labels.map((value, i) => ({
    value,
    fontWeight: "bold",
    textColor: "#FFFFFF",
    backgroundColor: colors[i] ?? HEADER_BACKGROUND,
    wrap: true,
    align: "center",
    alignVertical: "center",
  }));
}

/** Mélange de `color` avec le blanc : 0 = blanc, 1 = la couleur. */
function blend(color: string, amount: number): string {
  const channel = (i: number) => {
    const value = parseInt(color.slice(1 + 2 * i, 3 + 2 * i), 16);
    return Math.round(255 - (255 - value) * amount)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(1)}${channel(2)}`.toUpperCase();
}

/** Score en %, fond plus foncé quand il est plus haut dans [min, max] (valeurs de ce sujet dans le tableau). */
function shaded(value: number | null, color: string, min: number, max: number): Cell {
  if (value === null) return null;
  const ratio = max > min ? (value - min) / (max - min) : 0.5;
  return {
    value: Math.round(value * 10) / 10,
    format: PERCENT_FORMAT,
    align: "center",
    backgroundColor: blend(color, 0.06 + 0.5 * ratio),
  };
}

const lastName = (subject: PollSubject) =>
  subject.kind === "candidate" ? subject.name.split(" ").slice(1).join(" ") || subject.name : subject.name;

const monthLabel = (time: number) => `${MONTHS[new Date(time).getUTCMonth()]} ${new Date(time).getUTCFullYear()}`;

/** Onglet prêt à écrire : titre, explication, graphique en image, puis le tableau. */
export type ReadableSheet = { data: Row[]; image: ChartImage | null };

function withChart(title: string, explanation: string, chart: ChartImage | null, table: Row[]): ReadableSheet {
  const chartRows = chart === null ? 0 : Math.ceil(chart.height / ROW_PIXELS) + 1;
  return {
    data: [
      [{ value: title, fontWeight: "bold", fontSize: 14 }],
      [{ value: explanation, textColor: "#5B6070" }],
      [],
      ...Array.from({ length: chartRows }, (): Row => []),
      ...table,
    ],
    image: chart,
  };
}

/** Courbe de moyenne d'un sujet sur toute sa période, avec ses sondages en points si `withDots`. */
const fullLine = (series: SubjectSeries, name: string, withDots: boolean): ImageLine => ({
  name,
  color: imageColor(series.subject),
  dashed: series.subject.kind === "person",
  points: series.average.map((a) => ({ time: a.date.getTime(), value: a.value })),
  dots: withDots
    ? series.points.flatMap((p) => {
        const value = p.values.get(series.subject.key);
        return value === undefined ? [] : [{ time: p.fieldworkEnd.getTime(), value }];
      })
    : undefined,
});

function periodOf(lines: readonly SubjectSeries[]): { from: number; to: number } | null {
  const times = lines.flatMap((s) => [
    ...s.average.map((a) => a.date.getTime()),
    ...s.points.map((p) => p.fieldworkEnd.getTime()),
  ]);
  return times.length === 0 ? null : { from: Math.min(...times), to: Math.max(...times) };
}

/**
 * Onglet Évolution : moyenne glissante semaine par semaine (le lundi), de la plus récente à la plus ancienne, un
 * sujet par colonne ; graphique de toute la période pour `chartSeries` (1er tour : les sujets du tableau ; 2nd tour :
 * le duel mis en avant).
 */
export function evolutionSheet(
  columns: Column[],
  chartSeries: readonly SubjectSeries[],
  chartTitle: string,
): ReadableSheet {
  const days = columns[0]?.series.windowDays ?? AVERAGE_WINDOW_DAYS;
  const byDay = columns.map((c) => new Map(c.series.average.map((a) => [utcDay(a.date), a.value])));
  const mondays = [...new Set(columns.flatMap((c) => c.series.average.map((a) => utcDay(a.date))))]
    .filter((day) => new Date(day).getUTCDay() === 1)
    .sort((a, b) => b - a);
  const ranges = byDay.map((m) => {
    const values = mondays.flatMap((day) => (m.has(day) ? [m.get(day) as number] : []));
    return { min: Math.min(...values), max: Math.max(...values) };
  });
  const colors = columns.map((c) => imageColor(c.series.subject));
  // Période des moyennes seulement : les premiers sondages, avant qu'il y ait 3 instituts, n'ont pas de courbe
  const averageTimes = chartSeries.flatMap((series) => series.average.map((a) => a.date.getTime()));
  const period = averageTimes.length === 0 ? null : { from: Math.min(...averageTimes), to: Math.max(...averageTimes) };
  const chart =
    period === null
      ? null
      : lineChartImage(
          chartTitle,
          `Moyenne sur ${days} jours, tous instituts, sur la période choisie`,
          chartSeries.map((s) => fullLine(s, s.subject.name, false)),
          period.from,
          period.to,
        );
  return withChart(
    `Moyenne sur ${days} jours, semaine par semaine (%)`,
    "Une ligne par semaine (valeur du lundi), de la plus récente à la plus ancienne. Plus la case est foncée, plus le score est haut pour ce candidat. La moyenne jour par jour est sur la page Sondages.",
    chart,
    [
      header(["Semaine du", ...columns.map((c) => c.label)], [null, ...colors]),
      ...mondays.map((day) => [
        date(new Date(day)),
        ...byDay.map((m, i) => shaded(m.get(day) ?? null, colors[i], ranges[i].min, ranges[i].max)),
      ]),
    ],
  );
}

const pollInfo = (r: PollExportRow): Row => [r.institute, r.sponsor ?? NOT_GIVEN, date(r.fieldworkEnd), r.sampleSize];

/** Ligne de mois : repère de lecture qui répète les titres des colonnes. */
function monthBand(time: number, labels: string[], colors: (string | null)[]): Row {
  return [{ value: monthLabel(time), fontWeight: "bold", backgroundColor: BAND_BACKGROUND }, ...header(labels, colors)];
}

/**
 * Onglet Sondages, 1er tour : un sondage par ligne, regroupés par mois, seulement les sujets du tableau (moyenne de leurs
 * hypothèses, décision 4A) ; les autres personnalités testées restent dans l'onglet Détail.
 */
export function firstRoundPollsSheet(rows: PollExportRow[], subjects: SubjectSeries[]): ReadableSheet {
  const days = subjects[0]?.windowDays ?? AVERAGE_WINDOW_DAYS;
  const keys = subjects.map((s) => s.subject.key);
  const polls = new Map<string, { info: PollExportRow; values: Map<string, PollExportRow[]> }>();
  for (const r of rows) {
    if (!keys.includes(r.subject.key)) continue;
    const poll = polls.get(r.pollGroup) ?? { info: r, values: new Map<string, PollExportRow[]>() };
    poll.values.set(r.subject.key, [...(poll.values.get(r.subject.key) ?? []), r]);
    polls.set(r.pollGroup, poll);
  }
  const list = [...polls.values()].map(({ info, values }) => ({
    info,
    scores: keys.map((key) => {
      const all = values.get(key);
      return all ? all.reduce((a, b) => a + b.value, 0) / all.length : null;
    }),
    // Publié « < 1 » dans toutes les hypothèses : la case l'écrit tel quel
    belowOne: keys.map((key) => values.get(key)?.every((r) => r.belowOne) ?? false),
  }));
  const colors = subjects.map((s) => imageColor(s.subject));
  const ranges = keys.map((_, i) => {
    const values = list.flatMap((p) => (p.scores[i] === null ? [] : [p.scores[i] as number]));
    return { min: Math.min(...values), max: Math.max(...values) };
  });
  const labels = [
    "Commanditaire",
    "Fin du terrain",
    "Échantillon",
    ...subjects.map((s) => lastName(s.subject)),
    "Notice",
  ];
  const bandColors = [null, null, null, ...colors, null];
  const table: Row[] = [];
  let month = "";
  for (const poll of list) {
    const label = monthLabel(poll.info.fieldworkEnd.getTime());
    if (label !== month) {
      month = label;
      table.push(monthBand(poll.info.fieldworkEnd.getTime(), labels, bandColors));
    }
    table.push([
      ...pollInfo(poll.info),
      ...poll.scores.map((v, i) =>
        poll.belowOne[i] ? { value: BELOW_ONE_TEXT, align: "center" as const } : shaded(v, colors[i], ranges[i].min, ranges[i].max),
      ),
      poll.info.noticeUrl,
    ]);
  }
  const period = periodOf(subjects);
  const chart =
    period === null
      ? null
      : lineChartImage(
          "Tous les sondages et la moyenne",
          `Un point par sondage, la courbe est la moyenne sur ${days} jours (tous instituts)`,
          subjects.map((s) => fullLine(s, s.subject.name, true)),
          period.from,
          period.to,
        );
  return withChart(
    "Sondages du 1er tour, un par ligne (%)",
    "Regroupés par mois, du plus récent au plus ancien ; plus la case est foncée, plus le score est haut pour ce candidat. Chaque mois commence par une ligne qui rappelle les colonnes (la première colonne est l'institut). Toutes les mentions et les autres personnalités testées : onglet Détail.",
    chart,
    table,
  );
}

/** Onglet Sondages, 2nd tour : un duel par ligne, regroupés par mois, les candidats dans l'ordre de la page. */
export function secondRoundPollsSheet(
  rows: PollExportRow[],
  duels: readonly DuelSeries[],
  featured: DuelSeries | null,
): ReadableSheet {
  const days = featured?.subjects[0].windowDays ?? AVERAGE_WINDOW_DAYS;
  const rank = new Map(duels.flatMap((d) => d.subjects.map((s, i) => [`${d.key}#${s.subject.key}`, i] as const)));
  const byHypothesis = new Map<string, PollExportRow[]>();
  for (const r of rows) {
    const key = `${r.pollGroup}#${r.hypothesis}`;
    byHypothesis.set(key, [...(byHypothesis.get(key) ?? []), r]);
  }
  const labels = ["Commanditaire", "Fin du terrain", "Échantillon", "Candidat 1", "%", "Candidat 2", "%", "Notice"];
  const table: Row[] = [];
  let month = "";
  for (const pair of byHypothesis.values()) {
    const duelKey = pair
      .map((r) => r.subject.key)
      .sort()
      .join("|");
    const rankOf = (r: PollExportRow) => rank.get(`${duelKey}#${r.subject.key}`) ?? 0;
    const [a, b] = [...pair].sort((x, y) => rankOf(x) - rankOf(y));
    const label = monthLabel(a.fieldworkEnd.getTime());
    if (label !== month) {
      month = label;
      table.push(monthBand(a.fieldworkEnd.getTime(), labels, []));
    }
    const name = (r: PollExportRow): Cell => ({
      value: r.subject.name,
      textColor: imageColor(r.subject),
      fontWeight: "bold",
    });
    table.push([
      ...pollInfo(a),
      name(a),
      shaded(a.value, imageColor(a.subject), 30, 70),
      name(b),
      shaded(b.value, imageColor(b.subject), 30, 70),
      a.noticeUrl,
    ]);
  }
  const chartSeries = featured?.subjects ?? [];
  const period = periodOf(chartSeries);
  const chart =
    featured === null || period === null
      ? null
      : lineChartImage(
          `Tous les sondages du duel ${featured.subjects[0].subject.name} – ${featured.subjects[1].subject.name}`,
          `Un point par sondage, la courbe est la moyenne sur ${days} jours (tous instituts)`,
          chartSeries.map((s) => fullLine(s, s.subject.name, true)),
          period.from,
          period.to,
        );
  return withChart(
    "Sondages du 2nd tour, un duel par ligne (%)",
    "Regroupés par mois, du plus récent au plus ancien ; chaque mois commence par une ligne qui rappelle les colonnes (la première colonne est l'institut). Toutes les mentions : onglet Détail.",
    chart,
    table,
  );
}

/** Écart d'un institut sur un sujet : bleu s'il mesure plus bas que la moyenne, orange s'il mesure plus haut. */
function gapCell(value: number | null, reliable: boolean): Cell {
  if (value === null) return null;
  const strength = Math.min(1, Math.abs(value) / 3) * 0.7;
  return {
    value: Math.round(value * 10) / 10,
    format: "+0.0;-0.0;0.0",
    align: "center",
    backgroundColor: blend(value < 0 ? LOWER : HIGHER, strength),
    textColor: reliable ? undefined : "#8A8F9C",
    fontStyle: reliable ? undefined : "italic",
  };
}

/**
 * Onglet Instituts : pour chaque institut, écart moyen (en points) entre ses scores et la moyenne de l'Observatoire le
 * jour de la fin de son terrain (sondages où la moyenne existe ce jour-là), puis son dernier score publié. Instituts du
 * plus au moins actif ; ceux de moins de 5 sondages en gris (écart peu fiable) et absents du graphique.
 * `keep` : instituts retenus par le filtre de la page (null = tous).
 */
export function instituteSheet(columns: Column[], keep: string[] | null): ReadableSheet {
  const averages = columns.map((c) => new Map(c.series.average.map((a) => [utcDay(a.date), a.value])));
  const names = [...new Set(columns.flatMap((c) => c.series.points.map((p) => p.institute)))].filter(
    (name) => keep === null || keep.includes(name),
  );
  const colors = columns.map((c) => imageColor(c.series.subject));
  const stats = names.map((name) => {
    const polls = new Set<string>();
    let lastPoll = 0;
    const gaps = columns.map((c, i) => {
      const list: number[] = [];
      for (const p of c.series.points) {
        const value = p.values.get(c.series.subject.key);
        if (p.institute !== name || value === undefined) continue;
        polls.add(p.pollGroup);
        lastPoll = Math.max(lastPoll, p.fieldworkEnd.getTime());
        const average = averages[i].get(utcDay(p.fieldworkEnd));
        if (average !== undefined) list.push(value - average);
      }
      return list.length === 0 ? null : list.reduce((a, b) => a + b, 0) / list.length;
    });
    const lasts = columns.map((c) => {
      const latest = c.series.points
        .filter((p) => p.institute === name && p.values.has(c.series.subject.key))
        .reduce<
          (typeof c.series.points)[number] | null
        >((best, p) => (best === null || p.fieldworkEnd > best.fieldworkEnd ? p : best), null);
      return latest === null ? null : (latest.values.get(c.series.subject.key) ?? null);
    });
    return { name, polls: polls.size, lastPoll, gaps, lasts };
  });
  stats.sort((a, b) => b.polls - a.polls || a.name.localeCompare(b.name, "fr"));
  const labels = columns.map((c) => c.label);
  const ranges = columns.map((_, i) => {
    const values = stats.flatMap((s) => (s.lasts[i] === null ? [] : [s.lasts[i] as number]));
    return { min: Math.min(...values), max: Math.max(...values) };
  });
  const strips: ImageStrip[] = columns.flatMap((c, i) => {
    const dots = stats.flatMap((s) =>
      s.polls >= RELIABLE_POLLS && s.gaps[i] !== null ? [{ label: s.name, value: s.gaps[i] as number }] : [],
    );
    return dots.length === 0 ? [] : [{ name: c.label, color: colors[i], dots }];
  });
  const chart =
    strips.length === 0
      ? null
      : gapStripImage(
          "Comment chaque institut mesure chaque candidat",
          `Un point par institut (${RELIABLE_POLLS} sondages ou plus) : écart moyen à la moyenne de l'Observatoire, en points`,
          strips,
        );
  return withChart(
    "Écart de chaque institut à la moyenne de l'Observatoire (en points)",
    `Score de l'institut moins la moyenne de l'Observatoire le jour de la fin de son terrain, en moyenne sur ses sondages du tour. Orange : l'institut mesure ce candidat plus haut que la moyenne ; bleu : plus bas ; blanc : comme la moyenne. Ce n'est pas un jugement sur la qualité de l'institut. En gris : moins de ${RELIABLE_POLLS} sondages, écart peu fiable.`,
    chart,
    [
      header(["Institut", "Sondages", ...labels], [null, null, ...colors]),
      ...stats.map((s) => {
        const reliable = s.polls >= RELIABLE_POLLS;
        const style = reliable ? {} : { textColor: "#8A8F9C", fontStyle: "italic" as const };
        return [{ value: s.name, ...style }, { value: s.polls, ...style }, ...s.gaps.map((g) => gapCell(g, reliable))];
      }),
      [],
      [{ value: "Dernier score publié par chaque institut (%)", fontWeight: "bold", fontSize: 12 }],
      header(["Institut", "Fin du dernier terrain", ...labels], [null, null, ...colors]),
      ...stats.map((s) => [
        s.name,
        s.lastPoll === 0 ? null : date(new Date(s.lastPoll)),
        ...s.lasts.map((v, i) => shaded(v, colors[i], ranges[i].min, ranges[i].max)),
      ]),
    ],
  );
}
