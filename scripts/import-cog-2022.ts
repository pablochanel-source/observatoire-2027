// Import du Code officiel géographique (COG) INSEE 2022 dans Municipality.
// Champs remplis : inseeCode, name, departmentCode, sourceUrl, publishedAt (postalCodes laissé vide).
// Relançable : upsert sur inseeCode (INSERT … ON CONFLICT).
// Usage : npx tsx scripts/import-cog-2022.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

// Page source : https://www.insee.fr/fr/information/6051727 (COG au 1er janvier 2022).
const SOURCES = {
  communes: {
    url: "https://www.insee.fr/fr/statistiques/fichier/6051727/commune_2022.csv",
    // Dernière mise à jour du fichier Communes indiquée sur la page INSEE : 29 juin 2022.
    publishedAt: new Date("2022-06-29T00:00:00Z"),
  },
  comer: {
    url: "https://www.insee.fr/fr/statistiques/fichier/6051727/com_comer_2022.csv",
    // « Dernière mise à jour le : 17/05/2022 » sur la page INSEE ; aucune modification ultérieure signalée pour ce fichier.
    publishedAt: new Date("2022-05-17T00:00:00Z"),
  },
} as const;

/**
 * Collectivités d'outre-mer retenues dans com_comer_2022.csv (lignes de nature COM) :
 * Saint-Pierre-et-Miquelon, Saint-Barthélemy, Saint-Martin, Polynésie française, Nouvelle-Calédonie.
 */
const COMER_CODES = new Set(["975", "977", "978", "987", "988"]);

const BATCH_SIZE = 1000;

type Row = Record<string, string>;

type MunicipalityInput = {
  inseeCode: string;
  name: string;
  departmentCode: string;
  sourceUrl: string;
  publishedAt: Date;
};

/** CSV INSEE : séparateur virgule, sans guillemets (vérifié), fins de ligne CRLF. */
function parseCsv(text: string): Row[] {
  if (text.includes('"')) {
    throw new Error("Guillemets inattendus dans le fichier INSEE : format à revérifier.");
  }
  const lines = text.split(/\r?\n/).filter((line) => line.length > 0);
  const header = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    if (cells.length !== header.length) {
      throw new Error(`Ligne mal formée (${cells.length} colonnes au lieu de ${header.length}) : ${line}`);
    }
    return Object.fromEntries(header.map((name, i) => [name, cells[i]]));
  });
}

async function download(url: string): Promise<Row[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Téléchargement impossible (${response.status}) : ${url}`);
  }
  return parseCsv(await response.text());
}

async function upsertBatch(batch: MunicipalityInput[]): Promise<number> {
  return prisma.$executeRaw`
    INSERT INTO "Municipality" ("inseeCode", "name", "departmentCode", "postalCodes", "sourceUrl", "publishedAt")
    SELECT code, name, dep, '{}'::text[], url, pub
    FROM unnest(
      ${batch.map((m) => m.inseeCode)}::text[],
      ${batch.map((m) => m.name)}::text[],
      ${batch.map((m) => m.departmentCode)}::text[],
      ${batch.map((m) => m.sourceUrl)}::text[],
      ${batch.map((m) => m.publishedAt)}::timestamp(3)[]
    ) AS t(code, name, dep, url, pub)
    ON CONFLICT ("inseeCode") DO UPDATE SET
      "name" = EXCLUDED."name",
      "departmentCode" = EXCLUDED."departmentCode",
      "sourceUrl" = EXCLUDED."sourceUrl",
      "publishedAt" = EXCLUDED."publishedAt",
      "collectedAt" = CURRENT_TIMESTAMP`;
}

async function main() {
  const communes = (await download(SOURCES.communes.url))
    .filter((r) => r.TYPECOM === "COM")
    .map<MunicipalityInput>((r) => ({
      inseeCode: r.COM,
      name: r.LIBELLE,
      departmentCode: r.DEP,
      sourceUrl: SOURCES.communes.url,
      publishedAt: SOURCES.communes.publishedAt,
    }));

  const comer = (await download(SOURCES.comer.url))
    .filter((r) => COMER_CODES.has(r.COMER) && r.NATURE_ZONAGE === "COM")
    .map<MunicipalityInput>((r) => ({
      inseeCode: r.COM_COMER,
      name: r.LIBELLE,
      departmentCode: r.COMER,
      sourceUrl: SOURCES.comer.url,
      publishedAt: SOURCES.comer.publishedAt,
    }));

  const all = [...communes, ...comer];
  if (new Set(all.map((m) => m.inseeCode)).size !== all.length) {
    throw new Error("Codes INSEE en double dans les fichiers source.");
  }

  let written = 0;
  for (let i = 0; i < all.length; i += BATCH_SIZE) {
    written += await upsertBatch(all.slice(i, i + BATCH_SIZE));
  }

  console.log(
    `COG 2022 : ${communes.length} communes (TYPECOM = COM) + ${comer.length} communes de collectivités d'outre-mer (975, 977, 978, 987, 988) ; ${written} lignes écrites.`,
  );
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
