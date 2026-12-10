// Fichiers officiels des élections (ministère de l'Intérieur, data.gouv.fr) : sources des nuances et lecture des fichiers,
// communs à scripts/import-nuances-parrainages-2022.ts et scripts/compute-mobilisation-parrainages-2022.ts.
import { readXlsxSheet } from "./xlsx";

export type Source = { url: string; publishedAt: Date; election: string };

// Ressources data.gouv.fr ; publishedAt = date de mise à jour de la ressource (API data.gouv.fr, last_modified, UTC).
export const NUANCE_SOURCES = {
  mun2020Lists1: {
    url: "https://static.data.gouv.fr/resources/elections-municipales-2020-candidatures-au-1er-tour/20200304-105123/livre-des-listes-et-candidats.txt",
    publishedAt: new Date("2020-03-04T10:51:28Z"),
    election: "municipales 2020",
  },
  mun2020Plurinominal1: {
    url: "https://static.data.gouv.fr/resources/elections-municipales-2020-candidatures-au-1er-tour/20200304-105140/livre-des-candidats-scrutin-plurinominal.txt",
    publishedAt: new Date("2020-03-04T10:51:42Z"),
    election: "municipales 2020",
  },
  mun2020Lists2: {
    url: "https://static.data.gouv.fr/resources/elections-municipales-2020-candidatures-au-second-tour/20200605-144701/livre-des-listes-et-candidats-subcom-t2-france-entiere.txt",
    publishedAt: new Date("2020-06-05T14:47:08Z"),
    election: "municipales 2020, 2nd tour",
  },
  leg2017: {
    url: "https://static.data.gouv.fr/resources/elections-legislatives-des-11-et-18-juin-2017-liste-des-candidats-du-1er-tour/20170602-104435/Leg_2017_candidatures_T1_c2.xlsx",
    publishedAt: new Date("2017-06-02T10:44:38Z"),
    election: "législatives 2017",
  },
  // Nuances des sénatoriales 2017 : fichier des résultats (le fichier des candidats ne publie pas de nuance).
  sen2017Results: {
    url: "https://static.data.gouv.fr/resources/elections-senatoriales-2017-resultats/20170925-092543/Senatoriales_2017_resultats.xlsx",
    publishedAt: new Date("2017-09-25T09:25:49Z"),
    election: "sénatoriales 2017",
  },
  sen2020: {
    url: "https://static.data.gouv.fr/resources/senatoriales-2020-candidatures-au-t1/20200918-184808/livre-des-listes-et-candidats-2020-t1-france-entiere-data.xlsx",
    publishedAt: new Date("2020-09-18T18:49:32Z"),
    election: "sénatoriales 2020",
  },
  dep2021: {
    url: "https://static.data.gouv.fr/resources/elections-departementales-2021-candidatures-au-1er-tour/20210511-152948/livre-des-candidats-et-suppleants-t1-fe-2021-05-11-clean.txt",
    publishedAt: new Date("2021-05-11T15:29:55Z"),
    election: "départementales 2021",
  },
  reg2021: {
    url: "https://static.data.gouv.fr/resources/elections-regionales-2021-candidatures-au-1er-tour/20210519-120334/livre-des-listes-et-candidats-reg-t1-france-entiere-2021-05-18-clean.txt",
    publishedAt: new Date("2021-05-19T12:03:50Z"),
    election: "régionales 2021",
  },
} as const satisfies Record<string, Source>;

/** Codes du ministère pour l'outre-mer (fichiers électoraux) → code INSEE du département ou de la collectivité. */
export const OVERSEAS_CODES: Readonly<Record<string, string>> = {
  ZA: "971",
  ZB: "972",
  ZC: "973",
  ZD: "974",
  ZM: "976",
  ZN: "988",
  ZP: "987",
  ZS: "975",
  ZW: "986",
  ZX: "977",
};

/** Département des fichiers électoraux ; « ZZ » = Français établis hors de France. */
export function department(code: string): string {
  const c = code.trim();
  if (c in OVERSEAS_CODES) return OVERSEAS_CODES[c];
  return /^\d+$/.test(c) ? c.padStart(2, "0") : c;
}

/** Code INSEE d'une commune des municipales 2020 (5 caractères ; Paris, Lyon, Marseille : secteurs « 056SR01 » → 75056). */
export function municipalityCode(departmentCode: string, communeCode: string): string {
  const d = departmentCode.trim();
  const c = communeCode.trim().padStart(3, "0").slice(0, 3);
  if (d.startsWith("Z")) return (d === "ZN" || d === "ZP" ? "98" : "97") + c;
  return d.padStart(2, "0") + c;
}

export function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\((de|d|du|des|le|la)'?\)/g, "")
    .replace(/[^a-z]+/g, " ")
    .trim();
}

export async function download(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Téléchargement impossible (${response.status}) : ${url}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

/** Fichier texte du ministère (tabulations, ISO-8859-1) : lignes à partir de l'en-tête, objets par nom de colonne. */
export function readTsv(buffer: Buffer, firstHeaderCell: string, required: readonly string[]): Record<string, string>[] {
  const lines = new TextDecoder("latin1").decode(buffer).split(/\r?\n/);
  const start = lines.findIndex((line) => line.split("\t")[0] === firstHeaderCell);
  if (start < 0) throw new Error(`En-tête « ${firstHeaderCell} » introuvable.`);
  const header = lines[start].split("\t");
  return table(header, lines.slice(start + 1).filter((l) => l.trim() !== "").map((l) => l.split("\t")), required);
}

export function table(header: string[], rows: string[][], required: readonly string[]): Record<string, string>[] {
  const missing = required.filter((name) => !header.includes(name));
  if (missing.length > 0) throw new Error(`Colonnes absentes : ${missing.join(", ")} (en-tête : ${header.join(" | ")}).`);
  return rows.map((cells) => Object.fromEntries(header.map((name, i) => [name, (cells[i] ?? "").trim()])));
}

/** Feuille XLSX dont la ligne d'en-tête est headerRow (0 = première ligne). */
export function readSheet(buffer: Buffer, sheet: number, headerRow: number, required: readonly string[]) {
  const rows = readXlsxSheet(buffer, sheet);
  return table(rows[headerRow], rows.slice(headerRow + 1), required);
}

/** Groupes répétés d'une ligne de résultats (une colonne par candidat ou par liste), à partir de la colonne start. */
export function repeatedGroups(row: string[], start: number, width: number): string[][] {
  const groups: string[][] = [];
  for (let i = start; i < row.length; i += width) {
    const group = row.slice(i, i + width);
    if ((group[0] ?? "") !== "") groups.push(group);
  }
  return groups;
}
