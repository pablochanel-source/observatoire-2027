// Génère src/lib/department-map.ts : tracés SVG des 101 départements pour la carte des parrainages d'un candidat.
// Décisions de Pablo du 11/12/2026 (étape 8, cahier-des-charges/etude-parrainages.md §7) :
//   1B fond IGN ADMIN EXPRESS COG CARTO, dernière édition (Licence ouverte 2.0), date de l'édition citée ;
//   2A simplification Douglas-Peucker écrite ici, sans librairie, fichier d'environ 100 à 200 Ko ;
//   3A Lambert-93 (EPSG:2154, reprojection faite par le service de l'IGN) pour la métropole ; encarts d'outre-mer en
//      coordonnées géographiques corrigées de la latitude (x = longitude × cos(latitude moyenne), y = −latitude) ;
//   4A script relançable, tracés écrits dans un fichier TypeScript du dépôt : aucun appel réseau à l'affichage.
// Usage : npx tsx scripts/generate-departments-map.ts
import { writeFileSync } from "node:fs";

const LAYER = "ADMINEXPRESS-COG-CARTO.LATEST:departement";
const WFS = "https://data.geopf.fr/wfs/ows";
// Catalogue de téléchargement de l'IGN : éditions datées d'ADMIN EXPRESS COG CARTO (le service WFS ne date pas sa
// « Dernière édition »). La date retenue est la plus récente des éditions « France entière » au format 4-0, celui des
// attributs servis par le WFS (cleabs, code_insee, nom_officiel…).
const CATALOGUE = "https://data.geopf.fr/telechargement/resource/ADMIN-EXPRESS-COG-CARTO";
// Page data.gouv.fr du jeu de données (API data.gouv.fr, champ page ; licence lov2 : Licence Ouverte / Open Licence 2.0).
const DATASET_PAGE =
  "https://www.data.gouv.fr/datasets/admin-express-admin-express-cog-admin-express-cog-carto-admin-express-cog-carto-pe-admin-express-cog-carto-plus-pe";
const OUTPUT = "src/lib/department-map.ts";

const OVERSEAS = ["971", "972", "973", "974", "976"] as const;
/** Largeur du cadre de la métropole, en unités SVG ; tolérances en unités SVG. */
const METRO_WIDTH = 1000;
const INSET_SIZE = 100;
const TOLERANCE = 0.6;
/** Anneaux plus petits que cette aire (unités SVG²) retirés : îlots invisibles à l'écran. */
const MIN_RING_AREA = 1.5;

type Point = [number, number];
type Ring = Point[];
type Feature = { properties: { code_insee: string; nom_officiel: string }; geometry: { type: string; coordinates: unknown } };

async function getFeatures(srs: string): Promise<Feature[]> {
  const url = `${WFS}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=${LAYER}&OUTPUTFORMAT=application/json&SRSNAME=${srs}&COUNT=200`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`WFS IGN : HTTP ${response.status} pour ${srs}`);
  const json = (await response.json()) as { features: Feature[] };
  if (json.features.length !== 101) throw new Error(`WFS IGN : ${json.features.length} départements au lieu de 101 (${srs})`);
  return json.features;
}

async function getEditionDate(): Promise<string> {
  const dates: string[] = [];
  for (let page = 1; ; page += 1) {
    const response = await fetch(`${CATALOGUE}?page=${page}`);
    if (!response.ok) throw new Error(`Catalogue IGN : HTTP ${response.status}`);
    const xml = await response.text();
    const titles = [...xml.matchAll(/<entry>[\s\S]*?<title>([^<]+)<\/title>/g)].map((m) => m[1]);
    if (titles.length === 0) break;
    for (const title of titles) {
      const match = /^ADMIN-EXPRESS-COG-CARTO_4-0__\w+_\w+_FRA_(\d{4}-\d{2}-\d{2})$/.exec(title);
      if (match) dates.push(match[1]);
    }
    const pageCount = Number(/gpf_dl:pagecount="(\d+)"/.exec(xml)?.[1] ?? "0");
    if (page >= pageCount) break;
  }
  if (dates.length === 0) throw new Error("Catalogue IGN : aucune édition 4-0 France entière trouvée.");
  return dates.sort().at(-1) as string;
}

function polygons(geometry: Feature["geometry"]): Ring[][] {
  if (geometry.type === "Polygon") return [geometry.coordinates as Ring[]];
  if (geometry.type === "MultiPolygon") return geometry.coordinates as Ring[][];
  throw new Error(`Géométrie inattendue : ${geometry.type}`);
}

/** Douglas-Peucker itératif sur un anneau fermé (premier point = dernier point). */
function simplify(ring: Ring, tolerance: number): Ring {
  if (ring.length <= 4) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = 1;
  keep[ring.length - 1] = 1;
  // Anneau fermé : on coupe au point le plus éloigné du premier pour que les deux moitiés aient une corde non nulle.
  let far = 1;
  let farDist = -1;
  for (let i = 1; i < ring.length - 1; i += 1) {
    const d = (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2;
    if (d > farDist) {
      farDist = d;
      far = i;
    }
  }
  keep[far] = 1;
  const stack: [number, number][] = [
    [0, far],
    [far, ring.length - 1],
  ];
  while (stack.length > 0) {
    const [a, b] = stack.pop() as [number, number];
    const [ax, ay] = ring[a];
    const [bx, by] = ring[b];
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy);
    let index = -1;
    let max = tolerance;
    for (let i = a + 1; i < b; i += 1) {
      const [px, py] = ring[i];
      const d = length === 0 ? Math.hypot(px - ax, py - ay) : Math.abs(dy * px - dx * py + bx * ay - by * ax) / length;
      if (d > max) {
        max = d;
        index = i;
      }
    }
    if (index !== -1) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return ring.filter((_, i) => keep[i] === 1);
}

function area(ring: Ring): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i += 1) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(sum) / 2;
}

