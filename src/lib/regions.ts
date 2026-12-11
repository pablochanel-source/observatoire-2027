// Régions (découpage de 2016) et leurs départements, pour le périmètre de l'export Excel des parrainages
// (décision de Pablo du 11/12/2026). Source : INSEE, Code officiel géographique 2022, colonnes REG et LIBELLE de
//   https://www.insee.fr/fr/statistiques/fichier/6051727/region_2022.csv (18 régions)
//   https://www.insee.fr/fr/statistiques/fichier/6051727/departement_2022.csv (colonne REG des 101 départements)
// Ordre : celui du fichier des régions (codes INSEE croissants).

export type Region = { code: string; label: string; departments: readonly string[] };

export const REGIONS_2022: readonly Region[] = [
  { code: "01", label: "Guadeloupe", departments: ["971"] },
  { code: "02", label: "Martinique", departments: ["972"] },
  { code: "03", label: "Guyane", departments: ["973"] },
  { code: "04", label: "La Réunion", departments: ["974"] },
  { code: "06", label: "Mayotte", departments: ["976"] },
  { code: "11", label: "Île-de-France", departments: ["75", "77", "78", "91", "92", "93", "94", "95"] },
  { code: "24", label: "Centre-Val de Loire", departments: ["18", "28", "36", "37", "41", "45"] },
  { code: "27", label: "Bourgogne-Franche-Comté", departments: ["21", "25", "39", "58", "70", "71", "89", "90"] },
  { code: "28", label: "Normandie", departments: ["14", "27", "50", "61", "76"] },
  { code: "32", label: "Hauts-de-France", departments: ["02", "59", "60", "62", "80"] },
  { code: "44", label: "Grand Est", departments: ["08", "10", "51", "52", "54", "55", "57", "67", "68", "88"] },
  { code: "52", label: "Pays de la Loire", departments: ["44", "49", "53", "72", "85"] },
  { code: "53", label: "Bretagne", departments: ["22", "29", "35", "56"] },
  { code: "75", label: "Nouvelle-Aquitaine", departments: ["16", "17", "19", "23", "24", "33", "40", "47", "64", "79", "86", "87"] },
  { code: "76", label: "Occitanie", departments: ["09", "11", "12", "30", "31", "32", "34", "46", "48", "65", "66", "81", "82"] },
  { code: "84", label: "Auvergne-Rhône-Alpes", departments: ["01", "03", "07", "15", "26", "38", "42", "43", "63", "69", "73", "74"] },
  { code: "93", label: "Provence-Alpes-Côte d'Azur", departments: ["04", "05", "06", "13", "83", "84"] },
  { code: "94", label: "Corse", departments: ["2A", "2B"] },
];
