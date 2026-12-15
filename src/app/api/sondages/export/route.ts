// Export Excel des sondages d'un tour : classeur « prêt à analyser » (décisions de Pablo du 15/12/2026 : contenu A,
// classeur construit A, puis graphiques + onglet Instituts A). Onglets : Synthèse (avec graphiques d'évolution et de
// classement en image), Évolution (prête à grapher), Sondages (un par ligne, filtres), Instituts (écart de chaque
// institut à la moyenne), Détail (une ligne par score) et Méthode.
// /api/sondages/export?election=presidentielle-2022&tour=1&institut=Ifop&candidat=c:…   (1er tour)
// /api/sondages/export?election=presidentielle-2022&tour=2&duel=c:…|c:…                  (2nd tour)
// Mêmes filtres que la page (instituts, candidats sélectionnés ou duel choisi), validés ici contre les données ; même
// réserve électorale que la page. Fichier généré côté serveur avec write-excel-file, comme l'export des parrainages.
// Ouvert à tous tant que l'authentification n'existe pas ; à rebrancher sur le Pass Pro (SUIVI.md §4, CLAUDE.md §3).
import type { NextRequest } from "next/server";
import writeExcelFile, { type Cell, type Row } from "write-excel-file/node";
import { PollRound } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import { activeReserve } from "@/lib/electoral-reserve";
import { AVERAGE_WINDOW_DAYS } from "@/lib/poll-average";
import {
  barChartImage,
  chartFrom,
  coverImage,
  CHART_PERIOD_DAYS,
  type ChartImage,
  duelChartImage,
  imageColor,
  type ImageLine,
  lineChartImage,
} from "@/lib/poll-chart-image";
import { FAMILY_STYLES, POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";
import {
  type DuelSeries,
  getFirstRoundView,
  getPollExportRows,
  getSecondRoundView,
  POLL_METHOD_RULE,
  type PollExportRow,
  type PollSubject,
  type SubjectSeries,
  summaryOf,
} from "@/lib/polls";

const NOT_GIVEN = "Non communiqué";
/** Mention des familles en milieu de phrase (« classement indicatif de l'Observatoire »). */
const FAMILY_NOTICE_IN_SENTENCE = POLITICAL_FAMILY_NOTICE.charAt(0).toLowerCase() + POLITICAL_FAMILY_NOTICE.slice(1);
const DATE_FORMAT = "dd/mm/yyyy";
const PERCENT_FORMAT = "0.0";
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const POSITIVE = "#1A7A3C";
const NEGATIVE = "#D0202F";

const header = (labels: string[]): Row =>
  labels.map((value) => ({
    value,
    fontWeight: "bold",
    textColor: "#FFFFFF",
    backgroundColor: "#1F2430",
    wrap: true,
    alignVertical: "center",
  }));
const date = (value: Date): Cell => ({ value, format: DATE_FORMAT });
const percent = (value: number | null): Cell =>
  value === null ? null : { value: Math.round(value * 10) / 10, format: PERCENT_FORMAT };
const lastName = (subject: PollSubject) =>
  subject.kind === "candidate" ? subject.name.split(" ").slice(1).join(" ") || subject.name : subject.name;
const widths = (list: number[]) => list.map((width) => ({ width }));

function statusOf(subject: PollSubject): string {
  return subject.kind === "candidate" ? "Candidat" : "Personnalité non candidate";
}

function familyOf(subject: PollSubject): string {
  return subject.kind === "candidate" && subject.family ? FAMILY_STYLES[subject.family].label : "—";
}

const SYNTHESIS_HEADERS = [
  "Candidat ou personnalité",
  "Statut",
  "Famille politique (indicatif)",
  "Moyenne sur 30 jours (%)",
  "Variation sur 30 jours (points)",
  "Plus bas des sondages sur 30 jours (%)",
  "Plus haut des sondages sur 30 jours (%)",
  "Sondages sur 30 jours",
  "Instituts dans la moyenne",
];

/** Une ligne de synthèse : chiffres clés d'un sujet au jour `lastTime` (mêmes calculs que les cartes de la page). */
function synthesisCells(series: SubjectSeries, lastTime: number): Row {
  const summary = summaryOf(series, lastTime);
  const from = lastTime - AVERAGE_WINDOW_DAYS * MS_PER_DAY;
  const polls = series.points.filter((p) => p.fieldworkEnd.getTime() > from && p.values.has(series.subject.key)).length;
  return [
    series.subject.name,
    statusOf(series.subject),
    familyOf(series.subject),
    percent(summary.average?.value ?? null),
    summary.change30 === null
      ? null
      : {
          value: Math.round(summary.change30 * 10) / 10,
          format: "+0.0;-0.0;0.0",
        },
    percent(summary.recentRange?.min ?? null),
    percent(summary.recentRange?.max ?? null),
    polls,
    summary.average?.institutes ?? null,
  ];
}

/** Moyennes jour par jour : une ligne par date (de la plus récente à la plus ancienne), une colonne par série. */
function evolutionRows(columns: { label: string; series: SubjectSeries }[]): Row[] {
  const byDay = columns.map((c) => new Map(c.series.average.map((a) => [a.date.getTime(), a.value])));
  const days = [...new Set(columns.flatMap((c) => c.series.average.map((a) => a.date.getTime())))].sort(
    (a, b) => b - a,
  );
  return [
    header(["Date", ...columns.map((c) => c.label)]),
    ...days.map((day) => [date(new Date(day)), ...byDay.map((m) => percent(m.get(day) ?? null))]),
  ];
}

type Column = { label: string; series: SubjectSeries };

const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
const signed = (value: number): Cell => ({
  value: Math.round(value * 10) / 10,
  format: "+0.0;-0.0;0.0",
});

/**
 * Onglet Instituts : pour chaque institut, écart moyen (en points) entre ses scores et la moyenne de l'Observatoire le
 * jour de la fin de son terrain (sondages où la moyenne existe ce jour-là), puis son dernier score publié.
 * `keep` : instituts retenus par le filtre de la page (null = tous). Renvoie les lignes et les plages des écarts.
 */
function instituteSheet(columns: Column[], keep: string[] | null): { rows: Row[]; gapRange: [number, number] } {
  const averages = columns.map((c) => new Map(c.series.average.map((a) => [utcDay(a.date), a.value])));
  const names = [...new Set(columns.flatMap((c) => c.series.points.map((p) => p.institute)))]
    .filter((name) => keep === null || keep.includes(name))
    .sort((a, b) => a.localeCompare(b, "fr"));
  const labels = columns.map((c) => c.label);
  const gapRows: Row[] = [];
  const lastRows: Row[] = [];
  for (const name of names) {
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
      return list.length === 0 ? null : signed(list.reduce((a, b) => a + b, 0) / list.length);
    });
    const lasts = columns.map((c) => {
      const latest = c.series.points
        .filter((p) => p.institute === name && p.values.has(c.series.subject.key))
        .reduce<
          (typeof c.series.points)[number] | null
        >((best, p) => (best === null || p.fieldworkEnd > best.fieldworkEnd ? p : best), null);
      return latest === null ? null : percent(latest.values.get(c.series.subject.key) ?? null);
    });
    gapRows.push([name, polls.size, ...gaps]);
    lastRows.push([name, lastPoll === 0 ? null : date(new Date(lastPoll)), ...lasts]);
  }
  const bold = (value: string): Cell => ({
    value,
    fontWeight: "bold",
    fontSize: 12,
  });
  const rows: Row[] = [
    [bold("Écart moyen de chaque institut à la moyenne de l'Observatoire (en points)")],
    [
      "Score de l'institut moins la moyenne de l'Observatoire le jour de la fin de son terrain, en moyenne sur tous ses sondages du tour. Positif : l'institut mesure ce candidat plus haut que la moyenne ; négatif : plus bas. Ce n'est pas un jugement sur la qualité de l'institut.",
    ],
    [],
    header(["Institut", "Sondages", ...labels]),
    ...gapRows,
    [],
    [bold("Dernier score publié par chaque institut (%)")],
    header(["Institut", "Fin du dernier terrain", ...labels]),
    ...lastRows,
  ];
  return { rows, gapRange: [5, 4 + gapRows.length] };
}

