# Étude : pedigree des candidats et financement des campagnes (17 déc. 2026, sans code ; décisions de Pablo au §6)

> Étude sans code demandée par Pablo le 17/12/2026 (« module suivant : le pedigree des candidats avec financement des campagnes et tout »). Rien n'est construit avant ses décisions, posées une par une. Déjà acquis : tables `AssetDeclaration`, `Conviction`, `CampaignFinance` (09/12/2026, vides) ; condamnations = saisie manuelle, avis d'avocat avant ouverture (`evolutions-v2.md` §4) ; financement 2027 publié seulement après l'élection ; sources et crédits regroupés sur `/[election]/sources` (14/12/2026).

## 1. Ce que contient la fiche « pedigree »

Une fiche par personne, ouverte depuis la photo ou le nom du candidat, en cinq blocs :

| Bloc | Contenu | Source officielle | Disponible quand |
|---|---|---|---|
| **Identité** | Date et lieu de naissance, formation (diplômes, grandes écoles), profession avant la politique | Déclaration d'intérêts et d'activités (HATVP) ; Assemblée nationale, Sénat, Parlement européen (fiches officielles) ; Wikidata comme point de départ (§3) | Dès maintenant |
| **Parcours** | Mandats électifs (municipal, départemental, régional, député, sénateur, député européen) et fonctions gouvernementales, avec dates de début et de fin ; fonctions à la tête d'un parti | RNE (élus en cours, data.gouv.fr) ; JO (décrets de nomination au Gouvernement, Légifrance) ; sites des assemblées ; site officiel du parti | Dès maintenant |
| **Candidatures passées** | Présidentielles précédentes et score national du 1er tour (ex. « 4e candidature ») | Conseil constitutionnel (résultats proclamés) ; ministère de l'Intérieur sur data.gouv.fr | Dès maintenant (2017, 2022) |
| **Patrimoine et intérêts** | Déclaration de situation patrimoniale et déclaration d'intérêts et d'activités : chiffres clés et lien vers le document | HATVP | 2022 : publiées le 8/03/2022 ; 2027 : au moins 15 jours avant le 1er tour, soit au plus tard le 3/04/2027 ; avant cela, déclarations liées aux mandats en cours (§4) |
| **Financement de la campagne** | Dépenses, recettes par origine, remboursement de l'État, plafond, décision de la CNCCFP | CNCCFP, comptes publiés au Journal officiel | 2017, 2022 : oui ; 2027 : décisions dans les 6 mois après dépôt (dépôt le 11e vendredi après le 1er tour, soit le 2/07/2027), donc fin 2027 au plus tard |
| *Condamnations* | *Décisions définitives sourcées* | *Aucune source open data* | *Fermé jusqu'à l'avis d'avocat (déjà acquis)* |

Règles communes : chaque ligne a sa source (`sourceUrl`, `publishedAt`) et l'icône `SourceLink` ; aucun qualificatif (« brillant », « controversé ») ; fait absent = « Non communiqué ». Pastilles « i » : plafond des dépenses, remboursement forfaitaire, obligation de déclaration HATVP, délai de publication des comptes.

## 2. Règles officielles vérifiées (loi n° 62-1292 du 6/11/1962, art. 3)

- Chaque candidat remet au Conseil constitutionnel, sous pli scellé, **une déclaration d'intérêts et d'activités et une déclaration de situation patrimoniale** ; sans elles, la candidature est nulle. Elles sont transmises à la HATVP, qui les **rend publiques au moins quinze jours avant le premier tour**.
- **Plafond des dépenses** : 13,7 M€ par candidat, 18,3 M€ pour chacun des deux candidats du second tour, montants actualisés par décret (16,851 M€ et 22,509 M€ en 2017, selon Public Sénat ; montants 2022 et 2027 à relever dans le décret applicable, non encore vérifiés).
- **Remboursement forfaitaire** : 4,75 % du plafond ; 47,5 % pour un candidat ayant obtenu plus de 5 % au 1er tour ; jamais plus que l'apport personnel du candidat. **Avance** de 153 000 € versée à chaque candidat officiel (texte en vigueur lu sur senat.fr ; à recouper sur Légifrance avant affichage).
- **Comptes** : dépôt au plus tard le 11e vendredi suivant le 1er tour à 18 h ; la CNCCFP se prononce dans les six mois ; les comptes sont **publiés au Journal officiel** dans le mois suivant.
- Président élu : nouvelle déclaration de patrimoine en fin de mandat, publiée au JO.

