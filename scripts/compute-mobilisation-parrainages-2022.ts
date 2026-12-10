// Mobilisation des élus habilités à parrainer, par parti affiché, pour la présidentielle 2022 (table EndorserMobilisation).
// Décisions de Pablo du 10/12/2026 (1A, 2A, option D) : cahier-des-charges/etude-parrainages.md §12.
// - Élus habilités (gagnants, mandats de la loi n° 62-1292, art. 3) tirés des fichiers officiels du ministère de
//   l'Intérieur (data.gouv.fr) : législatives 2017, sénatoriales 2017 et 2020, départementales 2021, municipales 2020 ;
//   conseillers régionaux et membres des assemblées de Corse, Guyane et Martinique : Répertoire national des élus (RNE,
//   Licence ouverte 2.0), mandat commencé au plus tard à la date limite des parrainages, nuance de leur liste du 1er tour
//   des régionales 2021 (même nuance que celle des parrains, scripts/import-nuances-parrainages-2022.ts) ; élu introuvable
//   ou ambigu dans les candidatures : compté à part (party vide), jamais deviné.
// - Personnes, pas mandats : mandats d'un même élu regroupés par département + nom + premier prénom ; l'élu compte une
//   fois, dans le mandat nuancé de l'élection la plus récente.
// - Parrains : rattachés à l'élu (commune pour les maires, département + nom + premier prénom sinon ; conseillers de Paris
//   et maires d'arrondissement, sans nom dans les résultats : nuance de l'import) ; non rattachés ou ambigus : non comptés.
// - Aucun parti ne peut avoir plus de parrains que d'élus habilités : sinon arrêt sans rien écrire.
// Relançable : les lignes de l'élection sont remplacées à chaque passage.
// Usage : npx tsx scripts/compute-mobilisation-parrainages-2022.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { roleGroup } from "../src/lib/endorsement-roles";
import { MOBILISATION_CATEGORIES, type MobilisationCategory } from "../src/lib/endorser-mobilisation";
import { nuanceParty } from "../src/lib/endorser-nuances";
import {
  NUANCE_SOURCES,
  department,
  download,
  municipalityCode,
  normalizeName,
  readSheet,
  readTsv,
  repeatedGroups,
} from "./lib/official-files";
import { readXlsxSheet } from "./lib/xlsx";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2022";

type FileSource = { url: string; publishedAt: Date };

// Ressources data.gouv.fr ; publishedAt = date de mise à jour de la ressource (API data.gouv.fr, last_modified, UTC).
const FILES = {
  leg2017Elected: {
    url: "https://static.data.gouv.fr/resources/elections-legislatives-des-11-et-18-juin-2017-resultats-du-2nd-tour/20170620-101625/Leg_2017_Resultats_T2_c.xlsx",
    publishedAt: new Date("2017-06-20T10:16:28Z"),
  },
  sen2017Results: { url: NUANCE_SOURCES.sen2017Results.url, publishedAt: NUANCE_SOURCES.sen2017Results.publishedAt },
  sen2020Results: {
    url: "https://static.data.gouv.fr/resources/senatoriales-2020-resultats/20200929-104851/2020-09-28-resultats-avec-elus.xlsx",
    publishedAt: new Date("2020-09-29T10:49:24Z"),
  },
  // Taille des listes (sièges = candidats − 2, code électoral, art. L. 300) et ordre des candidats de la proportionnelle.
  sen2020Candidates: { url: NUANCE_SOURCES.sen2020.url, publishedAt: NUANCE_SOURCES.sen2020.publishedAt },
  dep2021Round1: {
    url: "https://static.data.gouv.fr/resources/elections-departementales-2021-resultats-du-1er-tour/20210622-165856/resultats-par-niveau-can-t1-france-entiere.txt",
    publishedAt: new Date("2021-06-22T16:58:58Z"),
  },
  dep2021Round2: {
    url: "https://static.data.gouv.fr/resources/elections-departementales-2021-resultats-du-2eme-tour/20210713-101022/dep-resultats-par-niveau-can-t2-france-entiere-2021-07-12-10h16.txt",
    publishedAt: new Date("2021-07-13T10:10:32Z"),
  },
  mun2020Round1: {
    url: "https://static.data.gouv.fr/resources/elections-municipales-2020-resultats/20200525-133704/2020-05-18-resultats-communes-de-1000-et-plus.txt",
    publishedAt: new Date("2020-05-25T13:37:12Z"),
  },
  mun2020Round2: {
    url: "https://static.data.gouv.fr/resources/municipales-2020-resultats-2nd-tour/20200629-192435/2020-06-29-resultats-t2-communes-de-1000-hab-et-plus.txt",
    publishedAt: new Date("2020-06-29T19:24:35Z"),
  },
  // Conseillers municipaux élus aux deux tours : communes de moins de 1 000 hab. (aucune nuance attribuée).
  mun2020Elected: {
    url: "https://static.data.gouv.fr/resources/municipales-2020-resultats-2nd-tour/20200630-191733/mn20-elus-t1t2-vf.txt",
    publishedAt: new Date("2020-06-30T19:17:56Z"),
  },
  reg2021Candidates: { url: NUANCE_SOURCES.reg2021.url, publishedAt: NUANCE_SOURCES.reg2021.publishedAt },
  rneRegional: {
    url: "https://static.data.gouv.fr/resources/repertoire-national-des-elus-1/20261120-104618/elus-conseiller-regional-cr.csv",
    publishedAt: new Date("2026-11-20T10:46:19Z"),
  },
  rneAssemblies: {
    url: "https://static.data.gouv.fr/resources/repertoire-national-des-elus-1/20261120-104635/elus-membre-dune-assemblee-ma.csv",
    publishedAt: new Date("2026-11-20T10:46:36Z"),
  },
} as const satisfies Record<string, FileSource>;

