// Export Excel des sondages d'un tour (décision de Pablo du 15/12/2026, option A : onglets « Sondages » et « Moyennes ») :
// /api/sondages/export?election=presidentielle-2022&tour=1&institut=Ifop&candidat=c:…   (1er tour)
// /api/sondages/export?election=presidentielle-2022&tour=2&duel=c:…|c:…                  (2nd tour)
// Mêmes filtres que la page (instituts, candidats sélectionnés ou duel choisi), validés ici contre les données ; même
// réserve électorale que la page. Fichier généré côté serveur avec write-excel-file, comme l'export des parrainages.
// Ouvert à tous tant que l'authentification n'existe pas ; à rebrancher sur le Pass Pro (SUIVI.md §4, CLAUDE.md §3).
import type { NextRequest } from "next/server";
import writeExcelFile, { mapObjectsToDataRows } from "write-excel-file/node";
import { PollRound } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import { activeReserve } from "@/lib/electoral-reserve";
import {
  FAMILY_STYLES,
  POLITICAL_FAMILY_NOTICE,
} from "@/lib/political-families";
import {
  getFirstRoundView,
  getPollExportRows,
  getSecondRoundView,
  POLL_METHOD_RULE,
  type PollExportRow,
  type PollSubject,
  type SubjectSeries,
} from "@/lib/polls";

const NOT_GIVEN = "Non communiqué";
const DATE_FORMAT = "dd/mm/yyyy";

type AverageRow = {
  duel: string | null;
  date: Date;
  subject: PollSubject;
  value: number;
  institutes: number;
};

function statusOf(subject: PollSubject): string {
  return subject.kind === "candidate"
    ? "Candidat"
    : "Personnalité non candidate";
}

function familyOf(subject: PollSubject): string {
  return subject.kind === "candidate" && subject.family
    ? FAMILY_STYLES[subject.family].label
    : "—";
}

const POLL_COLUMNS = [
  { header: "Institut", width: 20, cell: (r: PollExportRow) => r.institute },
  {
    header: "Commanditaire",
    width: 36,
    cell: (r: PollExportRow) => r.sponsor ?? NOT_GIVEN,
  },
  {
    header: "Début du terrain",
    width: 14,
    cell: (r: PollExportRow) => ({
      value: r.fieldworkStart,
      format: DATE_FORMAT,
    }),
  },
  {
    header: "Fin du terrain",
    width: 14,
    cell: (r: PollExportRow) => ({
      value: r.fieldworkEnd,
      format: DATE_FORMAT,
    }),
  },
  {
    header: "Échantillon",
    width: 12,
    cell: (r: PollExportRow) => r.sampleSize,
  },
  {
    header: "Population de l'échantillon",
    width: 34,
    cell: (r: PollExportRow) => r.samplePopulation ?? NOT_GIVEN,
  },
  {
    header: "Base des intentions de vote",
    width: 14,
    cell: (r: PollExportRow) => r.intentionSampleSize ?? NOT_GIVEN,
  },
  {
    header: "Hypothèse",
    width: 40,
    cell: (r: PollExportRow) => r.hypothesis || "Hypothèse unique",
  },
  {
    header: "Candidat ou personnalité",
    width: 28,
    cell: (r: PollExportRow) => r.subject.name,
  },
  {
    header: "Statut",
    width: 24,
    cell: (r: PollExportRow) => statusOf(r.subject),
  },
  {
    header: "Famille politique (classement indicatif)",
    width: 20,
    cell: (r: PollExportRow) => familyOf(r.subject),
  },
  { header: "Score (%)", width: 10, cell: (r: PollExportRow) => r.value },
  {
    header: "Marge d'erreur à 95 % (± points)",
    width: 14,
    cell: (r: PollExportRow) =>
      r.margin === null ? NOT_GIVEN : Math.round(r.margin * 10) / 10,
  },
  {
    header: "Notice de la Commission des sondages",
    width: 50,
    cell: (r: PollExportRow) => r.noticeUrl,
  },
  {
    header: "Source des données",
    width: 50,
    cell: (r: PollExportRow) => r.sourceUrl,
  },
  {
    header: "Identifiant du sondage",
    width: 24,
    cell: (r: PollExportRow) => r.pollGroup,
  },
];

function averageColumns(withDuel: boolean) {
  return [
    ...(withDuel
      ? [{ header: "Duel", width: 40, cell: (r: AverageRow) => r.duel ?? "" }]
      : []),
    {
      header: "Date",
      width: 14,
      cell: (r: AverageRow) => ({ value: r.date, format: DATE_FORMAT }),
    },
    {
      header: "Candidat ou personnalité",
      width: 28,
      cell: (r: AverageRow) => r.subject.name,
    },
    {
      header: "Statut",
      width: 24,
      cell: (r: AverageRow) => statusOf(r.subject),
    },
    {
      header: "Moyenne sur 30 jours (%)",
      width: 14,
      cell: (r: AverageRow) => Math.round(r.value * 10) / 10,
    },
    {
      header: "Instituts pris en compte",
      width: 14,
      cell: (r: AverageRow) => r.institutes,
    },
  ];
}

function averageRows(
  series: readonly SubjectSeries[],
  duel: string | null,
): AverageRow[] {
  return series.flatMap((s) =>
    s.average.map((a) => ({
      duel,
      date: a.date,
      subject: s.subject,
      value: a.value,
      institutes: a.institutes,
    })),
  );
}

