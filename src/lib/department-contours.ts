// Fichier généré par scripts/generate-departments-map.ts : ne pas modifier à la main, relancer le script.
// Contours des départements de public/carte/departements.geojson : couche ADMINEXPRESS-COG-CARTO.LATEST:departement du service WFS https://data.geopf.fr/wfs/ows,
// en WGS84, simplifiés (Douglas-Peucker, tolérance 0.005°, coordonnées arrondies à 4 décimales).

export const DEPARTMENT_CONTOURS = {
  label: "IGN, ADMIN EXPRESS COG CARTO",
  license: "Licence ouverte 2.0",
  /** Dernière édition au catalogue de téléchargement de l'IGN (option A du 11/12/2026) */
  edition: "2026-01-01",
  url: "https://www.data.gouv.fr/datasets/admin-express-admin-express-cog-admin-express-cog-carto-admin-express-cog-carto-pe-admin-express-cog-carto-plus-pe",
  /** Adresse du GeoJSON servi par l'application */
  file: "/carte/departements.geojson",
} as const;