/** Sièges renouvelés aux sénatoriales du 27 septembre 2020 (Français de l'étranger reportés à 2021) : contrôle du calcul. */
const SENATE_2020_SEATS = 172;

/**
 * Lignes du fichier du 1er tour des municipales 2020 (≥ 1 000 hab.) dont le libellé de liste contient une tabulation
 * (clé « département|commune » du fichier) : les deux cellules du libellé sont recollées. Autre décalage : arrêt.
 */
const SPLIT_LABEL_ROWS_ROUND1 = new Set(["24|229", "29|16"]);

/** Collectivités à assemblée unique du RNE (fichier « membres d'une assemblée ») → code de région des régionales 2021. */
const SINGLE_ASSEMBLY_REGIONS: Readonly<Record<string, string>> = { "94": "94", "972": "02", "973": "03" };
const CORSICA = "CORSE";

/** Ordre des élections, de la plus récente à la plus ancienne : mandat retenu pour un élu qui en cumule plusieurs. */
const RECENCY: readonly MobilisationCategory[] = [
  "DEPARTMENTAL",
  "REGIONAL",
  "SENATOR",
  "MAYOR",
  "DISTRICT_MAYOR",
  "PARIS_COUNCILLOR",
  "DEPUTY",
];

type Mandate = {
  category: MobilisationCategory;
  /** Date de l'élection (aaaa-mm), pour le mandat le plus récent */
  electedIn: string;
  source: FileSource;
  /** Clé de personne (département + nom + premier prénom) ; null : élu sans nom dans la source */
  personKey: string | null;
  /** Nuance telle que publiée ; null : sans nuance */
  nuance: string | null;
};

function personKey(departmentCode: string, lastName: string, firstName: string): string {
  const [first = ""] = normalizeName(firstName).split(" ");
  return `${departmentCode}|${normalizeName(lastName)}|${first}`;
}

/** « M. de COURSON Charles-Amédée » → nom (jusqu'au dernier mot en majuscules) et prénom. */
function splitDesignation(designation: string): { lastName: string; firstName: string } {
  const words = designation.trim().replace(/^(M\.|Mme)\s+/, "").split(/\s+/);
  let last = -1;
  words.forEach((w, i) => {
    if (/\p{L}/u.test(w) && w === w.toUpperCase()) last = i;
  });
  if (last < 0 || last === words.length - 1) throw new Error(`Désignation illisible : ${designation}`);
  return { lastName: words.slice(0, last + 1).join(" "), firstName: words.slice(last + 1).join(" ") };
}

function integer(value: string, context: string): number {
  if (!/^\d+$/.test(value.trim())) throw new Error(`Nombre attendu (${context}) : « ${value} »`);
  return Number(value.trim());
}

/** Fichier à séparateur « ; » (ISO-8859-1 pour le ministère, UTF-8 avec BOM pour le RNE). */
function readSemicolon(buffer: Buffer, encoding: "latin1" | "utf-8"): string[][] {
  return new TextDecoder(encoding)
    .decode(buffer)
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) => line.split(";"));
}