Source : texte consolidé de la loi 62-1292 sur https://www.senat.fr/reglement/pouvoirs_publics16.html (à remplacer par le lien Légifrance dans le fichier des règles, comme pour les parrainages).

## 3. Sources : ce qui est lisible depuis ici

| Source | Ce qu'elle donne | Format | Accès vérifié le 17/12 |
|---|---|---|---|
| HATVP, liste des déclarations (data.gouv.fr, `liste.csv`) | Déclarations des **élus et ministres** en cours (DSP, DI, DIA, modificatives), avec lien PDF et XML | CSV + XML, Licence ouverte | Oui via l'API data.gouv.fr ; **les déclarations de candidat à la présidentielle n'y figurent pas** (aucune ligne « candidat ») |
| HATVP, pages « candidats à l'élection présidentielle » | Déclarations 2022 des 12 candidats (8/03/2022) ; 2027 à venir | PDF / pages web | **Non** : `www.hatvp.fr` n'est pas dans les domaines autorisés de l'environnement |
| CNCCFP, comptes au JO | 2022 : comptes déposés publiés au JO du 19/07/2022 (NOR CCCJ2219245, 325 pages) ; décisions de la Commission publiées fin janvier 2023 (12 comptes, aucun rejeté selon la presse du 27/01/2023) | Légifrance (texte, tableaux) | Légifrance oui ; `www.cnccfp.fr` non autorisé |
| Wikidata | Naissance, formation, mandats avec dates (« fonction occupée », P39), souvent référencés (RNE, assemblées) | JSON, CC0 | Oui (`www.wikidata.org`), avec un débit limité |
| RNE (data.gouv.fr) | Mandats locaux **en cours** | CSV | Oui via data.gouv.fr |
| Assemblée nationale, Sénat, Parlement européen | Fiches officielles des parlementaires, historique des mandats | Open data | Non autorisés (`data.assemblee-nationale.fr`, `www.senat.fr` en API) |

Domaines à ajouter par Pablo dans l'environnement si l'import se fait ici : `www.hatvp.fr`, `www.cnccfp.fr` (et éventuellement `data.assemblee-nationale.fr`).

## 4. Points délicats

1. **Une personne, plusieurs élections.** Le schéma a un `Candidate` par élection (Mélenchon 2022 et Mélenchon 2027 sont deux lignes). Le parcours, la formation et les candidatures passées sont ceux d'une **personne** : les rattacher à chaque `Candidate` dupliquerait tout. → décision P1.
2. **Wikidata n'est pas une source officielle.** Base collaborative : pratique pour démarrer (dates, liste des mandats), mais l'app ne cite que des sources officielles. → décision P2.
3. **Patrimoine avant avril 2027.** Les déclarations « candidat 2027 » n'existent pas encore. Plusieurs déclarés ont des déclarations récentes comme élus ou ministres (Attal, Le Pen, Retailleau, Roussel…), d'autres aucune hors leur déclaration de candidat 2022 (Zemmour) ou aucune du tout (Riner, Polony). Les afficher en attendant expose à une comparaison inégale. → décision P4.
4. **Chiffres clés du patrimoine.** Une déclaration HATVP liste des biens un par un, sans total. Additionner les lignes est un calcul (pas une estimation), mais c'est un chiffre que la HATVP ne publie pas. → décision P5.
5. **Financement : le tableau actuel est trop court.** `CampaignFinance` n'a ni recettes totales, ni dépenses retenues après réformation, ni sens de la décision (approuvé, approuvé après réformation, rejeté), ni plafond. → décision P6.
6. **Neutralité.** Le parcours ne garde que des faits datés (mandat, fonction, diplôme). Pas de « controverses », pas d'affaires en cours (présomption d'innocence) ; les condamnations restent fermées jusqu'à l'avis d'avocat.

## 5. Plan de construction proposé (après décisions)

