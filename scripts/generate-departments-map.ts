// Génère les contours des 101 départements pour la carte MapLibre des parrainages d'un candidat :
//   public/carte/departements.geojson (WGS84, propriétés code et nom) et src/lib/department-contours.ts (source et édition).
// Décisions de Pablo du 11/12/2026 : fond IGN ADMIN EXPRESS COG CARTO, dernière édition (Licence ouverte 2.0), date de l'édition
// citée (option A : catalogue de téléchargement de l'IGN) ; GeoJSON WGS84 servi en fichier statique (choix 3), aucun appel
// réseau à l'affichage hors tuiles du fond. Simplification Douglas-Peucker écrite ici, sans librairie.
// Usage : npx tsx scripts/generate-departments-map.ts
import { mkdirSync, writeFileSync } from "node:fs";

const LAYER = "ADMINEXPRESS-COG-CARTO.LATEST:departement";
const WFS = "https://data.geopf.fr/wfs/ows";
// Catalogue de téléchargement de l'IGN : éditions datées d'ADMIN EXPRESS COG CARTO (le service WFS ne date pas sa
// « Dernière édition »). La date retenue est la plus récente des éditions « France entière » au format 4-0, celui des
// attributs servis par le WFS (cleabs, code_insee, nom_officiel…).
const CATALOGUE = "https://data.geopf.fr/telechargement/resource/ADMIN-EXPRESS-COG-CARTO";
// Page data.gouv.fr du jeu de données (API data.gouv.fr, champ page ; licence lov2 : Licence Ouverte / Open Licence 2.0).
const DATASET_PAGE =
  "https://www.data.gouv.fr/datasets/admin-express-admin-express-cog-admin-express-cog-carto-admin-express-cog-carto-pe-admin-express-cog-carto-plus-pe";
const GEOJSON_PUBLIC_PATH = "/carte/departements.geojson";
const GEOJSON_OUTPUT = `public${GEOJSON_PUBLIC_PATH}`;
const SOURCE_OUTPUT = "src/lib/department-contours.ts";

/** Tolérance de simplification en degrés (environ 500 m) et arrondi des coordonnées (4 décimales, environ 10 m). */
const TOLERANCE = 0.005;
const DECIMALS = 4;
/** Anneaux plus petits que cette aire (degrés²) retirés : îlots invisibles aux zooms de la carte. */
const MIN_RING_AREA = 0.00002;

type Point = [number, number];
type Ring = Point[];
type Feature = { properties: { code_insee: string; nom_officiel: string }; geometry: { type: string; coordinates: unknown } };

async function getFeatures(): Promise<Feature[]> {
  const url = `${WFS}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=${LAYER}&OUTPUTFORMAT=application/json&SRSNAME=EPSG:4326&COUNT=200`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`WFS IGN : HTTP ${response.status}`);
  const json = (await response.json()) as { features: Feature[] };
  if (json.features.length !== 101) throw new Error(`WFS IGN : ${json.features.length} départements au lieu de 101`);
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

const factor = 10 ** DECIMALS;
const round = (value: number) => Math.round(value * factor) / factor;

/** Anneau simplifié, arrondi et sans point répété ; null s'il devient trop petit. */
function cleanRing(ring: Ring): Ring | null {
  const simplified = simplify(ring, TOLERANCE);
  const points: Ring = [];
  for (const [x, y] of simplified) {
    const point: Point = [round(x), round(y)];
    const last = points.at(-1);
    if (!last || last[0] !== point[0] || last[1] !== point[1]) points.push(point);
  }
  if (points.length < 4 || area(points) < MIN_RING_AREA) return null;
  return points;
}

async function main(): Promise<void> {
  const [features, edition] = await Promise.all([getFeatures(), getEditionDate()]);

  const output = features
    .map((feature) => {
      const code = feature.properties.code_insee;
      const multi: Ring[][] = [];
      for (const polygon of polygons(feature.geometry)) {
        const outer = cleanRing(polygon[0]);
        if (outer === null) continue;
        const holes = polygon.slice(1).map(cleanRing).filter((ring): ring is Ring => ring !== null);
        multi.push([outer, ...holes]);
      }
      if (multi.length === 0) throw new Error(`Département ${code} sans contour après simplification.`);
      return {
        type: "Feature" as const,
        properties: { code, nom: feature.properties.nom_officiel },
        geometry: { type: "MultiPolygon" as const, coordinates: multi },
      };
    })
    .sort((a, b) => a.properties.code.localeCompare(b.properties.code));

  const geojson = JSON.stringify({ type: "FeatureCollection", features: output });
  mkdirSync("public/carte", { recursive: true });
  writeFileSync(GEOJSON_OUTPUT, geojson);

  const source = `// Fichier généré par scripts/generate-departments-map.ts : ne pas modifier à la main, relancer le script.
// Contours des départements de ${GEOJSON_OUTPUT} : couche ${LAYER} du service WFS ${WFS},
// en WGS84, simplifiés (Douglas-Peucker, tolérance ${TOLERANCE}°, coordonnées arrondies à ${DECIMALS} décimales).

export const DEPARTMENT_CONTOURS = {
  label: "IGN, ADMIN EXPRESS COG CARTO",
  license: "Licence ouverte 2.0",
  /** Dernière édition au catalogue de téléchargement de l'IGN (option A du 11/12/2026) */
  edition: "${edition}",
  url: "${DATASET_PAGE}",
  /** Adresse du GeoJSON servi par l'application */
  file: "${GEOJSON_PUBLIC_PATH}",
} as const;
`;
  writeFileSync(SOURCE_OUTPUT, source);
  console.log(`Édition ${edition} ; ${output.length} départements ; ${GEOJSON_OUTPUT} : ${(Buffer.byteLength(geojson) / 1024).toFixed(0)} Ko`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