/** Sommaire des onglets : page de garde (nom + phrase courte) et onglet Méthode (nom + explication). */
const SHEET_GUIDE = [
  {
    name: "Synthèse",
    short: "Chiffres clés par candidat, graphiques d'évolution et de classement",
    long: "chiffres clés par candidat (mêmes calculs que la page Sondages), puis graphiques d'évolution et de classement.",
  },
  {
    name: "Évolution",
    short: "Moyenne jour par jour, un candidat par colonne",
    long: "moyenne jour par jour, une colonne par candidat ; sélectionner le tableau puis Insertion > Graphique en courbes.",
  },
  {
    name: "Sondages",
    short: "Un sondage par ligne, avec filtres",
    long: "un sondage par ligne (2nd tour : un duel par ligne), avec filtres ; scores en %, moyenne des hypothèses quand il y en a plusieurs.",
  },
  {
    name: "Instituts",
    short: "Écart de chaque institut à la moyenne, dernier score publié",
    long: "écart moyen de chaque institut à la moyenne de l'Observatoire le jour de la fin de son terrain, et son dernier score publié.",
  },
  {
    name: "Détail",
    short: "Une ligne par score, toutes les mentions (tableaux croisés dynamiques)",
    long: "une ligne par score de chaque hypothèse, avec toutes les mentions publiées (format adapté aux tableaux croisés dynamiques).",
  },
  {
    name: "Méthode",
    short: "Calcul de la moyenne, définitions et limites",
    long: "ce que contient chaque onglet et la méthode.",
  },
] as const;

