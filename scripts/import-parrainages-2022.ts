// Import des parrainages de la présidentielle 2022 (publication finale du Conseil constitutionnel, 07/03/2022).
// Règles : cahier-des-charges/etude-parrainages.md (§2 format, §3 loi n° 62-1292 art. 3 I, §4 correspondance, §7 étape 3).
// Seuls les 12 candidats retenus sont importés ; le total exact de la source va dans EndorsementPublication.
// Relançable sans doublon : clé (electionId, officialName, role, departmentCode, constituency) en NULLS NOT DISTINCT.
// Usage : npx tsx scripts/import-parrainages-2022.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2022";

// Jeu de données data.gouv.fr du Conseil constitutionnel, publication du 07/03/2022 (cumulative).
const SOURCE = {
  url: "https://static.data.gouv.fr/resources/parrainages-des-candidats-a-lelection-presidentielle-francaise-de-2022/20220307-183308/parrainagestotal.csv",
  publishedAt: new Date("2022-03-07T00:00:00Z"),
} as const;

const EXPECTED_HEADER = [
  "Civilité",
  "Nom",
  "Prénom",
  "Mandat",
  "Circonscription",
  "Département",
  "Candidat",
  "Date de publication",
];

/** Correspondance exacte colonne `Candidat` → slug (etude-parrainages.md §7 étape 3). */
const CANDIDATE_SLUGS: Record<string, string> = {
  "ARTHAUD Nathalie": "nathalie-arthaud",
  "ROUSSEL Fabien": "fabien-roussel",
  "MACRON Emmanuel": "emmanuel-macron",
  "LASSALLE Jean": "jean-lassalle",
  "LE PEN Marine": "marine-le-pen",
  "ZEMMOUR Éric": "eric-zemmour",
  "MÉLENCHON Jean-Luc": "jean-luc-melenchon",
  "HIDALGO Anne": "anne-hidalgo",
  "JADOT Yannick": "yannick-jadot",
  "PÉCRESSE Valérie": "valerie-pecresse",
  "POUTOU Philippe": "philippe-poutou",
  "DUPONT-AIGNAN Nicolas": "nicolas-dupont-aignan",
};

/** Libellés de rattachement sans code INSEE, comptés chacun comme un groupe (loi n° 62-1292, art. 3, I). */
const QUOTA_GROUPS_WITHOUT_CODE: Record<string, string> = {
  "Français de l'étranger": "FRANCAIS_ETRANGER",
  "Parlement européen": "PARLEMENT_EUROPEEN",
};

/** Libellé commun publié par la source pour deux collectivités distinctes (977 et 978) : quotaGroup = libellé exact, sans code. */
const LABEL_WITHOUT_SINGLE_CODE = "Saint-Martin / Saint-Barthélémy";

/** Libellés de la source qui diffèrent du libellé INSEE du COG 2022 (comer_2022.csv : 986 « Wallis-et-Futuna »). */
const LABEL_TO_CODE_EXCEPTIONS: Record<string, string> = {
  "Wallis et Futuna": "986",
};

// COG INSEE 2022 : libellés des départements et des collectivités d'outre-mer.
const COG_SOURCES = {
  departements: "https://www.insee.fr/fr/statistiques/fichier/6051727/departement_2022.csv",
  comer: "https://www.insee.fr/fr/statistiques/fichier/6051727/comer_2022.csv",
} as const;

/** Mandats dont la circonscription est une commune (etude-parrainages.md §4). */
const MAYOR_ROLES = new Set([
  "Maire",
  "Maire délégué d'une commune associée ou d'une commune déléguée",
  "Maire déléguée d'une commune associée ou d'une commune déléguée",
]);

/**
 * Correspondance explicite (décision de Pablo du 10/12/2026, option B) pour 3 communes de Nouvelle-Calédonie
 * dont le libellé de la source diffère du COG 2022 (com_comer_2022.csv, codes vérifiés) ; clé « département|circonscription ».
 * « Bors-de-Baignes » (Charente) n'a pas de rattachement officiel et reste sans inseeCode.
 */
