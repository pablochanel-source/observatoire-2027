// Remplit Municipality.latitude et Municipality.longitude : position du chef-lieu (mairie) de chaque commune, d'après
// IGN ADMIN EXPRESS COG 2022 (service WFS de la Géoplateforme), source dans src/lib/map-sources.ts.
// Décision de Pablo du 11/12/2026 (carte MapLibre, choix 4). Relançable : chaque passage réécrit les positions trouvées.
// Communes du COG INSEE 2022 introuvables dans le fond IGN (collectivités d'outre-mer surtout) : listées, laissées sans position.
// Usage : npx tsx --env-file=.env scripts/import-positions-communes-2022.ts
import prisma from "../src/lib/db";
import { COMMUNE_POSITIONS_SOURCE as SOURCE } from "../src/lib/map-sources";

const PAGE = 5000;

type Feature<P> = { properties: P; geometry: { type: string; coordinates: unknown } | null };

async function getAll<P>(layer: string, extra: string): Promise<Feature<P>[]> {
  const features: Feature<P>[] = [];
  for (let start = 0; ; start += PAGE) {
    const url =
      `${SOURCE.wfs}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=${layer}&OUTPUTFORMAT=application/json` +
      `&SORTBY=id&COUNT=${PAGE}&STARTINDEX=${start}${extra}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`WFS IGN : HTTP ${response.status} (${layer}, départ ${start})`);
    const json = (await response.json()) as { features: Feature<P>[]; numberMatched: number };
    features.push(...json.features);
    if (json.features.length < PAGE) {
      if (features.length !== json.numberMatched) {
        throw new Error(`WFS IGN : ${features.length} objets lus au lieu de ${json.numberMatched} (${layer})`);
      }
      return features;
    }
  }
}

/** Vérifie que l'édition citée dans src/lib/map-sources.ts figure au catalogue de téléchargement de l'IGN. */
async function checkEdition(): Promise<void> {
  const expected = `ADMIN-EXPRESS-COG_3-1__SHP_WGS84G_FRA_${SOURCE.edition}`;
  for (let page = 1; ; page += 1) {
    const response = await fetch(`${SOURCE.catalogue}?page=${page}`);
    if (!response.ok) throw new Error(`Catalogue IGN : HTTP ${response.status}`);
    const xml = await response.text();
    if (xml.includes(`<title>${expected}</title>`)) return;
    const pageCount = Number(/gpf_dl:pagecount="(\d+)"/.exec(xml)?.[1] ?? "0");
    if (page >= pageCount) throw new Error(`Catalogue IGN : édition ${expected} introuvable`);
  }
}

async function main(): Promise<void> {
  await checkEdition();
  const [communes, chefsLieux] = await Promise.all([
    getAll<{ id: string; insee_com: string }>(SOURCE.communeLayer, "&PROPERTYNAME=id,insee_com"),
    getAll<{ id_com: string }>(SOURCE.chefLieuLayer, "&SRSNAME=EPSG:4326"),
  ]);

  const inseeById = new Map(communes.map((c) => [c.properties.id, c.properties.insee_com]));
  const positions = new Map<string, [number, number]>();
  for (const feature of chefsLieux) {
    const insee = inseeById.get(feature.properties.id_com);
    if (insee === undefined) throw new Error(`Chef-lieu sans commune : ${feature.properties.id_com}`);
    if (feature.geometry?.type !== "Point") throw new Error(`Chef-lieu de ${insee} : géométrie ${feature.geometry?.type}`);
    const [lon, lat] = feature.geometry.coordinates as [number, number];
    // Axe EPSG:4326 du WFS rendu en (longitude, latitude) : contrôle sur l'étendue de la France et de l'outre-mer.
    if (Math.abs(lon) > 180 || Math.abs(lat) > 90 || lat < -30) throw new Error(`Position inattendue pour ${insee} : ${lon}, ${lat}`);
    if (positions.has(insee)) throw new Error(`Deux chefs-lieux pour la commune ${insee}`);
    positions.set(insee, [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6]);
  }

  const municipalities = await prisma.municipality.findMany({ select: { inseeCode: true, name: true }, orderBy: { inseeCode: "asc" } });
  const found = municipalities.filter((m) => positions.has(m.inseeCode));
  const missing = municipalities.filter((m) => !positions.has(m.inseeCode));
  const known = new Set(municipalities.map((m) => m.inseeCode));
  const unknown = [...positions.keys()].filter((code) => !known.has(code));

  const codes = found.map((m) => m.inseeCode);
  const lats = codes.map((code) => (positions.get(code) as [number, number])[0]);
  const lons = codes.map((code) => (positions.get(code) as [number, number])[1]);
  const updated = await prisma.$executeRaw`
    UPDATE "Municipality" AS m SET "latitude" = v.lat, "longitude" = v.lon
    FROM unnest(${codes}::text[], ${lats}::float8[], ${lons}::float8[]) AS v(code, lat, lon)
    WHERE m."inseeCode" = v.code`;

  console.log(`Édition ${SOURCE.edition} : ${communes.length} communes, ${chefsLieux.length} chefs-lieux.`);
  console.log(`Municipality : ${municipalities.length} communes, ${updated} positions écrites, ${missing.length} sans position.`);
  console.log(`Sans position : ${missing.map((m) => `${m.inseeCode} ${m.name}`).join(" ; ")}`);
  console.log(`Chefs-lieux IGN absents de Municipality : ${unknown.length === 0 ? "aucun" : unknown.join(", ")}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