const DETAIL_HEADERS = [
  "Institut",
  "Commanditaire",
  "Début du terrain",
  "Fin du terrain",
  "Échantillon",
  "Population de l'échantillon",
  "Base des intentions de vote",
  "Hypothèse",
  "Candidat ou personnalité",
  "Statut",
  "Famille politique (indicatif)",
  "Score (%)",
  "Marge d'erreur à 95 % (± points)",
  "Notice de la Commission des sondages",
  "Source des données",
  "Identifiant du sondage",
];

function detailCells(r: PollExportRow): Row {
  return [
    r.institute,
    r.sponsor ?? NOT_GIVEN,
    date(r.fieldworkStart),
    date(r.fieldworkEnd),
    r.sampleSize,
    r.samplePopulation ?? NOT_GIVEN,
    r.intentionSampleSize ?? NOT_GIVEN,
    r.hypothesis || "Hypothèse unique",
    r.subject.name,
    statusOf(r.subject),
    familyOf(r.subject),
    r.value,
    r.margin === null ? NOT_GIVEN : Math.round(r.margin * 10) / 10,
    r.noticeUrl,
    r.sourceUrl,
    r.pollGroup,
  ];
}

const POLL_INFO_HEADERS = [
  "Institut",
  "Commanditaire",
  "Début du terrain",
  "Fin du terrain",
  "Échantillon",
  "Population de l'échantillon",
];

function pollInfoCells(r: PollExportRow): Row {
  return [
    r.institute,
    r.sponsor ?? NOT_GIVEN,
    date(r.fieldworkStart),
    date(r.fieldworkEnd),
    r.sampleSize,
    r.samplePopulation ?? NOT_GIVEN,
  ];
}