/** Tracé SVG (coordonnées déjà dans le cadre), un « M … Z » par anneau, points entiers sans doublon. */
function pathOf(rings: Ring[]): string {
  const parts: string[] = [];
  for (const ring of rings) {
    const simplified = simplify(ring, TOLERANCE);
    if (simplified.length < 4 || area(simplified) < MIN_RING_AREA) continue;
    const points: string[] = [];
    let previous = "";
    for (const [x, y] of simplified.slice(0, -1)) {
      const point = `${Math.round(x)} ${Math.round(y)}`;
      if (point !== previous) points.push(point);
      previous = point;
    }
    if (points.length >= 3) parts.push(`M${points.join("L")}Z`);
  }
  if (parts.length === 0) throw new Error("Département sans tracé après simplification.");
  return parts.join("");
}

function bounds(rings: Ring[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ring of rings) {
    for (const [x, y] of ring) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return { minX, minY, maxX, maxY };
}

async function main(): Promise<void> {
  const [lambert, geographic, edition] = await Promise.all([getFeatures("EPSG:2154"), getFeatures("EPSG:4326"), getEditionDate()]);

  // Métropole (96 départements, 2A et 2B compris), Lambert-93 en mètres → cadre de METRO_WIDTH unités, y vers le bas.
  const metroFeatures = lambert.filter((f) => !f.properties.code_insee.startsWith("97"));
  if (metroFeatures.length !== 96) throw new Error(`${metroFeatures.length} départements métropolitains au lieu de 96`);
  const metroRings = metroFeatures.flatMap((f) => polygons(f.geometry).flat());
  const mb = bounds(metroRings);
  const scale = METRO_WIDTH / (mb.maxX - mb.minX);
  const metroHeight = Math.ceil((mb.maxY - mb.minY) * scale);
  const toMetro = (ring: Ring): Ring => ring.map(([x, y]) => [(x - mb.minX) * scale, (mb.maxY - y) * scale]);
  const metro = metroFeatures
    .map((f) => ({ code: f.properties.code_insee, d: pathOf(polygons(f.geometry).flat().map(toMetro)) }))
    .sort((a, b) => a.code.localeCompare(b.code));

  // Outre-mer : un encart par département, longitude × cos(latitude moyenne), mis à l'échelle de INSET_SIZE.
  const insets = OVERSEAS.map((code) => {
    const feature = geographic.find((f) => f.properties.code_insee === code);
    if (!feature) throw new Error(`Département ${code} absent du fond de carte`);
    const rings = polygons(feature.geometry).flat();
    const raw = bounds(rings);
    if (Math.abs(raw.minX) > 180 || Math.abs(raw.minY) > 90) throw new Error(`Coordonnées géographiques inattendues pour ${code}`);
    const k = Math.cos((((raw.minY + raw.maxY) / 2) * Math.PI) / 180);
    const corrected = rings.map((ring): Ring => ring.map(([lon, lat]) => [lon * k, -lat]));
    const b = bounds(corrected);
    const s = INSET_SIZE / Math.max(b.maxX - b.minX, b.maxY - b.minY);
    const width = Math.ceil((b.maxX - b.minX) * s);
    const height = Math.ceil((b.maxY - b.minY) * s);
    const d = pathOf(corrected.map((ring) => ring.map(([x, y]): Point => [(x - b.minX) * s, (y - b.minY) * s])));
    return { code, viewBox: `0 0 ${width} ${height}`, d };
  });

  const content = `// Fichier généré par scripts/generate-departments-map.ts : ne pas modifier à la main, relancer le script.
// Source : IGN, ADMIN EXPRESS COG CARTO, dernière édition (${edition}), Licence ouverte 2.0, couche ${LAYER} du service WFS
// ${WFS}. Métropole en Lambert-93 ; outre-mer en coordonnées géographiques corrigées de la latitude, chaque encart à sa
// propre échelle. Tracés simplifiés (Douglas-Peucker, tolérance ${TOLERANCE} unité pour une métropole de ${METRO_WIDTH} unités de large).

export const DEPARTMENT_MAP_SOURCE = {
  label: "IGN, ADMIN EXPRESS COG CARTO",
  license: "Licence ouverte 2.0",
  edition: "${edition}",
  url: "${DATASET_PAGE}",
} as const;

export const METRO_VIEWBOX = "0 0 ${METRO_WIDTH} ${metroHeight}";

/** Départements de métropole (2A et 2B compris), par code INSEE. */
export const METRO_PATHS: readonly { code: string; d: string }[] = ${JSON.stringify(metro, null, 0).replaceAll("},{", "},\n  {").replace("[{", "[\n  {").replace("}]", "},\n]")};

/** Départements d'outre-mer présents dans le fond de carte (encarts). */
export const OVERSEAS_INSETS: readonly { code: string; viewBox: string; d: string }[] = ${JSON.stringify(insets, null, 0).replaceAll("},{", "},\n  {").replace("[{", "[\n  {").replace("}]", "},\n]")};
`;
  writeFileSync(OUTPUT, content);
  console.log(`Édition ${edition} ; ${metro.length} départements métropolitains, ${insets.length} encarts ; ${OUTPUT} : ${(Buffer.byteLength(content) / 1024).toFixed(0)} Ko`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
