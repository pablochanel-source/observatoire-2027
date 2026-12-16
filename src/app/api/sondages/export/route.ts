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
import writeExcelFile, { type Row } from "write-excel-file/node";
import { PollRound } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import { activeReserve } from "@/lib/electoral-reserve";
import { averageWindowOf } from "@/lib/poll-average";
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
  clipSeries,
  dateRangeOf,
  summaryOf,
} from "@/lib/polls";
import {
  type Column,
  date,
  evolutionSheet,
  firstRoundPollsSheet,
  header,
  instituteSheet,
  BELOW_ONE_TEXT,
  NOT_GIVEN,
  percent,
  type ReadableSheet,
  secondRoundPollsSheet,
} from "@/lib/poll-export-sheets";

/** Mention des familles en milieu de phrase (« classement indicatif de l'Observatoire »). */
const FAMILY_NOTICE_IN_SENTENCE = POLITICAL_FAMILY_NOTICE.charAt(0).toLowerCase() + POLITICAL_FAMILY_NOTICE.slice(1);
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const POSITIVE = "#1A7A3C";
const NEGATIVE = "#D0202F";

const lastName = (subject: PollSubject) =>
  subject.kind === "candidate" ? subject.name.split(" ").slice(1).join(" ") || subject.name : subject.name;
const widths = (list: number[]) => list.map((width) => ({ width }));

function statusOf(subject: PollSubject): string {
  if (subject.kind === "person") return "Personnalité non candidate";
  return subject.declared ? "Candidat déclaré" : "Candidat";
}

function familyOf(subject: PollSubject): string {
  return subject.kind === "candidate" && subject.family ? FAMILY_STYLES[subject.family].label : "—";
}

const synthesisHeaders = (days: number) => [
  "Candidat ou personnalité",
  "Statut",
  "Famille politique (indicatif)",
  `Moyenne sur ${days} jours (%)`,
  `Variation sur ${days} jours (points)`,
  `Plus bas des sondages sur ${days} jours (%)`,
  `Plus haut des sondages sur ${days} jours (%)`,
  `Sondages sur ${days} jours`,
  "Instituts dans la moyenne",
];

