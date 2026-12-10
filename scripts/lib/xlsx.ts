// Lecture des feuilles d'un classeur XLSX (fichiers du ministère de l'Intérieur sur data.gouv.fr), sans librairie :
// archive zip (répertoire central, méthodes 0 « stocké » et 8 « deflate » via node:zlib) puis XML des feuilles.
// Seules les valeurs des cellules sont lues (texte partagé, texte en ligne ou valeur brute), comme dans le fichier.
import { inflateRawSync } from "node:zlib";

function readZipEntries(buffer: Buffer): Map<string, Buffer> {
  // Fin du répertoire central : signature 0x06054b50, cherchée depuis la fin (commentaire de 65 535 octets au plus).
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 65535); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Archive XLSX illisible : fin du répertoire central introuvable.");
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = new Map<string, Buffer>();
  for (let n = 0; n < count; n++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error("Archive XLSX illisible : entrée du répertoire central.");
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error(`Archive XLSX illisible : en-tête local de ${name}.`);
    const dataStart = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28);
    const data = buffer.subarray(dataStart, dataStart + compressedSize);
    if (method === 0) entries.set(name, data);
    else if (method === 8) entries.set(name, inflateRawSync(data));
    else throw new Error(`Archive XLSX : méthode de compression ${method} non prise en charge (${name}).`);
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function decodeXml(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, entity: string) => {
    if (entity === "amp") return "&";
    if (entity === "lt") return "<";
    if (entity === "gt") return ">";
    if (entity === "quot") return '"';
    if (entity === "apos") return "'";
    return String.fromCodePoint(entity.startsWith("#x") ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10));
  });
}

function columnIndex(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Lignes d'une feuille (sheetN.xml, N à partir de 1) ; cellules vides = "". */
export function readXlsxSheet(buffer: Buffer, sheet: number): string[][] {
  const entries = readZipEntries(buffer);
  const shared: string[] = [];
  const sharedXml = entries.get("xl/sharedStrings.xml");
  if (sharedXml) {
    for (const [, si] of sharedXml.toString("utf8").matchAll(/<si>([\s\S]*?)<\/si>/g)) {
      shared.push(decodeXml([...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join("")));
    }
  }
  const sheetXml = entries.get(`xl/worksheets/sheet${sheet}.xml`);
  if (!sheetXml) throw new Error(`Feuille ${sheet} absente du classeur.`);
  const rows: string[][] = [];
  for (const [, rowBody] of sheetXml.toString("utf8").matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const [, col, attrs, body] of rowBody.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const value = body?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      const inline = body?.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/)?.[1];
      let text = "";
      if (/\bt="s"/.test(attrs) && value !== undefined) text = shared[Number(value)];
      else if (inline !== undefined) text = decodeXml(inline);
      else if (value !== undefined) text = decodeXml(value);
      const index = columnIndex(col);
      while (row.length < index) row.push("");
      row[index] = text;
    }
    if (row.length > 0) rows.push(row);
  }
  return rows;
}