function readSemicolonTable(buffer: Buffer, encoding: "latin1" | "utf-8", required: readonly string[]) {
  const [header, ...rows] = readSemicolon(buffer, encoding);
  const missing = required.filter((name) => !header.includes(name));
  if (missing.length > 0) throw new Error(`Colonnes absentes : ${missing.join(", ")}`);
  return rows.map((cells) => Object.fromEntries(header.map((name, i) => [name, (cells[i] ?? "").trim()])));
}

type MunicipalList = { nuance: string; lastName: string; firstName: string; seats: number; sectorSeats: number };

/** Résultats des municipales 2020 (≥ 1 000 hab.) : listes par commune ou secteur, clé « département|commune » du fichier. */
function municipalResults(buffer: Buffer, separator: "\t" | ";", splitLabelRows: Set<string>) {
  const lines = new TextDecoder("latin1").decode(buffer).split(/\r?\n/).filter((l) => l.trim() !== "");
  const header = lines[0].split(separator);
  const start = header.indexOf("N.Pan.");
  if (start < 0 || header.slice(start, start + 9).join("|") !== "N.Pan.|Code Nuance|Sexe|Nom|Prénom|Liste|Sièges / Elu|Sièges Secteur|Sièges CC") {
    throw new Error("Municipales 2020, résultats : en-tête inattendu.");
  }
  const results = new Map<string, { department: string; commune: string; lists: MunicipalList[] }>();
  const repaired = new Set<string>();
  for (const line of lines.slice(1)) {
    const cells = line.split(separator);
    const key = `${cells[0].trim()}|${cells[2].trim()}`;
    const lists: MunicipalList[] = [];
    for (let i = start; i + 8 < cells.length; i += 12) {
      if (cells[i + 1].trim() === "") continue;
      if (!/^\d*$/.test(cells[i + 6].trim())) {
        if (!splitLabelRows.has(key)) throw new Error(`Municipales 2020 : colonnes décalées (${key}).`);
        cells.splice(i + 5, 2, `${cells[i + 5]}${cells[i + 6]}`);
        repaired.add(key);
      }
      lists.push({
        nuance: cells[i + 1].trim(),
        lastName: cells[i + 3].trim(),
        firstName: cells[i + 4].trim(),
        seats: Number(cells[i + 6].trim() || "0"),
        sectorSeats: Number(cells[i + 7].trim() || "0"),
      });
    }
    results.set(key, { department: cells[0].trim(), commune: cells[2].trim(), lists });
  }
  if (repaired.size !== splitLabelRows.size) throw new Error("Lignes à libellé coupé attendues absentes : format à revérifier.");
  return results;
}

/** Liste ayant le plus de sièges ; égalité en tête : arrêt. */
function winner(lists: MunicipalList[], seats: (l: MunicipalList) => number, context: string): MunicipalList | null {
  const best = Math.max(0, ...lists.map(seats));
  if (best === 0) return null;
  const top = lists.filter((l) => seats(l) === best);
  if (top.length > 1) throw new Error(`Égalité de sièges en tête : ${context}`);
  return top[0];
}