/** 1er tour : un sondage par ligne, un sujet par colonne (moyenne de ses hypothèses, décision 4A). */
function firstRoundPollRows(rows: PollExportRow[], subjects: PollSubject[]): Row[] {
  const known = new Set(subjects.map((s) => s.key));
  const extra = [
    ...new Map(rows.filter((r) => !known.has(r.subject.key)).map((r) => [r.subject.key, r.subject])).values(),
  ];
  const columns = [...subjects, ...extra];
  const polls = new Map<
    string,
    {
      info: PollExportRow;
      hypotheses: Set<string>;
      values: Map<string, number[]>;
    }
  >();
  for (const r of rows) {
    const poll = polls.get(r.pollGroup) ?? {
      info: r,
      hypotheses: new Set<string>(),
      values: new Map<string, number[]>(),
    };
    poll.hypotheses.add(r.hypothesis);
    poll.values.set(r.subject.key, [...(poll.values.get(r.subject.key) ?? []), r.value]);
    polls.set(r.pollGroup, poll);
  }
  return [
    header([...POLL_INFO_HEADERS, ...columns.map((s) => s.name), "Hypothèses", "Notice de la Commission des sondages"]),
    ...[...polls.values()].map(({ info, hypotheses, values }) => [
      ...pollInfoCells(info),
      ...columns.map((s) => {
        const list = values.get(s.key);
        return list ? percent(list.reduce((a, b) => a + b, 0) / list.length) : null;
      }),
      hypotheses.size,
      info.noticeUrl,
    ]),
  ];
}

/** 2nd tour : une ligne par duel testé dans un sondage, les candidats dans l'ordre de la page. */
function secondRoundPollRows(rows: PollExportRow[], duels: readonly DuelSeries[]): Row[] {
  const rank = new Map(duels.flatMap((d) => d.subjects.map((s, i) => [`${d.key}#${s.subject.key}`, i] as const)));
  const byHypothesis = new Map<string, PollExportRow[]>();
  for (const r of rows) {
    const key = `${r.pollGroup}#${r.hypothesis}`;
    byHypothesis.set(key, [...(byHypothesis.get(key) ?? []), r]);
  }
  return [
    header([
      ...POLL_INFO_HEADERS,
      "Duel",
      "Candidat 1",
      "Score 1 (%)",
      "Candidat 2",
      "Score 2 (%)",
      "Notice de la Commission des sondages",
    ]),
    ...[...byHypothesis.values()].map((pair) => {
      const duelKey = pair
        .map((r) => r.subject.key)
        .sort()
        .join("|");
      const rankOf = (r: PollExportRow) => rank.get(`${duelKey}#${r.subject.key}`);
      const [a, b] = [...pair].sort((x, y) => (rankOf(x) ?? 0) - (rankOf(y) ?? 0));
      return [
        ...pollInfoCells(a),
        `${a.subject.name} – ${b.subject.name}`,
        a.subject.name,
        a.value,
        b.subject.name,
        b.value,
        a.noticeUrl,
      ];
    }),
  ];
}

const averageLine = (series: SubjectSeries, name: string): ImageLine => ({
  name,
  color: imageColor(series.subject),
  dashed: series.subject.kind === "person",
  points: series.average.map((a) => ({
    time: a.date.getTime(),
    value: a.value,
  })),
});