const MUNICIPALITY_EXCEPTIONS: Record<string, string> = {
  // COG : 98817 « Le Mont-Dore » (article inversé dans la source)
  "988|Mont-Dore (Le)": "98817",
  // COG : 98809 « L'Île-des-Pins » (article inversé dans la source)
  "988|Île-des-Pins (L')": "98809",
  // COG : 98802 « Bouloupari » (graphie « Boulouparis » dans la source)
  "988|Boulouparis": "98802",
};

const BATCH_SIZE = 1000;

type Row = Record<string, string>;

type EndorsementInput = {
  candidateId: string;
  officialName: string;
  civility: string | null;
  role: string;
  constituency: string | null;
  inseeCode: string | null;
  departmentCode: string | null;
  quotaGroup: string;
  publishedAt: Date;
};

/** CSV `;` avec champs éventuellement entre guillemets (guillemets doublés à l'intérieur), fins de ligne LF ou CRLF. */
function parseSemicolonCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ";") {
      record.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (quoted) {
    throw new Error("Guillemet non fermé en fin de fichier : format à revérifier.");
  }
  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records.filter((r) => !(r.length === 1 && r[0] === ""));
}

/** CSV INSEE : séparateur virgule, sans guillemets (vérifié). */
function parseInseeCsv(text: string): Row[] {
  if (text.includes('"')) {
    throw new Error("Guillemets inattendus dans le fichier INSEE : format à revérifier.");
  }
  const lines = text.split(/\r?\n/).filter((line) => line.length > 0);
  const header = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    if (cells.length !== header.length) {
      throw new Error(`Ligne INSEE mal formée : ${line}`);
    }
    return Object.fromEntries(header.map((name, i) => [name, cells[i]]));
  });
}