1. Schéma : tables et champs décidés en P1 et P6, migration.
2. Fichier des règles (plafond, remboursement, déclarations HATVP, délais) en un seul endroit, sourcé, avec pastilles « i ».
3. Données 2022 et 2027 : parcours et candidatures passées (fichier `scripts/data/`, vérifié ligne par ligne), import par script.
4. Financement 2022 (12 candidats) depuis le JO, puis 2017 si décidé (P7).
5. Patrimoine : 2022 depuis les déclarations de candidats ; 2027 selon P4.
6. Page `/[election]/candidats/[slug]` + liste `/[election]/candidats`, lien depuis toutes les photos ; entrée « Candidats » dans le menu.
7. Vérification en 1280 px (règle 16), PR, fusion, ligne de commande pour Pablo.

## 6. Décisions de Pablo (posées une par une)

| # | Question | Options | Recommandation | Décision |
|---|---|---|---|---|
| P1 | Où ranger le parcours d'une personne présente à plusieurs élections ? | A. Nouvelle table `Person` (identité, formation) + table `PersonPosition` (un mandat ou une fonction par ligne, dates, source) ; `Candidate.personId` relie chaque candidature à la personne. B. Tout sur `Candidate`, recopié à chaque élection. C. Une seule colonne texte libre « biographie » | **A** : saisi une fois, réutilisé en 2032 et pour l'Europe ; 2 tables nouvelles (29 au total) | En attente |
| P2 | Comment collecter le parcours ? | A. Wikidata comme point de départ, chaque ligne vérifiée et sourcée par un lien officiel (JO, assemblées, RNE, HATVP) avant import. B. Saisie manuelle uniquement depuis les sources officielles. C. Wikidata affiché tel quel, crédité | **A** : rapide et fiable, aucune ligne sans source officielle | En attente |
| P3 | Que montre le parcours ? | A. Mandats électifs + fonctions gouvernementales + formation + profession + candidatures passées. B. A + fonctions à la tête d'un parti. C. Mandats et gouvernement seulement | **B** : la direction d'un parti fait partie du pedigree ; source = site officiel du parti ou JO | En attente |
| P4 | Patrimoine 2027 avant la publication officielle (avril 2027) ? | A. « Non communiqué » pour tous jusqu'à la publication. B. Afficher la dernière déclaration HATVP d'élu ou de ministre, avec sa date et sa nature. C. B seulement pour les candidats qui en ont une, avec la mention « aucune déclaration publique » pour les autres | **A** : même règle pour tous, pas de comparaison entre documents de natures différentes ; on montre la déclaration de candidat 2022 pour ceux qui l'étaient | En attente |
| P5 | Chiffres du patrimoine ? | A. Lien vers le document + total par catégorie (immobilier, placements, autres, dettes), calculé par l'Observatoire et signalé comme tel. B. Lien vers le document seulement. C. A + patrimoine net | **A** : lisible et vérifiable ; le « net » mélange des valeurs déclarées de façon hétérogène | En attente |
| P6 | Compléter le financement de campagne ? | A. Ajouter à `CampaignFinance` : recettes totales, dépenses retenues, décision (approuvé, approuvé après réformation, rejeté), montant réformé ; plafond et taux de remboursement dans le fichier des règles. B. Garder la table telle quelle | **A** : sans le sens de la décision, le chiffre est trompeur | En attente |
| P7 | Quelles élections pour le financement ? | A. 2022 seulement (candidats déjà en base). B. 2017 + 2022 (ajout des 11 candidats de 2017). C. 2012 à 2022 | **A** d'abord, 2017 ensuite avec les résultats 2017 | En attente |
| P8 | Accès (modèle 100 % payant) ? | A. Identité et parcours en clair (aperçu), patrimoine et financement réservés aux abonnés. B. Tout réservé, 2 premières lignes en clair (règle générale). C. Reporter aux forfaits, comme Alliances | **C** : cohérent avec la décision 14 d'Alliances | En attente |
| P9 | Condamnations | A. Rester fermé jusqu'à l'avis d'avocat (déjà acquis). B. Ouvrir sans avis | **A** (rappel, rien à décider sauf changement d'avis) | Acquis le 09/12 |