export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const electionSlug = params.get("election");
  const tour = params.get("tour");
  if (!electionSlug || (tour !== "1" && tour !== "2")) {
    return Response.json({ error: "Paramètres election et tour (1 ou 2) obligatoires." }, { status: 400 });
  }
  const election = await getElectionBySlug(electionSlug);
  if (!election) return Response.json({ error: "Élection inconnue." }, { status: 404 });

  const reserve = activeReserve(election, new Date());
  const publishedBefore = reserve?.start ?? null;
  const askedInstitutes = new Set(params.getAll("institut"));
  const keepInstitutes = (all: string[]) => {
    const kept = all.filter((name) => askedInstitutes.has(name));
    return kept.length === 0 || kept.length === all.length ? null : kept;
  };
  const dayLabel = (time: number) => new Date(time).toLocaleDateString("fr-FR", { timeZone: "UTC" });

  let institutes: string[] | null;
  let perimeter: string;
  let situation: string;
  let synthesis: Row[];
  let evolution: Row[];
  let polls: Row[];
  let detail: PollExportRow[];
  let columns: Column[];
  let charts: ChartImage[];
  if (tour === "1") {
    const view = await getFirstRoundView(election.id, publishedBefore);
    institutes = keepInstitutes(view.institutes);
    const asked = new Set(params.getAll("candidat"));
    const chosen = view.all.filter((s) => asked.has(s.subject.key));
    const shown = chosen.length === 0 ? view.current : chosen;
    const lastTime = view.lastPoll?.getTime() ?? null;
    detail = await getPollExportRows(
      election.id,
      PollRound.TOUR_1,
      institutes,
      publishedBefore,
      chosen.length === 0 ? null : chosen.map((s) => s.subject.key),
      "any",
    );
    perimeter =
      chosen.length === 0 ? "tous les candidats et personnalités testés" : chosen.map((s) => s.subject.name).join(", ");
    situation =
      lastTime === null
        ? "Aucun sondage publié"
        : `Situation au ${dayLabel(lastTime)} (dernier terrain terminé) ; sujets testés dans les 30 derniers jours`;
    synthesis = [
      header(SYNTHESIS_HEADERS),
      ...(lastTime === null ? [] : shown.map((s) => synthesisCells(s, lastTime))),
    ];
    columns = shown.map((s) => ({ label: s.subject.name, series: s }));
    evolution = evolutionRows(columns);
    const ranked = shown.flatMap((s) => {
      const average = lastTime === null ? null : summaryOf(s, lastTime).average;
      return average === null
        ? []
        : [
            {
              name: s.subject.name,
              color: imageColor(s.subject),
              value: average.value,
            },
          ];
    });
    charts =
      lastTime === null
        ? []
        : [
            lineChartImage(
              "Évolution de la moyenne sur 30 jours",
              `${CHART_PERIOD_DAYS} derniers jours jusqu'au ${dayLabel(lastTime)} · tous instituts · personnalités non candidates en pointillés gris`,
              shown.map((s) => averageLine(s, s.subject.name)),
              chartFrom(lastTime),
              lastTime,
            ),
            ...(ranked.length === 0
              ? []
              : [
                  barChartImage(
                    `Moyenne au ${dayLabel(lastTime)}`,
                    "Moyenne sur 30 jours, un institut = une voix · sujets sans moyenne (moins de 3 instituts) non représentés",
                    ranked,
                  ),
                ]),
          ];
    polls = firstRoundPollRows(
      detail,
      shown.map((s) => s.subject),
    );
  } else {
    const view = await getSecondRoundView(election.id, publishedBefore);
    institutes = keepInstitutes(view.institutes);
    const duel = view.duels.find((d) => d.key === params.get("duel")) ?? null;
    const duels = duel === null ? view.duels : [duel];
    detail = await getPollExportRows(
      election.id,
      PollRound.TOUR_2,
      institutes,
      publishedBefore,
      duel === null ? null : duel.subjects.map((s) => s.subject.key),
      "all",
    );
    const duelName = (d: DuelSeries) => `${d.subjects[0].subject.name} – ${d.subjects[1].subject.name}`;
    const lastOf = (d: DuelSeries) =>
      Math.max(...d.subjects.flatMap((s) => s.points.map((p) => p.fieldworkEnd.getTime())));
    perimeter = duel === null ? "tous les duels testés" : `duel ${duelName(duel)}`;
    situation = "Dernière moyenne de chaque duel, au dernier terrain terminé de ce duel";
    synthesis = [
      header(["Duel", "Au", ...SYNTHESIS_HEADERS]),
      ...duels.flatMap((d) =>
        d.subjects.map((s) => [duelName(d), date(new Date(lastOf(d))), ...synthesisCells(s, lastOf(d))]),
      ),
    ];
    columns = duels.flatMap((d) =>
      d.subjects.map((s, i) => ({
        label:
          duel === null ? `${lastName(s.subject)} (face à ${lastName(d.subjects[1 - i].subject)})` : s.subject.name,
        series: s,
      })),
    );
    evolution = evolutionRows(columns);
    const featured = duel ?? view.duels[0] ?? null;
    const duelBars = duels.flatMap((d) => {
      const [a, b] = d.subjects.map((s) => ({
        s,
        average: summaryOf(s, lastOf(d)).average,
      }));
      return a.average === null || b.average === null
        ? []
        : [
            {
              a: {
                name: a.s.subject.name,
                color: imageColor(a.s.subject),
                value: a.average.value,
              },
              b: {
                name: b.s.subject.name,
                color: imageColor(b.s.subject),
                value: b.average.value,
              },
            },
          ];
    });
    charts = [
      ...(featured === null
        ? []
        : [
            lineChartImage(
              `Évolution de la moyenne · ${duelName(featured)}`,
              `${CHART_PERIOD_DAYS} derniers jours jusqu'au ${dayLabel(lastOf(featured))} · moyenne sur 30 jours, tous instituts`,
              featured.subjects.map((s) => averageLine(s, s.subject.name)),
              chartFrom(lastOf(featured)),
              lastOf(featured),
            ),
          ]),
      ...(duelBars.length === 0
        ? []
        : [
            duelChartImage(
              duelBars.length === 1 ? "Dernière moyenne du duel" : "Dernière moyenne de chaque duel",
              duelBars.length === 1
                ? "Au dernier terrain terminé du duel · moyenne sur 30 jours, tous instituts"
                : "Au dernier terrain terminé de chaque duel · duels sans moyenne (moins de 3 instituts) non représentés",
              duelBars,
            ),
          ]),
    ];
    polls = secondRoundPollRows(detail, duels);
  }

  const generatedAt = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());
  const title = `Sondages du ${tour === "1" ? "1er" : "2nd"} tour · ${electionName(election)} · Observatoire Électoral`;
  const scope = `Périmètre : ${perimeter} ; instituts : ${institutes === null ? "tous" : institutes.join(", ")}.`;
  const synthesisSheet: Row[] = [
    [{ value: title, fontWeight: "bold", fontSize: 14 }],
    [`${situation} · moyenne sur 30 jours, tous instituts · familles politiques : ${FAMILY_NOTICE_IN_SENTENCE}.`],
    [scope],
    [],
    ...synthesis,
  ];
  // Colonnes « Moyenne » et « Variation » de la synthèse (2nd tour : décalées par « Duel » et « Au »)
  const shift = tour === "1" ? 0 : 2;
  const firstDataRow = 6;
  const lastDataRow = synthesisSheet.length;
  const instituteData = instituteSheet(columns, institutes);
  // Trois lignes de marge : la hauteur automatique de l'en-tête (texte sur deux lignes) décale la table dans certains tableurs
  const chartRow = lastDataRow + 4;
  const images = charts.map((chart, i) => ({
    content: chart.content,
    contentType: "image/png",
    width: chart.width,
    height: chart.height,
    dpi: 96,
    anchor: { row: chartRow, column: 1 },
    offsetY: charts.slice(0, i).reduce((sum, c) => sum + c.height + 24, 0),
    title: i === 0 ? "Graphique d'évolution" : "Graphique de classement",
  }));
  const range = (column: number) => ({
    from: { row: firstDataRow, column: shift + column },
    to: { row: lastDataRow, column: shift + column },
  });
  const method: Row[] = [
    [{ value: title, fontWeight: "bold", fontSize: 14 }],
    [`Fichier généré le ${generatedAt} (heure de Paris).`],
    [scope],
    [],
    [{ value: "Onglets", fontWeight: "bold" }],
    ...SHEET_GUIDE.map((sheet): Row => [`${sheet.name} : ${sheet.long}`]),
    [],
    [{ value: "Méthode", fontWeight: "bold" }],
    [POLL_METHOD_RULE.sentence],
    [
      "Le filtre d'instituts s'applique aux onglets Sondages, Instituts et Détail ; la moyenne utilise toujours tous les instituts.",
    ],
    [`Familles politiques : ${FAMILY_NOTICE_IN_SENTENCE}.`],
    [
      "« Non communiqué » : donnée absente de la source. Case vide : pas de moyenne ce jour-là (moins de 3 instituts) ou sujet non testé.",
    ],
    ...(reserve
      ? [
          [
            "Réserve électorale en cours (loi n° 77-808, art. 11) : seuls les sondages publiés avant son début figurent dans ce fichier.",
          ],
        ]
      : []),
  ];

  // Page de garde (demande de Pablo du 15/12/2026) : en-tête du site et date d'export, en image ; les mêmes informations
  // en texte sous l'image, pour la recherche et la copie.
  const cover = coverImage({
    election: electionName(election),
    title: `Sondages du ${tour === "1" ? "1er" : "2nd"} tour`,
    exportedAt: `${generatedAt} (heure de Paris)`,
    facts: [
      { label: "Situation", value: situation },
      { label: "Périmètre", value: perimeter },
      { label: "Instituts", value: institutes === null ? "tous" : institutes.join(", ") },
      ...(reserve
        ? [
            {
              label: "Réserve électorale en cours (loi n° 77-808, art. 11)",
              value: "seuls les sondages publiés avant son début figurent dans ce fichier",
            },
          ]
        : []),
    ],
    sheets: SHEET_GUIDE.map((sheet) => ({ name: sheet.name, description: sheet.short })),
    footer: [
      POLL_METHOD_RULE.sentence,
      `Familles politiques : ${FAMILY_NOTICE_IN_SENTENCE}. Sources : onglet Détail (notices de la Commission des sondages).`,
    ],
  });
  const coverRows = Math.ceil(cover.height / 20) + 2;
  const coverSheet: Row[] = [
    ...Array.from({ length: coverRows }, (): Row => []),
    [title],
    [`Exporté le ${generatedAt} (heure de Paris).`],
    [scope],
  ];

  const buffer = await writeExcelFile([
    {
      sheet: "Page de garde",
      data: coverSheet,
      columns: widths([140]),
      showGridLines: false,
      images: [
        {
          content: cover.content,
          contentType: "image/png",
          width: cover.width,
          height: cover.height,
          dpi: 96,
          anchor: { row: 1, column: 1 },
          title: "Page de garde",
          description: `${title}. Exporté le ${generatedAt} (heure de Paris).`,
        },
      ],
    },
    {
      sheet: "Synthèse",
      data: synthesisSheet,
      columns: widths([...(tour === "1" ? [] : [40, 12]), 28, 24, 20, 14, 14, 14, 14, 12, 12]),
      conditionalFormatting:
        lastDataRow >= firstDataRow
          ? [
              { cellRange: range(4), dataBar: { color: "#B45309" } },
              {
                cellRange: range(5),
                condition: { operator: ">", value: 0 },
                style: { textColor: POSITIVE },
              },
              {
                cellRange: range(5),
                condition: { operator: "<", value: 0 },
                style: { textColor: NEGATIVE },
              },
            ]
          : [],
      images,
    },
    {
      sheet: "Évolution",
      data: evolution,
      columns: widths([12, ...Array.from({ length: evolution[0].length - 1 }, () => 16)]),
      stickyRowsCount: 1,
      stickyColumnsCount: 1,
    },
    {
      sheet: "Sondages",
      data: polls,
      columns: widths([20, 32, 12, 12, 11, 30, ...Array.from({ length: polls[0].length - 6 }, () => 14)]),
      stickyRowsCount: 1,
      autoFilter: true,
    },
    {
      sheet: "Instituts",
      data: instituteData.rows,
      columns: widths([24, 12, ...Array.from({ length: columns.length }, () => 16)]),
      conditionalFormatting:
        instituteData.gapRange[1] >= instituteData.gapRange[0]
          ? [
              { operator: ">" as const, color: POSITIVE },
              { operator: "<" as const, color: NEGATIVE },
            ].map(({ operator, color }) => ({
              cellRange: {
                from: { row: instituteData.gapRange[0], column: 3 },
                to: {
                  row: instituteData.gapRange[1],
                  column: 2 + columns.length,
                },
              },
              condition: { operator, value: 0 },
              style: { textColor: color },
            }))
          : [],
    },
    {
      sheet: "Détail",
      data: [header(DETAIL_HEADERS), ...detail.map(detailCells)],
      columns: widths([20, 32, 12, 12, 11, 30, 12, 36, 26, 22, 18, 10, 12, 50, 50, 22]),
      stickyRowsCount: 1,
      autoFilter: true,
    },
    { sheet: "Méthode", data: method, columns: widths([140]) },
  ]).toBuffer();
  const fileName = `sondages-${election.year}-tour-${tour}.xlsx`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