async function downloadText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Téléchargement impossible (${response.status}) : ${url}`);
  }
  return response.text();
}

/** Normalisation pour le rapprochement des communes : accents, casse, tirets, apostrophes et espaces (etude-parrainages.md §4). */
function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s\-'’]+/g, " ")
    .trim();
}

/** jj/mm/aaaa → Date à 00:00 UTC. */
function parseFrenchDate(value: string): Date {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) {
    throw new Error(`Date de publication mal formée : ${value}`);
  }
  return new Date(`${match[3]}-${match[2]}-${match[1]}T00:00:00Z`);
}

async function loadDepartmentCodes(): Promise<Map<string, string>> {
  const codes = new Map<string, string>();
  for (const r of parseInseeCsv(await downloadText(COG_SOURCES.departements))) {
    codes.set(r.LIBELLE, r.DEP);
  }
  for (const r of parseInseeCsv(await downloadText(COG_SOURCES.comer))) {
    codes.set(r.LIBELLE, r.ID_COMER);
  }
  for (const [label, code] of Object.entries(LABEL_TO_CODE_EXCEPTIONS)) {
    codes.set(label, code);
  }
  return codes;
}

/** Index des communes du COG 2022 (Municipality) par département : libellé exact et libellé normalisé. */
async function loadMunicipalityIndex() {
  const municipalities = await prisma.municipality.findMany({
    select: { inseeCode: true, name: true, departmentCode: true },
  });
  const exact = new Map<string, string[]>();
  const normalized = new Map<string, string[]>();
  for (const m of municipalities) {
    const exactKey = `${m.departmentCode}|${m.name}`;
    exact.set(exactKey, [...(exact.get(exactKey) ?? []), m.inseeCode]);
    const normKey = `${m.departmentCode}|${normalizeName(m.name)}`;
    normalized.set(normKey, [...(normalized.get(normKey) ?? []), m.inseeCode]);
  }
  return { exact, normalized, codes: new Set(municipalities.map((m) => m.inseeCode)), count: municipalities.length };
}

async function updateBatch(electionId: string, sourceUrl: string, batch: EndorsementInput[]): Promise<number> {
  return prisma.$executeRaw`
    UPDATE "Endorsement" AS e SET
      "candidateId" = t.cand,
      "civility" = t.civ,
      "inseeCode" = t.insee,
      "quotaGroup" = t.qg,
      "sourceUrl" = ${sourceUrl},
      "publishedAt" = t.pub,
      "collectedAt" = CURRENT_TIMESTAMP
    FROM unnest(
      ${batch.map((b) => b.officialName)}::text[],
      ${batch.map((b) => b.role)}::text[],
      ${batch.map((b) => b.departmentCode)}::text[],
      ${batch.map((b) => b.constituency)}::text[],
      ${batch.map((b) => b.candidateId)}::text[],
      ${batch.map((b) => b.civility)}::text[],
      ${batch.map((b) => b.inseeCode)}::text[],
      ${batch.map((b) => b.quotaGroup)}::text[],
      ${batch.map((b) => b.publishedAt)}::timestamp(3)[]
    ) AS t(name, role, dep, cons, cand, civ, insee, qg, pub)
    WHERE e."electionId" = ${electionId}
      AND e."officialName" = t.name
      AND e."role" = t.role
      AND e."departmentCode" IS NOT DISTINCT FROM t.dep
      AND e."constituency" IS NOT DISTINCT FROM t.cons`;
}

async function main() {
  const election = await prisma.election.findUnique({ where: { slug: ELECTION_SLUG } });
  if (!election) {
    throw new Error(`Élection ${ELECTION_SLUG} absente : lancer d'abord npx prisma db seed.`);
  }

  const candidates = await prisma.candidate.findMany({
    where: { electionId: election.id, slug: { in: Object.values(CANDIDATE_SLUGS) } },
    select: { id: true, slug: true },
  });
  const candidateIdBySlug = new Map(candidates.map((c) => [c.slug, c.id]));
  const missingSlugs = Object.values(CANDIDATE_SLUGS).filter((slug) => !candidateIdBySlug.has(slug));
  if (missingSlugs.length > 0) {
    throw new Error(`Candidats absents de la base : ${missingSlugs.join(", ")}.`);
  }

  const [records, departmentCodes, municipalities] = await Promise.all([
    downloadText(SOURCE.url).then(parseSemicolonCsv),
    loadDepartmentCodes(),
    loadMunicipalityIndex(),
  ]);

  const header = records[0];
  if (header.join(";") !== EXPECTED_HEADER.join(";")) {
    throw new Error(`En-tête inattendu : ${header.join(";")}`);
  }
  const rows: Row[] = records.slice(1).map((cells, i) => {
    if (cells.length !== header.length) {
      throw new Error(`Ligne ${i + 2} : ${cells.length} colonnes au lieu de ${header.length}.`);
    }
    return Object.fromEntries(header.map((name, j) => [name, cells[j]]));
  });

  // Garde-fou : chacune des 12 chaînes attendues doit être présente (etude-parrainages.md §7 étape 3).
  const presentCandidates = new Set(rows.map((r) => r["Candidat"]));
  const absent = Object.keys(CANDIDATE_SLUGS).filter((name) => !presentCandidates.has(name));
  if (absent.length > 0) {
    throw new Error(`Candidats attendus absents du fichier (format ou graphie modifiés) : ${absent.join(", ")}.`);
  }

  const unknownLabels = new Set<string>();
  const unmatchedMunicipalities: string[] = [];
  let normalizedMatches = 0;
  let exceptionMatches = 0;
  const countBySlug = new Map<string, number>();
  const endorsements: EndorsementInput[] = [];

  for (const r of rows) {
    const slug = CANDIDATE_SLUGS[r["Candidat"]];
    if (!slug) continue;

    const label = r["Département"];
    let departmentCode: string | null = null;
    let quotaGroup: string;
    if (label in QUOTA_GROUPS_WITHOUT_CODE) {
      quotaGroup = QUOTA_GROUPS_WITHOUT_CODE[label];
    } else if (label === LABEL_WITHOUT_SINGLE_CODE) {
      quotaGroup = label;
    } else {
      const code = departmentCodes.get(label);
      if (!code) {
        unknownLabels.add(label);
        continue;
      }
      departmentCode = code;
      quotaGroup = code;
    }

    const constituency = r["Circonscription"] === "" ? null : r["Circonscription"];

    let inseeCode: string | null = null;
    if (MAYOR_ROLES.has(r["Mandat"]) && constituency && departmentCode) {
      const exception = MUNICIPALITY_EXCEPTIONS[`${departmentCode}|${constituency}`];
      const exact = municipalities.exact.get(`${departmentCode}|${constituency}`) ?? [];
      const normalized = municipalities.normalized.get(`${departmentCode}|${normalizeName(constituency)}`) ?? [];
      if (exception) {
        if (!municipalities.codes.has(exception)) {
          throw new Error(`Code ${exception} de la table de correspondance absent de Municipality (COG 2022).`);
        }
        inseeCode = exception;
        exceptionMatches++;
      } else if (exact.length > 1 || (exact.length === 0 && normalized.length > 1)) {
        throw new Error(`Commune ambiguë dans le COG 2022 : ${constituency} (${label}).`);
      } else if (exact.length === 1) {
        inseeCode = exact[0];
      } else if (normalized.length === 1) {
        inseeCode = normalized[0];
        normalizedMatches++;
      } else {
        unmatchedMunicipalities.push(`${constituency} (${label})`);
      }
    }

    endorsements.push({
      candidateId: candidateIdBySlug.get(slug) as string,
      officialName: `${r["Prénom"]} ${r["Nom"]}`,
      civility: r["Civilité"] === "" ? null : r["Civilité"],
      role: r["Mandat"],
      constituency,
      inseeCode,
      departmentCode,
      quotaGroup,
      publishedAt: parseFrenchDate(r["Date de publication"]),
    });
    countBySlug.set(slug, (countBySlug.get(slug) ?? 0) + 1);
  }

  if (unknownLabels.size > 0) {
    throw new Error(`Libellés de département sans correspondance dans le COG 2022 : ${[...unknownLabels].join(", ")}.`);
  }

  const keys = new Set(
    endorsements.map((e) => JSON.stringify([e.officialName, e.role, e.departmentCode, e.constituency])),
  );
  if (keys.size !== endorsements.length) {
    throw new Error("Doublons sur la clé d'unicité dans le fichier source : format à revérifier.");
  }

  let updated = 0;
  let inserted = 0;
  for (let i = 0; i < endorsements.length; i += BATCH_SIZE) {
    const batch = endorsements.slice(i, i + BATCH_SIZE);
    updated += await updateBatch(election.id, SOURCE.url, batch);
    const created = await prisma.endorsement.createMany({
      data: batch.map((e) => ({ ...e, electionId: election.id, sourceUrl: SOURCE.url })),
      skipDuplicates: true,
    });
    inserted += created.count;
  }

  await prisma.endorsementPublication.upsert({
    where: { electionId_publishedAt: { electionId: election.id, publishedAt: SOURCE.publishedAt } },
    create: {
      electionId: election.id,
      publishedAt: SOURCE.publishedAt,
      sourceUrl: SOURCE.url,
      totalCount: rows.length,
    },
    update: { sourceUrl: SOURCE.url, totalCount: rows.length, collectedAt: new Date() },
  });

  console.log(`Source : ${rows.length} parrainages publiés (EndorsementPublication.totalCount).`);
  console.log(`Retenus (12 candidats) : ${endorsements.length} ; ignorés : ${rows.length - endorsements.length}.`);
  for (const slug of Object.values(CANDIDATE_SLUGS)) {
    console.log(`  ${slug} : ${countBySlug.get(slug) ?? 0}`);
  }
  console.log(`Écriture : ${inserted} insérés, ${updated} mis à jour.`);
  console.log(
    `Communes (COG 2022, ${municipalities.count} en base) : ${normalizedMatches} rattachées après normalisation, ${exceptionMatches} par la table de correspondance, ${unmatchedMunicipalities.length} sans rattachement (inseeCode vide) :`,
  );
  for (const m of unmatchedMunicipalities) {
    console.log(`  ${m}`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
