// Regroupement des mandats des parrainages pour la répartition par mandat (page de parrainages d'un candidat).
// Décision de Pablo du 10/12/2026 (étape 7 du plan parrainages, choix 5B) : libellés de la source (colonne « Mandat »,
// accordés en genre) regroupés au masculin, par une table explicite, sans rapprochement approximatif.
// Les 28 libellés ci-dessous sont ceux présents en base pour les 12 candidats de 2022 (publication du 07/03/2022).

const ROLE_GROUPS: Readonly<Record<string, string>> = {
  Maire: "Maire",
  "Maire délégué d'une commune associée ou d'une commune déléguée":
    "Maire délégué d'une commune associée ou d'une commune déléguée",
  "Maire déléguée d'une commune associée ou d'une commune déléguée":
    "Maire délégué d'une commune associée ou d'une commune déléguée",
  "Maire d'arrondissement": "Maire d'arrondissement",
  "Conseiller départemental": "Conseiller départemental",
  "Conseillère départementale": "Conseiller départemental",
  "Conseiller régional": "Conseiller régional",
  "Conseillère régionale": "Conseiller régional",
  Député: "Député",
  Députée: "Député",
  Sénateur: "Sénateur",
  Sénatrice: "Sénateur",
  "Conseiller de Paris": "Conseiller de Paris",
  "Conseillère de Paris": "Conseiller de Paris",
  "Conseiller métropolitain de Lyon": "Conseiller métropolitain de Lyon",
  "Conseillère métropolitaine de Lyon": "Conseiller métropolitain de Lyon",
  "Président d'un EPCI à fiscalité propre": "Président d'un EPCI à fiscalité propre",
  "Présidente d'un EPCI à fiscalité propre": "Président d'un EPCI à fiscalité propre",
  "Président du conseil consulaire": "Président du conseil consulaire",
  "Présidente du conseil consulaire": "Président du conseil consulaire",
  "Conseiller à l'Assemblée des Français de l'étranger": "Conseiller à l'Assemblée des Français de l'étranger",
  "Conseillère à l'Assemblée des Français de l'étranger": "Conseiller à l'Assemblée des Français de l'étranger",
  "Représentant français au Parlement européen": "Représentant français au Parlement européen",
  "Représentante française au Parlement européen": "Représentant français au Parlement européen",
  "Membre de l'Assemblée de Corse": "Membre de l'Assemblée de Corse",
  "Membre d'une assemblée d'une collectivité territoriale d'outre-mer à statut particulier":
    "Membre d'une assemblée d'une collectivité territoriale d'outre-mer à statut particulier",
  "Président de la Polynésie française": "Président de la Polynésie française",
  "Président du gouvernement de la Nouvelle-Calédonie": "Président du gouvernement de la Nouvelle-Calédonie",
};

/** Groupe (au masculin) d'un libellé de mandat de la source ; erreur si le libellé est absent de la table. */
export function roleGroup(role: string): string {
  const group = ROLE_GROUPS[role];
  if (group === undefined) {
    throw new Error(`Mandat absent de la table de regroupement (src/lib/endorsement-roles.ts) : ${role}`);
  }
  return group;
}