/** Une ligne de synthèse : chiffres clés d'un sujet au jour `lastTime` (mêmes calculs que les cartes de la page). */
function synthesisCells(series: SubjectSeries, lastTime: number): Row {
  const summary = summaryOf(series, lastTime);
  const from = lastTime - series.windowDays * MS_PER_DAY;
  const polls = series.points.filter((p) => p.fieldworkEnd.getTime() > from && p.values.has(series.subject.key)).length;
  return [
    series.subject.name,
    statusOf(series.subject),
    familyOf(series.subject),
    percent(summary.average?.value ?? null),
    summary.change === null
      ? null
      : {
          value: Math.round(summary.change * 10) / 10,
          format: "+0.0;-0.0;0.0",
        },
    summary.recentRange?.minBelowOne ? BELOW_ONE_TEXT : percent(summary.recentRange?.min ?? null),
    percent(summary.recentRange?.max ?? null),
    polls,
    summary.average?.institutes ?? null,
  ];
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
    short: "Graphique de toute la période, moyenne semaine par semaine en couleurs",
    long: "graphique de la moyenne sur toute la période, puis la moyenne semaine par semaine (valeur du lundi), une colonne par candidat, case plus foncée quand le score est plus haut.",
  },
  {
    name: "Sondages",
    short: "Nuage des sondages, puis un sondage par ligne regroupé par mois",
    long: "graphique de tous les sondages avec la moyenne, puis un sondage par ligne (2nd tour : un duel par ligne), regroupés par mois ; scores en %, moyenne des hypothèses quand il y en a plusieurs.",
  },
  {
    name: "Instituts",
    short: "Écart de chaque institut à la moyenne (graphique et couleurs), dernier score",
    long: "graphique et tableau en couleurs de l'écart moyen de chaque institut à la moyenne de l'Observatoire le jour de la fin de son terrain, et son dernier score publié.",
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
    r.belowOne ? BELOW_ONE_TEXT : r.value,
    r.belowOne ? "—" : r.margin === null ? NOT_GIVEN : Math.round(r.margin * 10) / 10,
    r.noticeUrl,
    r.sourceUrl,
    r.pollGroup,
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
  // Fenêtre de la moyenne et dates libres de la page (choix de Pablo du 15/12/2026) : la synthèse est calculée au
  // dernier jour de la période ; les autres onglets et les graphiques ne gardent que la période.
  const windowDays = averageWindowOf(params.get("moyenne"));
  const range = dateRangeOf(params.get("du"), params.get("au"));
  const clip = (series: SubjectSeries) => (range === null ? series : clipSeries(series, range));
  const inRange = (r: PollExportRow) =>
    range === null || (r.fieldworkEnd.getTime() >= range.from && r.fieldworkEnd.getTime() <= range.to);
  const endOf = (time: number) => (range === null ? time : Math.min(time, range.to));
  const chartSpan = (end: number) =>
    range === null
      ? `${CHART_PERIOD_DAYS} derniers jours jusqu'au ${dayLabel(end)}`
      : `du ${dayLabel(range.from)} au ${dayLabel(end)}`;
  const periodText = range === null ? "toute la campagne" : `du ${dayLabel(range.from)} au ${dayLabel(range.to)}`;

  let institutes: string[] | null;
  let perimeter: string;
  let situation: string;
  let synthesis: Row[];
  let evolution: ReadableSheet;
  let polls: ReadableSheet;
  let detail: PollExportRow[];
  let columns: Column[];
  let charts: ChartImage[];
  if (tour === "1") {
    const view = await getFirstRoundView(election.id, publishedBefore, windowDays);
    institutes = keepInstitutes(view.institutes);
    const asked = new Set(params.getAll("candidat"));
    const chosen = view.all.filter((s) => asked.has(s.subject.key));
    const shown = chosen.length === 0 ? view.current : chosen;
    const lastTime = view.lastPoll === null ? null : endOf(view.lastPoll.getTime());
    detail = await getPollExportRows(
      election.id,
      PollRound.TOUR_1,
      institutes,
      publishedBefore,
      chosen.length === 0 ? null : chosen.map((s) => s.subject.key),
      "any",
    ).then((rows) => rows.filter(inRange));
    perimeter =
      chosen.length === 0 ? "tous les candidats et personnalités testés" : chosen.map((s) => s.subject.name).join(", ");
    situation =
      lastTime === null
        ? "Aucun sondage publié"
        : `Situation au ${dayLabel(lastTime)} (${range === null ? "dernier terrain terminé" : "fin de la période choisie"}) ; sujets testés dans les ${windowDays} derniers jours`;
    synthesis = [
      header(synthesisHeaders(windowDays)),
      ...(lastTime === null ? [] : shown.map((s) => synthesisCells(s, lastTime))),
    ];
    const clipped = shown.map(clip);
    columns = clipped.map((s) => ({ label: s.subject.name, series: s }));
    evolution = evolutionSheet(columns, clipped, `Évolution de la moyenne sur ${windowDays} jours`);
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
              `Évolution de la moyenne sur ${windowDays} jours`,
              `${chartSpan(lastTime)} · tous instituts · personnalités non candidates en pointillés gris`,
              shown.map((s) => averageLine(s, s.subject.name)),
              range === null ? chartFrom(lastTime) : range.from,
              lastTime,
            ),
            ...(ranked.length === 0
              ? []
              : [
                  barChartImage(
                    `Moyenne au ${dayLabel(lastTime)}`,
                    `Moyenne sur ${windowDays} jours, un institut = une voix · sujets sans moyenne (moins de 3 instituts) non représentés`,
                    ranked,
                  ),
                ]),
          ];
    polls = firstRoundPollsSheet(detail, clipped);
  } else {
    const view = await getSecondRoundView(election.id, publishedBefore, windowDays);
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
    ).then((rows) => rows.filter(inRange));
    const duelName = (d: DuelSeries) => `${d.subjects[0].subject.name} – ${d.subjects[1].subject.name}`;
    const lastOf = (d: DuelSeries) =>
      endOf(Math.max(...d.subjects.flatMap((s) => s.points.map((p) => p.fieldworkEnd.getTime()))));
    perimeter = duel === null ? "tous les duels testés" : `duel ${duelName(duel)}`;
    situation = "Dernière moyenne de chaque duel, au dernier terrain terminé de ce duel";
    synthesis = [
      header(["Duel", "Au", ...synthesisHeaders(windowDays)]),
      ...duels.flatMap((d) =>
        d.subjects.map((s) => [duelName(d), date(new Date(lastOf(d))), ...synthesisCells(s, lastOf(d))]),
      ),
    ];
    columns = duels.flatMap((d) =>
      d.subjects.map((s, i) => ({
        label:
          duel === null ? `${lastName(s.subject)} (face à ${lastName(d.subjects[1 - i].subject)})` : s.subject.name,
        series: clip(s),
      })),
    );
    const featured = duel ?? view.duels[0] ?? null;
    evolution = evolutionSheet(
      columns,
      (featured?.subjects ?? []).map(clip),
      featured === null ? "Évolution de la moyenne" : `Évolution de la moyenne · ${duelName(featured)}`,
    );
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
              `${chartSpan(lastOf(featured))} · moyenne sur ${windowDays} jours, tous instituts`,
              featured.subjects.map((s) => averageLine(s, s.subject.name)),
              range === null ? chartFrom(lastOf(featured)) : range.from,
              lastOf(featured),
            ),
          ]),
      ...(duelBars.length === 0
        ? []
        : [
            duelChartImage(
              duelBars.length === 1 ? "Dernière moyenne du duel" : "Dernière moyenne de chaque duel",
              duelBars.length === 1
                ? `Au dernier terrain terminé du duel · moyenne sur ${windowDays} jours, tous instituts`
                : "Au dernier terrain terminé de chaque duel · duels sans moyenne (moins de 3 instituts) non représentés",
              duelBars,
            ),
          ]),
    ];
    polls = secondRoundPollsSheet(
      detail,
      duels,
      featured === null ? null : { ...featured, subjects: [clip(featured.subjects[0]), clip(featured.subjects[1])] },
    );
  }

  const generatedAt = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());
  const title = `Sondages du ${tour === "1" ? "1er" : "2nd"} tour · ${electionName(election)} · Observatoire Électoral`;
  const scope = `Périmètre : ${perimeter} ; instituts : ${institutes === null ? "tous" : institutes.join(", ")} ; période : ${periodText} ; moyenne sur ${windowDays} jours.`;
  const synthesisSheet: Row[] = [
    [{ value: title, fontWeight: "bold", fontSize: 14 }],
    [
      `${situation} · moyenne sur ${windowDays} jours, tous instituts · familles politiques : ${FAMILY_NOTICE_IN_SENTENCE}.`,
    ],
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
  const columnRange = (column: number) => ({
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
      { label: "Période et moyenne", value: `${periodText} ; moyenne sur ${windowDays} jours` },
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

  // Graphique en tête d'onglet, sous le titre et l'explication (lignes 1 et 2)
  const chartOf = (sheet: ReadableSheet, title: string) =>
    sheet.image === null
      ? []
      : [
          {
            content: sheet.image.content,
            contentType: "image/png",
            width: sheet.image.width,
            height: sheet.image.height,
            dpi: 96,
            anchor: { row: 4, column: 1 },
            title,
          },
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
              { cellRange: columnRange(4), dataBar: { color: "#B45309" } },
              {
                cellRange: columnRange(5),
                condition: { operator: ">", value: 0 },
                style: { textColor: POSITIVE },
              },
              {
                cellRange: columnRange(5),
                condition: { operator: "<", value: 0 },
                style: { textColor: NEGATIVE },
              },
            ]
          : [],
      images,
    },
    {
      sheet: "Évolution",
      data: evolution.data,
      columns: widths([13, ...columns.map(() => 13)]),
      images: chartOf(evolution, "Graphique d'évolution"),
    },
    {
      sheet: "Sondages",
      data: polls.data,
      columns: widths(
        tour === "1" ? [24, 28, 12, 11, ...columns.map(() => 10), 50] : [24, 28, 12, 11, 24, 8, 24, 8, 50],
      ),
      images: chartOf(polls, "Graphique des sondages"),
    },
    {
      sheet: "Instituts",
      data: instituteData.data,
      columns: widths([26, 12, ...columns.map(() => 13)]),
      images: chartOf(instituteData, "Graphique des écarts des instituts"),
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
