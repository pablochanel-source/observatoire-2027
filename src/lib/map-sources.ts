// Sources de la carte des parrainages d'un candidat (décisions de Pablo du 11/12/2026, carte MapLibre GL JS).
// Seul endroit où sont écrites l'adresse du fond de carte, ses conditions et la source des positions des communes.

/**
 * Fond de carte : Plan IGN en tuiles vectorielles de la Géoplateforme (style « standard », couleurs atténuées à l'affichage).
 * Licence ouverte 2.0 (page data.gouv.fr du jeu « Plan IGN ») ; service TMS sans clé, exclu de la limitation par adresse IP
 * (cartes.gouv.fr, « Limites d'usage » : « à l'exception notable de l'API « Diffusion d'images tuilées WMTS » et son pendant
 * « Diffusion de tuiles vectorielles TMS » »). Produit mis à jour chaque mois depuis la BD TOPO (page data.gouv.fr).
 * Aucun style sombre officiel : le mode sombre est une transformation des couleurs du style standard, faite à l'affichage.
 */
export const PLAN_IGN_SOURCE = {
  styleUrl: "https://data.geopf.fr/annexes/ressources/vectorTiles/styles/PLAN.IGN/standard.json",
  label: "IGN, Plan IGN (Géoplateforme)",
  license: "Licence ouverte 2.0",
  licenseUrl: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
  url: "https://www.data.gouv.fr/datasets/plan-ign",
  update: "mis à jour chaque mois",
} as const;

/**
 * Position des communes (épingles) : chef-lieu de commune (mairie) d'IGN ADMIN EXPRESS COG, édition 2022, même Code
 * officiel géographique que les communes des parrainages 2022 (Municipality, COG INSEE 2022). Remplit
 * Municipality.latitude et Municipality.longitude (scripts/import-positions-communes-2022.ts).
 */
export const COMMUNE_POSITIONS_SOURCE = {
  label: "IGN, ADMIN EXPRESS COG 2022, chef-lieu de commune (mairie)",
  license: "Licence ouverte 2.0",
  /** Date de l'édition au catalogue de téléchargement de l'IGN (ADMIN-EXPRESS-COG_3-1__SHP_WGS84G_FRA_2022-04-15) */
  edition: "2022-04-15",
  wfs: "https://data.geopf.fr/wfs/ows",
  chefLieuLayer: "ADMINEXPRESS-COG.2022:chef_lieu_commune",
  communeLayer: "ADMINEXPRESS-COG.2022:commune",
  catalogue: "https://data.geopf.fr/telechargement/resource/ADMIN-EXPRESS-COG",
  url: "https://www.data.gouv.fr/datasets/admin-express-admin-express-cog-admin-express-cog-carto-admin-express-cog-carto-pe-admin-express-cog-carto-plus-pe",
} as const;
