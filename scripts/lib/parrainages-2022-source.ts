// Source des parrainages 2022 (Conseil constitutionnel, data.gouv.fr) : constantes et lecture du fichier.
// Partagé par scripts/import-parrainages-2022.ts et scripts/controle-parrainages-2022.ts.

// Jeu de données data.gouv.fr du Conseil constitutionnel, publication du 07/03/2022 (cumulative).
export const SOURCE = {
  url: "https://static.data.gouv.fr/resources/parrainages-des-candidats-a-lelection-presidentielle-francaise-de-2022/20220307-183308/parrainagestotal.csv",
  publishedAt: new Date("2022-03-07T00:00:00Z"),
} as const;

export const EXPECTED_HEADER = [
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
export const CANDIDATE_SLUGS: Record<string, string> = {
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

export type Row = Record<string, string>;

/** CSV `;` avec champs éventuellement entre guillemets (guillemets doublés à l'intérieur), fins de ligne LF ou CRLF. */
export function parseSemicolonCsv(text: string): string[][] {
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

export async function downloadText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Téléchargement impossible (${response.status}) : ${url}`);
  }
  return response.text();
}

/** Télécharge la publication du 07/03/2022 et la renvoie ligne par ligne ; arrêt si l'en-tête ou le nombre de colonnes change. */
export async function loadSourceRows(): Promise<Row[]> {
  const records = parseSemicolonCsv(await downloadText(SOURCE.url));
  const header = records[0];
  if (header.join(";") !== EXPECTED_HEADER.join(";")) {
    throw new Error(`En-tête inattendu : ${header.join(";")}`);
  }
  return records.slice(1).map((cells, i) => {
    if (cells.length !== header.length) {
      throw new Error(`Ligne ${i + 2} : ${cells.length} colonnes au lieu de ${header.length}.`);
    }
    return Object.fromEntries(header.map((name, j) => [name, cells[j]]));
  });
}
