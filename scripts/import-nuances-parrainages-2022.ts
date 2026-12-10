// Nuance politique des élus parrainants de la présidentielle 2022 (Endorsement.nuance, nuanceElection, nuanceSourceUrl,
// nuancePublishedAt), tirée des candidatures officielles 2017-2021 du ministère de l'Intérieur (data.gouv.fr).
// Décisions de Pablo du 10/12/2026 : cahier-des-charges/etude-parrainages.md §6 décisions 12 à 14, §9 et §10.
// - Rattachement par nom + prénom (accents, casse et particules entre parenthèses ignorés) + commune (maires, maires
//   délégués : code INSEE) ou département (autres mandats).
// - Municipales 2020 : nuance du 2nd tour quand elle diffère de celle du 1er tour (« municipales 2020, 2nd tour »).
// - Homonyme ambigu (plusieurs nuances possibles) : arrêt sans rien écrire, sauf entrée de AMBIGUITY_EXCEPTIONS.
// - Maire sans nuance d'une commune présente dans les candidatures 2020 sans aucune liste nuancée : nuance vide, source
//   renseignée (commune de moins de 3 500 hab., règle du ministère) ; non trouvé ou mandat sans source : tout vide.
// - Fichiers sans licence explicite réutilisés sous le régime du CRPA : données non modifiées, source et date citées.
// Relançable : les quatre colonnes sont réécrites à chaque passage, aucune ligne créée.
// Usage : npx tsx scripts/import-nuances-parrainages-2022.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { roleGroup } from "../src/lib/endorsement-roles";
import { nuanceParty } from "../src/lib/endorser-nuances";
import { readXlsxSheet } from "./lib/xlsx";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2022";
const BATCH_SIZE = 1000;

type Source = { url: string; publishedAt: Date; election: string };