async function main() {
  const election = await prisma.election.findUnique({ where: { slug: ELECTION_SLUG } });
  if (!election) throw new Error(`Élection ${ELECTION_SLUG} absente : lancer d'abord le seed.`);
  if (!election.endorsementDeadline) throw new Error("Date limite des parrainages absente de l'élection.");
  const deadline = election.endorsementDeadline;

  const buffers = Object.fromEntries(
    await Promise.all(Object.entries(FILES).map(async ([name, file]) => [name, await download(file.url)] as const)),
  ) as Record<keyof typeof FILES, Buffer>;

  const mandates: Mandate[] = [];
  const add = (m: Mandate) => {
    if (m.nuance !== null) nuanceParty(m.nuance);
    mandates.push(m);
    return m;
  };
  const byKey = (category: MobilisationCategory) => {
    const index = new Map<string, Mandate[]>();
    for (const m of mandates) {
      if (m.category !== category || m.personKey === null) continue;
      index.set(m.personKey, [...(index.get(m.personKey) ?? []), m]);
    }
    return index;
  };

  // Députés élus en 2017 (feuille « Elus » du fichier du 2nd tour : élus des deux tours).
  for (const r of readSheet(buffers.leg2017Elected, 6, 1, ["Dpt", "Désignation", "Nuance"])) {
    if (r["Désignation"] === "") continue;
    const { lastName, firstName } = splitDesignation(r["Désignation"]);
    add({
      category: "DEPUTY",
      electedIn: "2017-06",
      source: FILES.leg2017Elected,
      personKey: personKey(department(r["Dpt"]), lastName, firstName),
      nuance: r["Nuance"],
    });
  }

  // Sénateurs élus en 2017 (feuille des élus du fichier des résultats).
  for (const r of readSheet(buffers.sen2017Results, 4, 0, ["Dpt", "Désignation", "Nuance"])) {
    if (r["Désignation"] === "") continue;
    const { lastName, firstName } = splitDesignation(r["Désignation"]);
    add({
      category: "SENATOR",
      electedIn: "2017-09",
      source: FILES.sen2017Results,
      personKey: personKey(department(r["Dpt"]), lastName, firstName),
      nuance: r["Nuance"],
    });
  }

  // Sénateurs élus en 2020. Proportionnelle : sièges à la plus forte moyenne, candidats élus dans l'ordre de la liste.
  const sen2020Lists = new Map<string, { order: number; lastName: string; firstName: string }[]>();
  for (const r of readSheet(buffers.sen2020Candidates, 1, 1, [
    "Code du département",
    "N° Dépôt Liste",
    "N° d'ordre dans la liste",
    "Nom candidat",
    "Prénom candidat",
  ])) {
    const key = `${department(r["Code du département"])}|${r["N° Dépôt Liste"]}`;
    sen2020Lists.set(key, [
      ...(sen2020Lists.get(key) ?? []),
      { order: integer(r["N° d'ordre dans la liste"], "ordre"), lastName: r["Nom candidat"], firstName: r["Prénom candidat"] },
    ]);
  }
  let senate2020 = 0;
  {
    const rows = readXlsxSheet(buffers.sen2020Results, 3);
    const header = rows[1];
    const start = header.indexOf("N° Dépôt");
    if (start < 0 || header[start + 1] !== "Nuance Liste" || header[start + 4] !== "Voix") {
      throw new Error("Sénatoriales 2020, proportionnelle : en-tête inattendu.");
    }
    for (const row of rows.slice(2)) {
      const d = department(row[header.indexOf("Code département")]);
      const lists = repeatedGroups(row, start, 7).map((g) => ({ deposit: g[0], nuance: g[1], votes: integer(g[4], "voix") }));
      const candidates = sen2020Lists.get(`${d}|${lists[0].deposit}`);
      if (!candidates) throw new Error(`Sénatoriales 2020 : liste absente des candidatures (${d}).`);
      const seats = candidates.length - 2;
      const won = new Map<string, number>();
      for (let s = 0; s < seats; s += 1) {
        const avg = (l: (typeof lists)[number]) => l.votes / ((won.get(l.deposit) ?? 0) + 1);
        const best = Math.max(...lists.map(avg));
        const top = lists.filter((l) => avg(l) === best);
        const maxVotes = Math.max(...top.map((l) => l.votes));
        const pick = top.filter((l) => l.votes === maxVotes);
        if (pick.length > 1) throw new Error(`Sénatoriales 2020 : égalité de moyenne et de voix (${d}).`);
        won.set(pick[0].deposit, (won.get(pick[0].deposit) ?? 0) + 1);
      }
      for (const list of lists) {
        const ordered = [...(sen2020Lists.get(`${d}|${list.deposit}`) ?? [])].sort((a, b) => a.order - b.order);
        for (const c of ordered.slice(0, won.get(list.deposit) ?? 0)) {
          add({
            category: "SENATOR",
            electedIn: "2020-09",
            source: FILES.sen2020Results,
            personKey: personKey(d, c.lastName, c.firstName),
            nuance: list.nuance,
          });
          senate2020 += 1;
        }
      }
    }
  }
  // Majoritaire : sièges du département déduits des voix du 1er tour (somme des voix / exprimés, chaque électeur votant
  // pour autant de candidats que de sièges), élus au 1er tour à la majorité absolue et au quart des inscrits
  // (code électoral, art. L. 294), puis au 2nd tour dans l'ordre des voix ; total contrôlé par SENATE_2020_SEATS.
  {
    const sheet = (n: number) => {
      const rows = readXlsxSheet(buffers.sen2020Results, n);
      const header = rows[1];
      const start = header.indexOf("N° Dépôt");
      if (start < 0 || header.slice(start, start + 6).join("|") !== "N° Dépôt|Nuance|Sexe|Nom|Prénom|Voix") {
        throw new Error(`Sénatoriales 2020, majoritaire feuille ${n} : en-tête inattendu.`);
      }
      return rows.slice(2).map((row) => ({
        department: department(row[header.indexOf("Code département")]),
        registered: integer(row[header.indexOf("Inscrits")], "inscrits"),
        cast: integer(row[header.indexOf("Exprimés")], "exprimés"),
        candidates: repeatedGroups(row, start, 8).map((g) => ({
          nuance: g[1],
          lastName: g[3],
          firstName: g[4],
          votes: integer(g[5], "voix"),
        })),
      }));
    };
    const round2 = new Map(sheet(2).map((r) => [r.department, r]));
    for (const r of sheet(1)) {
      const seats = Math.round(r.candidates.reduce((sum, c) => sum + c.votes, 0) / r.cast);
      const byVotes = (list: typeof r.candidates) => [...list].sort((a, b) => b.votes - a.votes);
      const elected = byVotes(r.candidates.filter((c) => c.votes > r.cast / 2 && c.votes >= r.registered / 4)).slice(0, seats);
      if (elected.length < seats) {
        const r2 = round2.get(r.department);
        if (!r2) throw new Error(`Sénatoriales 2020 : 2nd tour absent (${r.department}).`);
        const remaining = byVotes(r2.candidates.filter((c) => !elected.some((e) => e.lastName === c.lastName && e.firstName === c.firstName)));
        const needed = seats - elected.length;
        if (remaining.length > needed && remaining[needed - 1].votes === remaining[needed].votes) {
          throw new Error(`Sénatoriales 2020 : égalité de voix au 2nd tour (${r.department}).`);
        }
        elected.push(...remaining.slice(0, needed));
      }
      for (const c of elected) {
        add({
          category: "SENATOR",
          electedIn: "2020-09",
          source: FILES.sen2020Results,
          personKey: personKey(r.department, c.lastName, c.firstName),
          nuance: c.nuance,
        });
        senate2020 += 1;
      }
    }
  }
  if (senate2020 !== SENATE_2020_SEATS) throw new Error(`Sénatoriales 2020 : ${senate2020} élus calculés, ${SENATE_2020_SEATS} attendus.`);

  // Conseillers départementaux élus en 2021 (binômes marqués « Elus » aux 1er et 2nd tours).
  for (const [buffer, source] of [
    [buffers.dep2021Round1, FILES.dep2021Round1],
    [buffers.dep2021Round2, FILES.dep2021Round2],
  ] as const) {
    const [header, ...rows] = readSemicolon(buffer, "latin1");
    const start = header.indexOf("N°Panneau");
    if (start < 0 || header.slice(start, start + 7).join("|") !== "N°Panneau|Binôme|Nuance|Voix|% Voix/Ins|% Voix/Exp|Siège") {
      throw new Error("Départementales 2021, résultats : en-tête inattendu.");
    }
    for (const row of rows) {
      for (const [, pair, nuance, , , , seat] of repeatedGroups(row, start, 7)) {
        if (seat.trim() !== "Elus") continue;
        for (const person of pair.split(" et ")) {
          const { lastName, firstName } = splitDesignation(person);
          add({
            category: "DEPARTMENTAL",
            electedIn: "2021-06",
            source,
            personKey: personKey(department(row[0]), lastName, firstName),
            nuance,
          });
        }
      }
    }
  }

  // Conseillers régionaux et membres des assemblées de Corse, Guyane et Martinique en fonction à la date limite des
  // parrainages (RNE), avec la nuance de leur liste du 1er tour des régionales 2021 (région + nom + premier prénom).
  const regionalNuances = new Map<string, Set<string>>();
  for (const r of readTsv(buffers.reg2021Candidates, "Code de la région", ["Code de la région", "Nuance Liste", "Nom candidat", "Prénom candidat"])) {
    const key = personKey(r["Code de la région"], r["Nom candidat"], r["Prénom candidat"]);
    regionalNuances.set(key, (regionalNuances.get(key) ?? new Set()).add(r["Nuance Liste"]));
  }
  const regionalMembers: { region: string; department: string; lastName: string; firstName: string; source: FileSource }[] = [];
  const inOffice = (start: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) throw new Error(`RNE : date de début de mandat illisible (${start}).`);
    return new Date(`${start}T00:00:00Z`) <= deadline;
  };
  for (const r of readSemicolonTable(buffers.rneRegional, "utf-8", [
    "Code de la région",
    "Code de la section départementale",
    "Nom de l'élu",
    "Prénom de l'élu",
    "Date de début du mandat",
  ])) {
    if (!inOffice(r["Date de début du mandat"])) continue;
    regionalMembers.push({
      region: r["Code de la région"],
      department: department(r["Code de la section départementale"]),
      lastName: r["Nom de l'élu"],
      firstName: r["Prénom de l'élu"],
      source: FILES.rneRegional,
    });
  }
  for (const r of readSemicolonTable(buffers.rneAssemblies, "utf-8", [
    "Code de la collectivité à statut particulier",
    "Nom de l'élu",
    "Prénom de l'élu",
    "Date de début du mandat",
  ])) {
    const collectivity = r["Code de la collectivité à statut particulier"];
    if (!(collectivity in SINGLE_ASSEMBLY_REGIONS) || !inOffice(r["Date de début du mandat"])) continue;
    regionalMembers.push({
      region: SINGLE_ASSEMBLY_REGIONS[collectivity],
      department: collectivity === "94" ? CORSICA : collectivity,
      lastName: r["Nom de l'élu"],
      firstName: r["Prénom de l'élu"],
      source: FILES.rneAssemblies,
    });
  }
  let regionalNotFound = 0;
  for (const m of regionalMembers) {
    const nuances = regionalNuances.get(personKey(m.region, m.lastName, m.firstName));
    const nuance = nuances !== undefined && nuances.size === 1 ? [...nuances][0] : null;
    if (nuance === null) regionalNotFound += 1;
    add({
      category: "REGIONAL",
      electedIn: "2021-06",
      source: nuance === null ? m.source : FILES.reg2021Candidates,
      personKey: personKey(m.department, m.lastName, m.firstName),
      nuance,
    });
  }

  // Municipales 2020 : maire = tête de la liste ayant le plus de sièges au dernier tour (communes ≥ 1 000 hab. ; nuance
  // « LNC » = sans nuance) ; Paris, Lyon, Marseille : maires d'arrondissement par secteur, conseillers de Paris par liste,
  // maire de la ville = nuance ayant le plus de sièges ; communes de moins de 1 000 hab. : maire sans nuance.
  const round1 = municipalResults(buffers.mun2020Round1, "\t", SPLIT_LABEL_ROWS_ROUND1);
  const round2 = municipalResults(buffers.mun2020Round2, ";", new Set());
  const final = new Map<string, { department: string; commune: string; lists: MunicipalList[]; source: FileSource }>();
  const unitKey = (d: string, c: string) => `${municipalityCode(d, c)}${c.includes("SR") ? c.slice(c.indexOf("SR")) : ""}`;
  for (const [results, source] of [
    [round1, FILES.mun2020Round1],
    [round2, FILES.mun2020Round2],
  ] as const) {
    for (const r of results.values()) final.set(unitKey(r.department, r.commune), { ...r, source });
  }
  const mayorByCommune = new Map<string, Mandate>();
  const cities = new Map<string, { department: string; seats: Map<string, number>; source: FileSource }>();
  const municipalNuance = (nuance: string) => (nuance === "LNC" ? null : nuance);
  const undetermined = new Set<string>();
  for (const [key, r] of final) {
    const d = department(r.department);
    if (r.commune.includes("SR")) {
      const district = winner(r.lists, (l) => l.seats + l.sectorSeats, key);
      if (!district) throw new Error(`Secteur sans élu : ${key}`);
      add({ category: "DISTRICT_MAYOR", electedIn: "2020-06", source: r.source, personKey: null, nuance: municipalNuance(district.nuance) });
      const city = municipalityCode(r.department, r.commune);
      const entry = cities.get(city) ?? { department: d, seats: new Map<string, number>(), source: r.source };
      for (const l of r.lists) {
        entry.seats.set(l.nuance, (entry.seats.get(l.nuance) ?? 0) + l.seats);
        if (d === "75") {
          for (let s = 0; s < l.seats; s += 1) {
            add({ category: "PARIS_COUNCILLOR", electedIn: "2020-06", source: r.source, personKey: null, nuance: municipalNuance(l.nuance) });
          }
        }
      }
      if (r.source === FILES.mun2020Round2) entry.source = r.source;
      cities.set(city, entry);
      continue;
    }
    const mayor = winner(r.lists, (l) => l.seats, key);
    if (!mayor) {
      // Aucun siège attribué au dernier tour publié (élection à refaire) : commune non comptée.
      undetermined.add(key);
      continue;
    }
    mayorByCommune.set(
      key,
      add({
        category: "MAYOR",
        electedIn: "2020-06",
        source: r.source,
        personKey: personKey(d, mayor.lastName, mayor.firstName),
        nuance: municipalNuance(mayor.nuance),
      }),
    );
  }
  for (const [city, entry] of cities) {
    const best = Math.max(...entry.seats.values());
    const top = [...entry.seats].filter(([, n]) => n === best);
    if (top.length > 1) throw new Error(`Égalité de sièges entre nuances : ${city}`);
    mayorByCommune.set(
      city,
      add({ category: "MAYOR", electedIn: "2020-06", source: entry.source, personKey: null, nuance: municipalNuance(top[0][0]) }),
    );
  }
  for (const r of readTsv(buffers.mun2020Elected, "Code Département", ["Code Département", "Code commune"])) {
    const commune = municipalityCode(r["Code Département"], r["Code commune"]);
    if (mayorByCommune.has(commune) || undetermined.has(commune)) continue;
    mayorByCommune.set(
      commune,
      add({ category: "MAYOR", electedIn: "2020-06", source: FILES.mun2020Elected, personKey: null, nuance: null }),
    );
  }

  // Personnes : mandats regroupés par clé ; mandat retenu = nuancé, puis élection la plus récente, puis ordre RECENCY.
  const groups = new Map<string, Mandate[]>();
  const people: Mandate[][] = [];
  for (const m of mandates) {
    if (m.personKey === null) {
      people.push([m]);
      continue;
    }
    const list = groups.get(m.personKey);
    if (list) list.push(m);
    else {
      const created = [m];
      groups.set(m.personKey, created);
      people.push(created);
    }
  }
  const retained = new Map<Mandate, Mandate>();
  for (const person of people) {
    const [chosen] = [...person].sort(
      (a, b) =>
        Number(a.nuance === null) - Number(b.nuance === null) ||
        b.electedIn.localeCompare(a.electedIn) ||
        RECENCY.indexOf(a.category) - RECENCY.indexOf(b.category),
    );
    for (const m of person) retained.set(m, chosen);
  }

  // Parrains rattachés aux élus.
  const index = {
    DEPUTY: byKey("DEPUTY"),
    SENATOR: byKey("SENATOR"),
    DEPARTMENTAL: byKey("DEPARTMENTAL"),
    REGIONAL: byKey("REGIONAL"),
  };
  const unnamedPool = new Map<string, Mandate[]>();
  for (const m of mandates) {
    if (m.category !== "PARIS_COUNCILLOR" && m.category !== "DISTRICT_MAYOR") continue;
    const key = `${m.category}|${m.nuance}`;
    unnamedPool.set(key, [...(unnamedPool.get(key) ?? []), m]);
  }
  const endorsements = await prisma.endorsement.findMany({
    where: { electionId: election.id },
    select: { role: true, lastName: true, firstName: true, inseeCode: true, departmentCode: true, quotaGroup: true, nuance: true },
  });
  const endorsed = new Set<Mandate>();
  const unmatched = new Map<string, number>();
  const skip = (reason: string) => unmatched.set(reason, (unmatched.get(reason) ?? 0) + 1);
  for (const e of endorsements) {
    const group = roleGroup(e.role);
    const d = e.departmentCode ?? (e.quotaGroup === "FRANCAIS_ETRANGER" ? "ZZ" : null);
    let candidates: Mandate[] = [];
    let covered = true;
    if (group === "Maire") {
      const m = e.inseeCode === null ? undefined : mayorByCommune.get(e.inseeCode);
      candidates = m ? [m] : [];
    } else if (group === "Député" || group === "Sénateur" || group === "Conseiller départemental") {
      const category = group === "Député" ? "DEPUTY" : group === "Sénateur" ? "SENATOR" : "DEPARTMENTAL";
      candidates = d === null ? [] : (index[category].get(personKey(d, e.lastName ?? "", e.firstName ?? "")) ?? []);
    } else if (
      group === "Conseiller régional" ||
      group === "Membre de l'Assemblée de Corse" ||
      (group === "Membre d'une assemblée d'une collectivité territoriale d'outre-mer à statut particulier" && (d === "972" || d === "973"))
    ) {
      const keys = d === null ? [] : [personKey(d, e.lastName ?? "", e.firstName ?? "")];
      if (group === "Membre de l'Assemblée de Corse") keys.push(personKey(CORSICA, e.lastName ?? "", e.firstName ?? ""));
      candidates = keys.flatMap((k) => index.REGIONAL.get(k) ?? []);
    } else if (group === "Conseiller de Paris" || group === "Maire d'arrondissement") {
      const pool = unnamedPool.get(`${group === "Conseiller de Paris" ? "PARIS_COUNCILLOR" : "DISTRICT_MAYOR"}|${e.nuance}`) ?? [];
      const free = pool.find((m) => !endorsed.has(m));
      candidates = e.nuance !== null && free ? [free] : [];
    } else {
      covered = false;
    }
    if (!covered) skip("mandat non couvert");
    else if (candidates.length === 0) skip("élu non retrouvé");
    else if (candidates.length > 1) skip("homonymes ambigus");
    else if (endorsed.has(retained.get(candidates[0]) ?? candidates[0])) skip("élu déjà rattaché à un autre parrain");
    else endorsed.add(retained.get(candidates[0]) ?? candidates[0]);
  }

  // Agrégation par parti affiché, catégorie et fichier source du mandat retenu.
  type Row = { party: string | null; category: MobilisationCategory; source: FileSource; eligibleCount: number; endorserCount: number };
  const rows = new Map<string, Row>();
  for (const person of people) {
    const m = retained.get(person[0]) ?? person[0];
    const party = m.nuance === null ? null : nuanceParty(m.nuance).party;
    const key = `${party}|${m.category}|${m.source.url}`;
    const row = rows.get(key) ?? { party, category: m.category, source: m.source, eligibleCount: 0, endorserCount: 0 };
    row.eligibleCount += 1;
    if (endorsed.has(m)) row.endorserCount += 1;
    rows.set(key, row);
  }

  const byParty = new Map<string, { eligible: number; endorsers: number }>();
  for (const r of rows.values()) {
    const key = r.party ?? `(sans nuance) ${MOBILISATION_CATEGORIES[r.category]}`;
    const t = byParty.get(key) ?? { eligible: 0, endorsers: 0 };
    t.eligible += r.eligibleCount;
    t.endorsers += r.endorserCount;
    byParty.set(key, t);
  }
  const over = [...byParty].filter(([, t]) => t.endorsers > t.eligible);
  if (over.length > 0) throw new Error(`Taux au-dessus de 100 % ; rien n'a été écrit : ${over.map(([p]) => p).join(", ")}`);

  await prisma.$transaction([
    prisma.endorserMobilisation.deleteMany({ where: { electionId: election.id } }),
    prisma.endorserMobilisation.createMany({
      data: [...rows.values()].map((r) => ({
        electionId: election.id,
        party: r.party,
        category: r.category,
        eligibleCount: r.eligibleCount,
        endorserCount: r.endorserCount,
        sourceUrl: r.source.url,
        publishedAt: r.source.publishedAt,
      })),
    }),
  ]);

  const count = (category: MobilisationCategory) => mandates.filter((m) => m.category === category).length;
  console.log(`Mandats : ${mandates.length} ; personnes : ${people.length} ; lignes écrites : ${rows.size}`);
  for (const category of RECENCY) console.log(`  ${MOBILISATION_CATEGORIES[category]} : ${count(category)} mandats`);
  console.log(`Communes sans élu au dernier tour publié (non comptées) : ${[...undetermined].join(", ") || "aucune"}`);
  console.log(`Conseillers régionaux et assemblées uniques non retrouvés dans les candidatures du 1er tour : ${regionalNotFound}`);
  console.log(`Parrains : ${endorsements.length} ; rattachés : ${endorsed.size}`);
  for (const [reason, n] of [...unmatched].sort((a, b) => b[1] - a[1])) console.log(`  ${reason} : ${n}`);
  for (const [party, t] of [...byParty].sort((a, b) => b[1].eligible - a[1].eligible)) {
    console.log(`  ${party} : ${t.endorsers} / ${t.eligible} (${((t.endorsers / t.eligible) * 100).toFixed(1)} %)`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    await prisma.$disconnect();
    throw error;
  });