export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const electionSlug = params.get("election");
  const tour = params.get("tour");
  if (!electionSlug || (tour !== "1" && tour !== "2")) {
    return Response.json(
      { error: "Paramètres election et tour (1 ou 2) obligatoires." },
      { status: 400 },
    );
  }
  const election = await getElectionBySlug(electionSlug);
  if (!election)
    return Response.json({ error: "Élection inconnue." }, { status: 404 });

  const reserve = activeReserve(election, new Date());
  const publishedBefore = reserve?.start ?? null;
  const round = tour === "1" ? PollRound.TOUR_1 : PollRound.TOUR_2;

  let allInstitutes: string[];
  let subjectKeys: string[] | null;
  let subjectMatch: "any" | "all";
  let averages: AverageRow[];
  let perimeter: string;
  if (round === PollRound.TOUR_1) {
    const view = await getFirstRoundView(election.id, publishedBefore);
    allInstitutes = view.institutes;
    const asked = new Set(params.getAll("candidat"));
    const chosen = view.all.filter((s) => asked.has(s.subject.key));
    subjectKeys = chosen.length === 0 ? null : chosen.map((s) => s.subject.key);
    subjectMatch = "any";
    averages = averageRows(chosen.length === 0 ? view.all : chosen, null);
    perimeter =
      chosen.length === 0
        ? "tous les candidats et personnalités testés"
        : chosen.map((s) => s.subject.name).join(", ");
  } else {
    const view = await getSecondRoundView(election.id, publishedBefore);
    allInstitutes = view.institutes;
    const duel = view.duels.find((d) => d.key === params.get("duel")) ?? null;
    const duels = duel === null ? view.duels : [duel];
    subjectKeys =
      duel === null ? null : duel.subjects.map((s) => s.subject.key);
    subjectMatch = "all";
    averages = duels.flatMap((d) =>
      averageRows(
        d.subjects,
        `${d.subjects[0].subject.name} – ${d.subjects[1].subject.name}`,
      ),
    );
    perimeter =
      duel === null
        ? "tous les duels testés"
        : `duel ${duel.subjects[0].subject.name} – ${duel.subjects[1].subject.name}`;
  }
  const askedInstitutes = new Set(params.getAll("institut"));
  const keptInstitutes = allInstitutes.filter((name) =>
    askedInstitutes.has(name),
  );
  const institutes =
    keptInstitutes.length === 0 ||
    keptInstitutes.length === allInstitutes.length
      ? null
      : keptInstitutes;

  const rows = await getPollExportRows(
    election.id,
    round,
    institutes,
    publishedBefore,
    subjectKeys,
    subjectMatch,
  );
  averages.sort(
    (a, b) => b.date.getTime() - a.date.getTime() || b.value - a.value,
  );

  const generatedAt = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());
  const readMe = [
    [
      `Sondages du ${tour === "1" ? "1er" : "2nd"} tour · ${electionName(election)} · Observatoire Électoral`,
    ],
    [`Fichier généré le ${generatedAt} (heure de Paris).`],
    [
      `Périmètre : ${perimeter} ; instituts : ${institutes === null ? "tous" : institutes.join(", ")}.`,
    ],
    [
      "Onglet Sondages : une ligne par score (candidat ou personnalité) de chaque hypothèse de chaque sondage, avec les mentions publiées et le lien vers la notice de la Commission des sondages.",
    ],
    [
      `Onglet Moyennes : moyenne de l'Observatoire, tous instituts (le filtre d'instituts ne s'applique qu'à l'onglet Sondages). ${POLL_METHOD_RULE.sentence}`,
    ],
    [`Familles politiques : ${POLITICAL_FAMILY_NOTICE.toLowerCase()}.`],
    [
      reserve
        ? "Réserve électorale en cours (loi n° 77-808, art. 11) : seuls les sondages publiés avant son début figurent dans ce fichier."
        : "« Non communiqué » : donnée absente de la source.",
    ],
  ];

  // Plusieurs onglets : write-excel-file 4.1 exige `data` pour chaque onglet ; les objets sont donc convertis en lignes
  // avec mapObjectsToDataRows (fonction documentée de la bibliothèque), les colonnes servant aussi aux largeurs.
  const pollColumns = POLL_COLUMNS.map(({ header, width, cell }) => ({
    header: { value: header, fontWeight: "bold" as const },
    width,
    cell,
  }));
  const averageCols = averageColumns(round === PollRound.TOUR_2).map(
    ({ header, width, cell }) => ({
      header: { value: header, fontWeight: "bold" as const },
      width,
      cell,
    }),
  );
  const buffer = await writeExcelFile([
    { sheet: "À lire", data: readMe, columns: [{ width: 140 }] },
    {
      sheet: "Sondages",
      data: mapObjectsToDataRows(rows, pollColumns),
      columns: pollColumns,
      stickyRowsCount: 1,
    },
    {
      sheet: "Moyennes",
      data: mapObjectsToDataRows(averages, averageCols),
      columns: averageCols,
      stickyRowsCount: 1,
    },
  ]).toBuffer();
  const fileName = `sondages-${election.year}-tour-${tour}.xlsx`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