// Ressources data.gouv.fr ; publishedAt = date de mise à jour de la ressource (API data.gouv.fr, last_modified, UTC).
const SOURCES = {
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

// Noms des candidats des sénatoriales 2017 (sans nuance), rattachés aux nuances du fichier des résultats par n° de dépôt.
const SEN2017_CANDIDATES_URL =
  "https://static.data.gouv.fr/resources/elections-senatoriales-du-24-septembre-2017-liste-des-candidats/20170918-115341/Senatoriales_2017_candidatures_18_09_2017.xlsx";

/**
 * Ambiguïtés tranchées une par une (décision 5A du 10/12/2026) ; clé « département|Nom|Prénom » de la source des
 * parrainages. commune : seule commune retenue parmi les listes ; sourceUrl : seul fichier retenu ; null : sans nuance.
 */
type AmbiguityException = { commune: string } | { sourceUrl: string } | null;
const AMBIGUITY_EXCEPTIONS: Readonly<Record<string, AmbiguityException>> = {
  // Président de « CC Sarrebourg Moselle Sud » (circonscription publiée) : listes de Saint-Avold (57606, LDVC) et de
  // Sarrebourg (57630, LDVD) ; Sarrebourg appartient à cet EPCI, Saint-Avold à « CA Saint-Avold Synergie »
  // (API Géo, geo.api.gouv.fr/communes/57630 et /57606, champ epci).
  "57|KLEIN|Roland": { commune: "57630" },
  // Savoie : mêmes personnes candidates aux sénatoriales 2017 et à celles de 2020 (Savoie présente dans le fichier 2020) ;
  // le mandat en cours en 2022 vient du scrutin de 2020, nuance de 2020 retenue.
  "73|VIAL|Cédric": { sourceUrl: SOURCES.sen2020.url },
  "73|BERTHET|Martine": { sourceUrl: SOURCES.sen2020.url },
};

/**
 * Listes illisibles du fichier du 1er tour des municipales 2020 (clé « département|commune|n° de panneau » du fichier) :
 * le libellé abrégé contient une tabulation, les colonnes sont décalées et le prénom des candidats manque. Ignorées :
 * leurs candidats restent « non trouvés ». Toute autre valeur de nuance hors format arrête l'import.
 */
const UNREADABLE_LISTS_ROUND1 = new Set([
  // Le Lardin-Saint-Lazare (24229) : « LE LARDIN ST LAZARE <tab> UN »
  "24|229|1",
  // Bas-en-Basset (43020) : « B <tab> V B D »
  "43|20|2",
]);

/** Codes du ministère pour l'outre-mer (fichiers électoraux) → code INSEE du département ou de la collectivité. */
const OVERSEAS_CODES: Readonly<Record<string, string>> = {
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

/** Régionales 2021 : régions d'outre-mer (code de région) → département ; Corse (94) : section 2A / 2B, sinon CORSE. */
const OVERSEAS_REGIONS: Readonly<Record<string, string>> = { "01": "971", "02": "972", "03": "973", "04": "974" };
const CORSICA_REGION = "94";
const CORSICA = "CORSE";

/** Département des fichiers électoraux ; « ZZ » = Français établis hors de France. */
function department(code: string): string {
  const c = code.trim();
  if (c in OVERSEAS_CODES) return OVERSEAS_CODES[c];
  return /^\d+$/.test(c) ? c.padStart(2, "0") : c;
}

/** Code INSEE d'une commune des municipales 2020 (5 caractères ; Paris, Lyon, Marseille : secteurs « 056SR01 » → 75056). */
function municipalityCode(departmentCode: string, communeCode: string): string {
  const d = departmentCode.trim();
  const c = communeCode.trim().padStart(3, "0").slice(0, 3);
  if (d.startsWith("Z")) return (d === "ZN" || d === "ZP" ? "98" : "97") + c;
  return d.padStart(2, "0") + c;
}

function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\((de|d|du|des|le|la)'?\)/g, "")
    .replace(/[^a-z]+/g, " ")
    .trim();
}

function personKey(departmentCode: string, lastName: string, firstName: string): string {
  return `${departmentCode}|${normalizeName(lastName)}|${normalizeName(firstName)}`;
}

async function download(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Téléchargement impossible (${response.status}) : ${url}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

/** Fichier texte du ministère (tabulations, ISO-8859-1) : lignes à partir de l'en-tête, objets par nom de colonne. */
function readTsv(buffer: Buffer, firstHeaderCell: string, required: readonly string[]): Record<string, string>[] {
  const lines = new TextDecoder("latin1").decode(buffer).split(/\r?\n/);
  const start = lines.findIndex((line) => line.split("\t")[0] === firstHeaderCell);
  if (start < 0) throw new Error(`En-tête « ${firstHeaderCell} » introuvable.`);
  const header = lines[start].split("\t");
  return table(header, lines.slice(start + 1).filter((l) => l.trim() !== "").map((l) => l.split("\t")), required);
}

function table(header: string[], rows: string[][], required: readonly string[]): Record<string, string>[] {
  const missing = required.filter((name) => !header.includes(name));
  if (missing.length > 0) throw new Error(`Colonnes absentes : ${missing.join(", ")} (en-tête : ${header.join(" | ")}).`);
  return rows.map((cells) => Object.fromEntries(header.map((name, i) => [name, (cells[i] ?? "").trim()])));
}

/** Feuille XLSX dont la ligne d'en-tête est headerRow (0 = première ligne). */
function readSheet(buffer: Buffer, sheet: number, headerRow: number, required: readonly string[]) {
  const rows = readXlsxSheet(buffer, sheet);
  return table(rows[headerRow], rows.slice(headerRow + 1), required);
}

/** Groupes répétés d'une ligne de résultats (une colonne par candidat ou par liste), à partir de la colonne start. */
function repeatedGroups(row: string[], start: number, width: number): string[][] {
  const groups: string[][] = [];
  for (let i = start; i < row.length; i += width) {
    const group = row.slice(i, i + width);
    if ((group[0] ?? "") !== "") groups.push(group);
  }
  return groups;
}

type Match = { nuance: string; source: Source };
type MunicipalMatch = Match & { commune: string; round: 1 | 2 };

/** Index personne → nuances trouvées, par source. */
class PersonIndex<T extends Match> {
  private readonly map = new Map<string, T[]>();

  add(departmentCode: string, lastName: string, firstName: string, entry: T) {
    if (entry.nuance === "" || lastName === "") return;
    nuanceParty(entry.nuance);
    const key = personKey(departmentCode, lastName, firstName);
    const list = this.map.get(key) ?? [];
    list.push(entry);
    this.map.set(key, list);
  }

  get(key: string): T[] {
    return this.map.get(key) ?? [];
  }
}

/** Municipales 2020, même commune : nuance du 2nd tour si elle diffère de celle du 1er tour ; plusieurs nuances au même tour : ambigu. */
function resolveRounds(matches: MunicipalMatch[]): Match | "ambiguous" {
  const round1 = new Set(matches.filter((m) => m.round === 1).map((m) => m.nuance));
  const round2 = new Set(matches.filter((m) => m.round === 2).map((m) => m.nuance));
  if (round1.size > 1 || round2.size > 1) return "ambiguous";
  const [n1] = round1;
  const [n2] = round2;
  if (n2 !== undefined && n2 !== n1) return { nuance: n2, source: SOURCES.mun2020Lists2 };
  return { nuance: n1, source: SOURCES.mun2020Lists1 };
}

/** Une seule nuance (même code et même source) ; sinon ambigu. */
function single(matches: Match[]): Match | "ambiguous" | null {
  const distinct = new Map(matches.map((m) => [`${m.nuance}|${m.source.url}`, m]));
  if (distinct.size === 0) return null;
  return distinct.size === 1 ? [...distinct.values()][0] : "ambiguous";
}

/** Plusieurs communes : une résolution par commune, puis une seule nuance. */
function resolveCommunes(matches: MunicipalMatch[], onlyCommune: string | null): Match | "ambiguous" | null {
  const byCommune = new Map<string, MunicipalMatch[]>();
  for (const m of matches) {
    if (onlyCommune !== null && m.commune !== onlyCommune) continue;
    byCommune.set(m.commune, [...(byCommune.get(m.commune) ?? []), m]);
  }
  const resolved: Match[] = [];
  for (const list of byCommune.values()) {
    const r = resolveRounds(list);
    if (r === "ambiguous") return "ambiguous";
    resolved.push(r);
  }
  return single(resolved);
}

const MAYOR_GROUPS = new Set(["Maire", "Maire délégué d'une commune associée ou d'une commune déléguée"]);
const MUNICIPAL_DEPARTMENT_GROUPS = new Set([
  "Conseiller de Paris",
  "Maire d'arrondissement",
  "Président d'un EPCI à fiscalité propre",
]);
const REGIONAL_GROUPS = new Set([
  "Conseiller régional",
  "Membre de l'Assemblée de Corse",
  "Membre d'une assemblée d'une collectivité territoriale d'outre-mer à statut particulier",
]);

async function main() {
  const election = await prisma.election.findUnique({ where: { slug: ELECTION_SLUG } });
  if (!election) throw new Error(`Élection ${ELECTION_SLUG} absente : lancer d'abord le seed.`);

  const [lists1, plurinominal1, lists2, leg2017, sen2017Results, sen2017Candidates, sen2020, dep2021, reg2021] =
    await Promise.all([
      download(SOURCES.mun2020Lists1.url),
      download(SOURCES.mun2020Plurinominal1.url),
      download(SOURCES.mun2020Lists2.url),
      download(SOURCES.leg2017.url),
      download(SOURCES.sen2017Results.url),
      download(SEN2017_CANDIDATES_URL),
      download(SOURCES.sen2020.url),
      download(SOURCES.dep2021.url),
      download(SOURCES.reg2021.url),
    ]);

  // Municipales 2020 : listes (1er et 2nd tours), communes présentes, communes ayant au moins une liste nuancée.
  const municipalByCommune = new Map<string, PersonIndex<MunicipalMatch>>();
  const municipalByDepartment = new PersonIndex<MunicipalMatch>();
  const nuancedCommunes = new Set<string>();
  const listCommunes = new Set<string>();
  const plurinominalCommunes = new Set<string>();
  const listColumns = [
    "Code du département",
    "Code commune",
    "N° Panneau Liste",
    "Nuance Liste",
    "Nom candidat",
    "Prénom candidat",
  ] as const;
  for (const [buffer, round] of [
    [lists1, 1],
    [lists2, 2],
  ] as const) {
    const unreadable = new Set<string>();
    for (const r of readTsv(buffer, "Code du département", listColumns)) {
      const listKey = `${r["Code du département"]}|${r["Code commune"]}|${r["N° Panneau Liste"]}`;
      if (round === 1 && UNREADABLE_LISTS_ROUND1.has(listKey)) {
        unreadable.add(listKey);
        continue;
      }
      const commune = municipalityCode(r["Code du département"], r["Code commune"]);
      listCommunes.add(commune);
      const nuance = r["Nuance Liste"];
      if (nuance === "") continue;
      if (!/^L[A-Z]{2,4}$/.test(nuance)) throw new Error(`Nuance de liste inattendue (municipales 2020) : ${nuance}`);
      nuancedCommunes.add(commune);
      const source = round === 1 ? SOURCES.mun2020Lists1 : SOURCES.mun2020Lists2;
      const entry: MunicipalMatch = { nuance, source, commune, round };
      const index = municipalByCommune.get(commune) ?? new PersonIndex<MunicipalMatch>();
      index.add(commune, r["Nom candidat"], r["Prénom candidat"], entry);
      municipalByCommune.set(commune, index);
      municipalByDepartment.add(department(r["Code du département"]), r["Nom candidat"], r["Prénom candidat"], entry);
    }
    if (round === 1 && unreadable.size !== UNREADABLE_LISTS_ROUND1.size) {
      throw new Error("Listes illisibles attendues absentes du fichier du 1er tour : format à revérifier.");
    }
  }
  for (const r of readTsv(plurinominal1, "Code du département", ["Code du département", "Code commune"])) {
    plurinominalCommunes.add(municipalityCode(r["Code du département"], r["Code commune"]));
  }

  // Législatives 2017 : candidats et suppléants.
  const legislative = new PersonIndex<Match>();
  for (const r of readSheet(leg2017, 1, 0, [
    "Code du département",
    "Nom candidat",
    "Prénom candidat",
    "Nuance candidat",
    "Nom Supp.",
    "Prénom Supp",
    "Nuance Supp.",
  ])) {
    const d = department(r["Code du département"]);
    legislative.add(d, r["Nom candidat"], r["Prénom candidat"], { nuance: r["Nuance candidat"], source: SOURCES.leg2017 });
    legislative.add(d, r["Nom Supp."], r["Prénom Supp"], { nuance: r["Nuance Supp."], source: SOURCES.leg2017 });
  }

  // Sénatoriales 2017 : nuances des résultats (majoritaire tours 1 et 2 : par candidat ; proportionnel : par liste),
  // rattachées aux candidats et suppléants par n° de dépôt.
  const senate = new PersonIndex<Match>();
  const sen2017Deposits = new Map<string, string>();
  const addDeposit = (key: string, nuance: string) => {
    const known = sen2017Deposits.get(key);
    if (known !== undefined && known !== nuance) throw new Error(`Sénatoriales 2017 : nuances différentes pour le dépôt ${key}.`);
    sen2017Deposits.set(key, nuance);
  };
  for (const sheet of [1, 2]) {
    const rows = readXlsxSheet(sen2017Results, sheet);
    const header = rows[1];
    const start = header.indexOf("N°Dépôt");
    if (start < 0 || header.slice(start, start + 5).join("|") !== "N°Dépôt|Sexe|Nom|Prénom|Nuance") {
      throw new Error(`Sénatoriales 2017, résultats feuille ${sheet} : en-tête inattendu.`);
    }
    for (const row of rows.slice(2)) {
      const d = department(row[header.indexOf("Code du département")]);
      for (const [deposit, , lastName, firstName, nuance] of repeatedGroups(row, start, 9)) {
        addDeposit(`M|${d}|${deposit}`, nuance);
        senate.add(d, lastName, firstName, { nuance, source: SOURCES.sen2017Results });
      }
    }
  }
  {
    const rows = readXlsxSheet(sen2017Results, 3);
    const header = rows[1];
    const start = header.indexOf("Code Dépôt");
    if (start < 0 || header[start + 1] !== "Nuance Liste") throw new Error("Sénatoriales 2017, résultats feuille 3 : en-tête inattendu.");
    for (const row of rows.slice(2)) {
      const d = department(row[header.indexOf("Code du département")]);
      for (const [deposit, nuance] of repeatedGroups(row, start, 8)) addDeposit(`P|${d}|${deposit}`, nuance);
    }
  }
  for (const r of readSheet(sen2017Candidates, 1, 0, ["Code du département", "Code Dépôt Liste", "Nom candidat", "Prénom candidat"])) {
    if (r["Code du département"] === "Code du département") continue;
    const d = department(r["Code du département"]);
    const nuance = sen2017Deposits.get(`P|${d}|${r["Code Dépôt Liste"]}`) ?? "";
    senate.add(d, r["Nom candidat"], r["Prénom candidat"], { nuance, source: SOURCES.sen2017Results });
  }
  for (const r of readSheet(sen2017Candidates, 2, 0, [
    "Code du département",
    "N° de dépôt du candidat",
    "Nom candidat",
    "Prénom candidat",
    "Nom Supp.",
    "Prénom Supp.",
  ])) {
    const d = department(r["Code du département"]);
    const nuance = sen2017Deposits.get(`M|${d}|${r["N° de dépôt du candidat"]}`) ?? "";
    senate.add(d, r["Nom candidat"], r["Prénom candidat"], { nuance, source: SOURCES.sen2017Results });
    senate.add(d, r["Nom Supp."], r["Prénom Supp."], { nuance, source: SOURCES.sen2017Results });
  }

  // Sénatoriales 2020 : proportionnel (nuance de liste) et majoritaire (candidat et suppléant).
  for (const r of readSheet(sen2020, 1, 1, ["Code du département", "Nuance de liste", "Nom candidat", "Prénom candidat"])) {
    senate.add(department(r["Code du département"]), r["Nom candidat"], r["Prénom candidat"], {
      nuance: r["Nuance de liste"],
      source: SOURCES.sen2020,
    });
  }
  for (const r of readSheet(sen2020, 2, 1, [
    "Code du département",
    "Nuance candidat",
    "Nom candidat",
    "Prénom candidat",
    "Nom Supp.",
    "Prénom Supp.",
  ])) {
    const d = department(r["Code du département"]);
    senate.add(d, r["Nom candidat"], r["Prénom candidat"], { nuance: r["Nuance candidat"], source: SOURCES.sen2020 });
    senate.add(d, r["Nom Supp."], r["Prénom Supp."], { nuance: r["Nuance candidat"], source: SOURCES.sen2020 });
  }

  // Départementales 2021 : binôme (candidat et suppléant).
  const departmental = new PersonIndex<Match>();
  for (const r of readTsv(dep2021, "Code du département", [
    "Code du département",
    "Nuance Binôme",
    "Nom candidat",
    "Prénom candidat",
    "Nom Supp.",
    "Prénom Supp",
  ])) {
    const d = department(r["Code du département"]);
    departmental.add(d, r["Nom candidat"], r["Prénom candidat"], { nuance: r["Nuance Binôme"], source: SOURCES.dep2021 });
    departmental.add(d, r["Nom Supp."], r["Prénom Supp"], { nuance: r["Nuance Binôme"], source: SOURCES.dep2021 });
  }

  // Régionales 2021 : listes par section départementale (outre-mer par région, Corse 2A / 2B ou CORSE).
  const regional = new PersonIndex<Match>();
  for (const r of readTsv(reg2021, "Code de la région", [
    "Code de la région",
    "Code section électorale",
    "Nuance Liste",
    "Nom candidat",
    "Prénom candidat",
  ])) {
    const region = r["Code de la région"];
    const section = r["Code section électorale"];
    let d: string;
    if (region in OVERSEAS_REGIONS) d = OVERSEAS_REGIONS[region];
    else if (region === CORSICA_REGION) d = section === "2A" || section === "2B" ? section : CORSICA;
    else d = department(section);
    regional.add(d, r["Nom candidat"], r["Prénom candidat"], { nuance: r["Nuance Liste"], source: SOURCES.reg2021 });
  }

  // Rattachement de chaque parrainage.
  const endorsements = await prisma.endorsement.findMany({
    where: { electionId: election.id },
    select: { id: true, role: true, lastName: true, firstName: true, inseeCode: true, departmentCode: true, quotaGroup: true },
  });

  type Result = { id: string; nuance: string | null; election: string | null; url: string | null; publishedAt: Date | null };
  const results: Result[] = [];
  const ambiguous: string[] = [];
  const usedExceptions = new Set<string>();
  const counts = new Map<string, number>();
  const count = (label: string) => counts.set(label, (counts.get(label) ?? 0) + 1);

  for (const e of endorsements) {
    const group = roleGroup(e.role);
    const lastName = e.lastName ?? "";
    const firstName = e.firstName ?? "";
    const d = e.departmentCode ?? (e.quotaGroup === "FRANCAIS_ETRANGER" ? "ZZ" : null);
    const exceptionKey = `${e.departmentCode ?? ""}|${lastName}|${firstName}`;
    const exception = exceptionKey in AMBIGUITY_EXCEPTIONS ? AMBIGUITY_EXCEPTIONS[exceptionKey] : undefined;
    let match: Match | "ambiguous" | null = null;
    let smallCommune: Source | null = null;

    if (MAYOR_GROUPS.has(group)) {
      const commune = e.inseeCode;
      if (commune !== null && nuancedCommunes.has(commune)) {
        match = resolveCommunes(municipalByCommune.get(commune)?.get(personKey(commune, lastName, firstName)) ?? [], null);
      } else if (commune !== null && plurinominalCommunes.has(commune)) {
        smallCommune = SOURCES.mun2020Plurinominal1;
      } else if (commune !== null && listCommunes.has(commune)) {
        smallCommune = SOURCES.mun2020Lists1;
      }
    } else if (d !== null && MUNICIPAL_DEPARTMENT_GROUPS.has(group)) {
      const onlyCommune = exception !== undefined && exception !== null && "commune" in exception ? exception.commune : null;
      match = resolveCommunes(municipalByDepartment.get(personKey(d, lastName, firstName)), onlyCommune);
    } else if (d !== null && group === "Député") {
      match = single(legislative.get(personKey(d, lastName, firstName)));
    } else if (d !== null && group === "Sénateur") {
      const onlySource = exception !== undefined && exception !== null && "sourceUrl" in exception ? exception.sourceUrl : null;
      match = single(senate.get(personKey(d, lastName, firstName)).filter((m) => onlySource === null || m.source.url === onlySource));
    } else if (d !== null && group === "Conseiller départemental") {
      match = single(departmental.get(personKey(d, lastName, firstName)));
    } else if (d !== null && REGIONAL_GROUPS.has(group)) {
      const keys = [personKey(d, lastName, firstName)];
      if (group === "Membre de l'Assemblée de Corse") keys.push(personKey(CORSICA, lastName, firstName));
      match = single(keys.flatMap((k) => regional.get(k)));
    }

    if (exception !== undefined) usedExceptions.add(exceptionKey);
    if (exception === null) match = null;
    if (match === "ambiguous") {
      ambiguous.push(`${exceptionKey} (${e.role})`);
      continue;
    }
    if (match !== null) {
      count(match.source.election);
      results.push({ id: e.id, nuance: match.nuance, election: match.source.election, url: match.source.url, publishedAt: match.source.publishedAt });
    } else if (smallCommune !== null) {
      count("commune sans liste nuancée");
      results.push({ id: e.id, nuance: null, election: smallCommune.election, url: smallCommune.url, publishedAt: smallCommune.publishedAt });
    } else {
      count("non trouvé ou sans source");
      results.push({ id: e.id, nuance: null, election: null, url: null, publishedAt: null });
    }
  }

  if (ambiguous.length > 0) {
    throw new Error(
      `Homonymes ambigus (plusieurs nuances possibles), à trancher dans AMBIGUITY_EXCEPTIONS ; rien n'a été écrit :\n${ambiguous.join("\n")}`,
    );
  }
  const unused = Object.keys(AMBIGUITY_EXCEPTIONS).filter((k) => !usedExceptions.has(k));
  if (unused.length > 0) throw new Error(`Exceptions sans parrainage correspondant : ${unused.join(", ")}`);

  let updated = 0;
  for (let i = 0; i < results.length; i += BATCH_SIZE) {
    const batch = results.slice(i, i + BATCH_SIZE);
    updated += await prisma.$executeRaw`
      UPDATE "Endorsement" AS e SET
        "nuance" = t.nuance,
        "nuanceElection" = t.election,
        "nuanceSourceUrl" = t.url,
        "nuancePublishedAt" = t.pub
      FROM unnest(
        ${batch.map((b) => b.id)}::text[],
        ${batch.map((b) => b.nuance)}::text[],
        ${batch.map((b) => b.election)}::text[],
        ${batch.map((b) => b.url)}::text[],
        ${batch.map((b) => b.publishedAt)}::timestamp(3)[]
      ) AS t(id, nuance, election, url, pub)
      WHERE e."id" = t.id`;
  }

  const withNuance = results.filter((r) => r.nuance !== null).length;
  console.log(`Parrainages : ${endorsements.length} ; mis à jour : ${updated}`);
  console.log(
    `Avec nuance : ${withNuance} (${((withNuance / endorsements.length) * 100).toFixed(1)} %)`,
  );
  for (const [label, n] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`  ${label} : ${n}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    await prisma.$disconnect();
    throw error;
  });
