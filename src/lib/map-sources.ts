// Sources de la carte des parrainages d'un candidat (décisions de Pablo du 11/12/2026, carte MapLibre GL JS).
// Seul endroit où sont écrites l'adresse du fond de carte, ses conditions et la source des positions des communes.

/** Thème de la carte : suit le thème du site (préférence du système, `color-scheme: light dark` dans globals.css). */
export type MapTheme = "light" | "dark";

/**
 * Fond de carte : OpenFreeMap, style Liberty en thème clair (décision de Pablo du 11/12/2026, remplace Positron, trop terne)
 * et Dark en thème sombre (décision de Pablo du 11/12/2026).
 * Instance publique gratuite, sans clé ni inscription, usage commercial autorisé, sans limite de vues ni de requêtes
 * (openfreemap.org, lu le 11/12/2026) ; fournie « en l'état », sans garantie de disponibilité (openfreemap.org/tos).
 * Données OpenStreetMap, schéma OpenMapTiles. Attribution obligatoire : avec MapLibre, elle est ajoutée automatiquement
 * depuis la description des tuiles (« OpenFreeMap © OpenMapTiles Data from OpenStreetMap »).
 */
export const OPENFREEMAP_SOURCE = {
  styleUrls: {
    light: "https://tiles.openfreemap.org/styles/liberty",
    dark: "https://tiles.openfreemap.org/styles/dark",
  },
  /** Pile de polices des nombres des épingles : servie par OpenFreeMap et présente dans les deux styles. */
  labelFont: ["Noto Sans Regular"],
} as const;

/** Licence ouverte 2.0 (Etalab), citée avec les sources IGN dans l'attribution de la carte. */
export const OPEN_LICENCE = {
  label: "Licence ouverte 2.0",
  url: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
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
