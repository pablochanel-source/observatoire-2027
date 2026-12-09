# Évolutions issues de la maquette v2 (9 déc. 2026)

> Complète `cahier-des-charges-v2.md` sans le remplacer. Maquette validée par Pablo le 09/12/2026 : `maquette/index.html` (données fictives). Les tables et champs du §3 ont été validés par Pablo et appliqués à `prisma/schema.prisma` le 09/12/2026 (détail des décisions dans `SUIVI.md`) ; le schéma fait foi.

## 1. Écrans

| Écran | Ce que la v2 ajoute ou change |
|---|---|
| Accueil | Titre « À la une » généré par IA, affiché **seulement** quand une règle objective est franchie (seuil de 500 parrainages, écart de sondage hors marge d'erreur, retrait d'un candidat…), jamais pour une simple actualité. Relu avant publication, neutre, sourcé. Sinon : pas de titre. Compteurs J−x, classement sondages (5 premiers), anneaux de parrainages (4 premiers), prochains passages médias, bloc Voter. |
| Sondages | Classement avec photo, moyenne 30 j et évolution sur un mois (▲/▼ en points). Grande courbe : abscisse = date de fin de terrain, ordonnée = intentions de vote (%), une ligne (moyenne 30 j) par candidat, points pâles = sondages un par un, étiquette directe en bout de ligne, valeurs au survol, candidats masquables. Petite courbe par candidat. Cartes « derniers sondages » avec barres horizontales et mentions légales. 2nd tour : barre de duel + mêmes courbes, par hypothèse. |
| Parrainages | Rappel des 3 règles en clair (500 signatures ; au moins 30 départements ou collectivités d'outre-mer différents ; 50 au plus comptées par département). Une carte par candidat : photo, anneau qui se remplit avec % au centre et « x / 500 », départements atteints sur 30, signatures écartées par le plafond, statut. |
| Parrainages d'un candidat (nouveau) | Carte de France : un point par commune dont l'élu a parrainé, couleur = nuance politique de la mairie. Anneau de répartition par nuance, barres par mandat, liste des derniers parrainages (commune, mandat, nuance, date), export CSV (Pro). |
| Ma commune | Couleur politique de la mairie en évidence, population, parrainage 2027 du maire, équipe municipale (maire + adjoints, nuance), résultats de la présidentielle 2022 dans la commune (participation, part du vainqueur, 1er tour), parrainages 2017/2022 du maire, budget de fonctionnement sur 6 ans (dépenses, recettes, par habitant), frise des derniers maires avec nuance et source. |
| Agenda | Vues Liste, Semaine (grille horaire type agenda) et Mois. Statuts affichés réduits à **Annoncé** et **Confirmé** ; un passage diffusé n'a plus de statut, seulement un lien replay. Plus d'indicateur « vérifié » à l'écran. |
| Temps de parole | Anneau par candidat. Période d'équité : part du temps total (pas de quota, donc pas de « reste »). Période d'égalité : avancement par rapport au candidat le plus exposé et temps restant à combler. Répartition du temps de chaque candidat entre les médias (barres empilées). |
| Débats et Face-à-Face | Liste des débats : photos des participants, chaîne, date, statut. « Qui a convaincu » (global et par thème) **uniquement** d'après un sondage flash publié, avec ses mentions ; rien si aucun sondage. Comparateur de programmes conservé. |
| Candidats | Photo, prénom, NOM, âge, parti, position sur un axe gauche-droite. |
| Fiche candidat | En plus : position dans l'hémicycle, programme par thème (accordéon), patrimoine en anneau (composition + net déclaré), financement de campagne (apport personnel, partis, dons, prêts), condamnations judiciaires **définitives** sourcées (ou « aucune recensée à la date du … »), prochains passages. |

## 2. Données et sources

| Donnée | Source open data | Disponibilité |
|---|---|---|
| Population | INSEE, populations légales | Annuelle |
| Équipe municipale | RNE (conseillers municipaux et fonctions) | Oui |
| Historique des maires | RNE (élus en place) + extractions RNE sur data.gouv.fr (dont « RNE Municipales 2020 ») | **Partiel** : aucune source ouverte consolidée trouvée avant 2014 environ |
| Résultats électoraux par commune | Ministère de l'Intérieur sur data.gouv.fr (présidentielles 2017, 2022 ; 2027 les soirs de vote) | Oui |
| Budgets communaux | DGFiP / OFGL, « Comptes des communes 2018-2025 » sur data.gouv.fr | Annuelle |
| Localisation des communes parrainantes | Conseil constitutionnel (commune des maires parrains) + coordonnées via l'API Géo ou IGN Admin Express | Oui |
| Financement de campagne | CNCCFP (comptes publiés après décision) ; plafond légal fixé par décret | 2022 oui ; **2027 seulement après l'élection** |
| Condamnations judiciaires | **Aucune source open data** (casier non public, Judilibre pseudonymise les noms) | Saisie manuelle uniquement |
| Position gauche-droite | **Aucune source officielle** pour un candidat ; options : place du groupe de son parti dans l'hémicycle (open data Assemblée nationale) ou grille des nuances du ministère de l'Intérieur | Choix éditorial |
| Sondages flash après débat | Instituts / médias commanditaires | Selon publication |
| Âge | Liste officielle ou déclarations (à vérifier), sinon Wikidata | À vérifier |
| Photos | Wikimedia Commons (licence CC à citer) ou kit presse de l'équipe | Selon candidat |
| Titre IA | Données internes de l'app | — |

## 3. Tables et champs ajoutés (appliqués au schéma le 09/12/2026)

Toutes les nouvelles tables portent `sourceUrl`, `publishedAt`, `collectedAt` (règle de traçabilité), sauf mention contraire.

| Table / champ | Champs proposés |
|---|---|
| **Headline** | id, electionId, text, triggerRule, sourceUrls (liste), status [BROUILLON, PUBLIE, REJETE], reviewedBy, reviewedAt, generatedAt |
| **Debate** | id, electionId, round (nullable), channel, startsAt (nullable), status |
| **DebateParticipant** | debateId, candidateId |
| **DebatePollResult** | id, debateId, pollId (sondage flash), theme (nullable = global), candidateId (nullable = sans opinion), value Decimal(5,2) |
| **Conviction** | id, candidateId, decisionDate, court, offence, sentence, isFinal, verificationStatus |
| **CampaignFinance** | id, candidateId, personalContribution, partyContribution, donations, loans, totalExpenses, stateRefund, decisionDate (montants Decimal nullable, euros) |
| **ElectionResult** | id, electionId, round, inseeCode (nullable = national), candidateId, votes |
| **Turnout** | id, electionId, round, inseeCode (nullable = national), registered, voters, blank, invalid |
| **MunicipalFinance** | id, inseeCode, year, operatingExpenses, operatingRevenue, investment, debt |
| **MayorTerm** | id, inseeCode, fullName, politicalNuance, startYear, endYear (nullable) |
| **MunicipalOfficial** | id, inseeCode, fullName, function (maire, adjoint…), rank (nullable), politicalNuance |
| Municipality | + population, populationYear, latitude, longitude |
| Candidate | + birthDate, photoCredit, photoLicense, spectrumPosition (Decimal(3,2), de -1 gauche à +1 droite, nullable), spectrumSource |
| ArcomMetric | + period [EQUITE, EGALITE] |
| MediaAppearance | + location (meetings), endsAt ; enum `AppearanceStatus` à revoir (Annoncé / Confirmé affichés) |

Soit 11 nouvelles tables (23 au total) et 5 tables existantes modifiées : appliqué au schéma le 09/12/2026.

## 4. Points ouverts

1. **Condamnations judiciaires** : aucune source ouverte, saisie manuelle à partir de décisions définitives publiques et d'articles sourcés, relecture humaine. Risques : diffamation, réhabilitation et effacement des condamnations. **Avis d'avocat avant d'ouvrir la rubrique.**
2. **Financement de campagne 2027** : publié par la CNCCFP seulement après l'élection ; « Non communiqué » à l'écran jusque-là.
3. **Position gauche-droite** : choix éditorial, source à choisir (hémicycle ou grille des nuances).
4. **Modèle économique** : A payant avec aperçu / B gratuit + Pro / C B2B (voir `SUIVI.md`).
5. **Chatbot** : option non tranchée ; ni table, ni source, ni coût prévus.
6. **Titre IA** : `CLAUDE.md` §3 réserve Claude Haiku à l'agenda et aux actus ; l'étendre aux titres est une décision.
7. **Sondages flash** : relèvent a priori de la loi de 1977 (mêmes mentions et réserve électorale) ; à confirmer.
8. **Passage annulé** : supprimé ou masqué de l'agenda ? `verificationStatus` gardé en base mais non affiché ?
9. **Historique des maires avant 2014** : source à trouver ou mandats laissés vides.
10. Écarts de la v1 toujours ouverts (revue de presse sans table, statut « retiré », parrainages hors départements, liste des mandats, méthode de la moyenne des sondages, thèmes fixes, alertes, abonnement par élection, Pack Cabinet, périmètre de l'aperçu, pages légales et facturation, suivi des collectes et administration, import 2017/2022) : détail dans l'onglet « Écarts » de la maquette.
