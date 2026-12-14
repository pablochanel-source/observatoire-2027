# Cahier des charges — Observatoire Électoral 2027 (v2, 9 déc. 2026)

> Version de travail. Remplace le PDF « Cahier des charges — Application Présidentielle 2027 » sur les points listés en §0. Tout le reste du PDF reste valable. Règles de travail : `CLAUDE.md`. Décisions et état : `SUIVI.md`.

## 0. Changements depuis le PDF

| # | Changement | Statut |
|---|---|---|
| 1 | **Modèle de données multi-élections** : une table `Election` ; candidats, sondages et parrainages rattachés à une élection. Objectif : réutiliser l'app aux législatives, départementales/régionales 2028, européennes 2029, municipales 2032. | Validé par Pablo (09/12/2026) |
| 2 | **Pas de lien de vote en ligne** (le vote par Internet n'existe pas en France, sauf Français de l'étranger aux législatives). Remplacé par des **liens officiels** : vérifier son inscription, trouver son bureau, procuration en ligne. | Validé par Pablo (09/12/2026) |
| 3 | Schéma : **24 tables** au lieu de 8 (25 avec `EndorserMobilisation`, décision du 10/12/2026) : `Election` (point 1), `VerificationToken` (lien magique Auth.js), `PollScore` (scores des sondages), `AssetDeclaration` (patrimoine des candidats), les 11 tables issues de la maquette v2 (`evolutions-v2.md` §3) et `EndorsementPublication` (publications des parrainages, `etude-parrainages.md`). | Validé par Pablo (09/12/2026 ; EndorsementPublication le 10/12/2026) |
| 4 | **Mobile d'abord + PWA** : adaptée téléphone, tablette et ordinateur, installable (manifeste, icônes, notifications push pour les alertes), pas d'app native ; chaque page vérifiée en 375, 768 et 1280 px. | Validé par Pablo (09/12/2026) |
| 5 | **Module « Alliances et ralliements »** : soutiens, fusions, accords, retraits de candidature, désistements entre les deux tours ; frise chronologique par élection + mention sur la fiche des candidats concernés (§2) | Validé par Pablo (10/12/2026) ; modèle de données validé le 10/12/2026 (§4), appliqué au schéma juste après le module Parrainages |
| — | Modèle économique (hard paywall / gratuit + Pro / B2B pur) | **Ouvert**, voir SUIVI.md |
| — | Chatbot, débats et meetings comme modules à part entière | **Ouvert**, non intégré tant que Pablo n'a pas tranché |

## 1. Cap

Plateforme web de veille sur la présidentielle 2027 : parrainages (date limite des parrainages 2027 : non fixée, à renseigner dès le texte officiel), 1er tour 18 avril, 2nd tour 2 mai 2027. Cibles : journalistes (PQR, pigistes), collaborateurs d'élus, cabinets d'affaires publiques, citoyens engagés. Promesse : tout centraliser au même endroit, sourcé, avec alertes et exports.

Contrainte de calendrier : le module parrainages doit être en ligne à l'ouverture de la collecte (décret de convocation au plus tard le 7 février 2027).

Conception : **mobile d'abord**, adaptée téléphone, tablette et ordinateur ; l'app est **installable comme application web (PWA)** : manifeste, icônes, notifications push pour les alertes. Pas d'application native. Chaque page est vérifiée en **375 px, 768 px et 1280 px** de large.

Règles officielles expliquées : tout chiffre ou indicateur soumis à une règle officielle (parrainages 500 / 30 départements / 50 maximum, temps de parole, réserve électorale, mentions des sondages…) affiche une **pastille « i »** accessible (survol sur ordinateur, toucher sur mobile, clavier) qui explique la règle en une phrase simple, avec le lien vers le texte officiel. Le texte de chaque règle est stocké en un seul endroit du code, sourcé. La pastille sera construite avec l'écran Parrainages.

Thème (décision du 11/12/2026) : bouton dans l'en-tête de toutes les pages (icône soleil, lune, ou demi-disque pour automatique), trois états clair / sombre / automatique selon le système, un clic passe au suivant ; choix mémorisé dans le navigateur, appliqué avant le premier affichage (pas de flash) ; la carte des parrainages bascule entre les fonds OpenFreeMap Liberty et Dark.

## 2. Modules

**Priorité 1**
- Tableau de bord (compteurs, dernière mise à jour).
- Sondages : moyenne glissante 30 j, filtres institut/hypothèse, 1er et 2nd tours strictement séparés. Neutralité (décision du 14/12/2026) : **tous** les sondages publiés sont affichés (aucune sélection d'instituts) ; une courbe de moyenne par candidat, chaque sondage en point ; filtre par institut ; comparaison de deux instituts ; pastille « i » expliquant la méthode de la moyenne ; aucun nouveau sondage publié la veille et le jour de chaque tour (`ELECTORAL_RESERVE_MODE`, §6). Source : notices de la Commission des sondages, chaque sondage confirmé par Pablo avant d'entrer en base (`etude-veille.md`).
- Parrainages : compteur national, carte par département, double jauge (500 signatures, 30 départements, plafond 50 retenues par département).
- Recherche par commune : maire, nuance politique (RNE), parrainage 2027 et historique 2017/2022.
- Agenda TV/radio/meetings : statuts Annoncé / Confirmé ; un passage diffusé n'a plus de statut, seulement un lien replay.
- Comparateur de programmes « Face-à-Face ».
- **Bloc « Voter » (nouveau)** : liens officiels uniquement, aucune démarche simulée (voir §5).

**Module « Alliances et ralliements » (ajouté le 10/12/2026, construit juste après le module Parrainages)**
- Suivi des soutiens, fusions et accords entre partis ou candidats, des retraits de candidature et des désistements entre les deux tours.
- Chaque événement : date, acteurs concernés (partis ou candidats), type (soutien, fusion, accord, retrait, désistement), statut (annoncé, confirmé, démenti), source obligatoire (lien + date de publication).
- Affichage : frise chronologique par élection + mention sur la fiche de chaque candidat concerné.
- Aucune donnée sans source : un événement sans lien ni date de publication n'est pas enregistré.

**Écran Parrainages : choix d'affichage (décisions de Pablo du 10/12/2026)**
- Couleur de chaque candidat : candidat → parti (une source par candidat) → nuance officielle de la grille des législatives 2022 → famille → couleur (extrême gauche rouge foncé, gauche rouge, écologistes vert, centre orange, droite bleu, extrême droite bleu marine, sans étiquette gris). La correspondance nuance → famille est un choix éditorial (la grille ne définit aucun bloc) : toute couleur ou famille affichée porte la mention « Classement indicatif de l'Observatoire ». Table nuance → famille, couleurs (contraste ≥ 4,5:1 sur fond clair et sombre) et mention : un seul fichier, `src/lib/political-families.ts`. Pas de nuance officielle à la présidentielle (les résultats du ministère de l'Intérieur n'en attribuent pas).
- Photo (miniature officielle Wikimedia à une taille standard, chargée directement par le navigateur) avec auteur et licence affichés dessous ; initiales dans un cercle s'il n'y a pas de photo ou si elle ne charge pas, et alors aucun crédit.
- Élection TERMINEE : étiquette « Retenu par le Conseil constitutionnel » avec lien vers la décision ; pendant une campagne : « Qualifié à ce stade ».
- Le nom du candidat reste sans lien (pas de lien vers la fiche candidat tant qu'elle n'existe pas). Sous les jauges de chaque carte, lien « Voir ses N parrainages » vers la page de parrainages du candidat (`/[election]/parrainages/[slug]`, décision du 10/12/2026).
- Page de parrainages d'un candidat : en-tête = carte de l'écran Parrainages ; liste des élus (nom et prénom, mandat, parti, département précédé de son code : « 01 · Ain », libellé seul pour les groupes sans code ; colonnes circonscription et date de publication retirées le 11/12/2026), recherche `?q=` côté serveur, champ en haut de la carte sur la ligne de la liste des départements (nom, prénom, commune, libellé du mandat, département par code ou libellé, sans accents ni majuscules, nombre de résultats affiché), tri par clic sur les en-têtes nom, mandat (formes féminine et masculine regroupées), parti, département (`?tri=`, `?ordre=`), recherche et tri gardés par la pagination ; tri par défaut par département (ordre des codes INSEE : 01…19, 2A, 2B, 21…95, 971…989, puis Français de l'étranger, Parlement européen, Saint-Martin / Saint-Barthélémy) puis nom de famille (`lastName`), libellé du département depuis le COG INSEE 2022 (`src/lib/departments.ts`), pages de 50 (`?page=`, côté serveur, valeur invalide = page 1) ; répartition par mandat regroupée au masculin, barres en gris `--faint` (la jauge des 500 reste la plus visible) ; carte des communes et couleur de mairie à l'étape 8 ; export Excel sous la carte (`/api/parrainages/export`, .xlsx généré côté serveur avec write-excel-file : nom, prénom, mandat, commune, département avec numéro, parti, élection d'origine de la nuance ; recherche et tri en cours, toutes les pages ; périmètre au choix : toute la France, régions 2016 et groupes hors carte `?region=`, départements `?dep=` avec recherche dans la liste, validés côté serveur, correspondance département → région du COG 2022 `src/lib/regions.ts` ; fichier « parrainages-[année]-[slug][-périmètre].xlsx » ; nombre d'élus exportés sur le bouton), ouvert à tous tant que l'authentification n'existe pas, à rebrancher sur le Pass Pro (décisions du 11/12/2026).
- Carte des parrainages d'un candidat (décisions du 11/12/2026, remplace la carte SVG refusée) : carte interactive MapLibre GL JS sur fond OpenFreeMap (décisions du 11/12/2026, remplace le Plan IGN) : style Liberty (en couleurs) en thème clair, Dark en thème sombre, bascule automatique selon le thème du site, gratuit et sans clé ; aucun texte au-dessus ni au-dessous de la carte ; toutes les sources (« OpenFreeMap © OpenMapTiles Data from OpenStreetMap », IGN ADMIN EXPRESS COG CARTO et COG 2022 avec leur édition, Licence ouverte 2.0) dans le contrôle d'attribution compact de MapLibre (bouton « i »), ouvert au chargement et replié au premier déplacement de la carte ; vue de départ France métropolitaine, départements en contours fins sans aplat, survol ou sélection légèrement teintés ; petits boutons de recentrage sur les 5 DROM (plus d'encarts) ; clic sur un département : zoom, une épingle par commune ayant au moins un parrain (couleur de la famille du parti, nombre d'élus si plusieurs) et panneau latéral (parrains : nom, mandat, parti ; barres par parti du département ; « Élus sans commune » sans épingle) ; clic sur une épingle : élus de la commune ; collectivités sans contour et groupes sans code en liste cliquable ouvrant le même panneau ; position des communes = chef-lieu (mairie) d'IGN ADMIN EXPRESS COG 2022 en base (`Municipality.latitude`/`longitude`) ; panneau chargé à la demande côté serveur. Couleur de mairie : non traitée.
- Nuance des élus parrainants (décisions du 10/12/2026, etude-parrainages.md §6 décisions 13 et 14, §11) : pas de camembert ; sur la page d'un candidat, barres par parti des parrains (code de nuance → parti → famille pour la couleur, table unique `src/lib/endorser-nuances.ts`), par nombre décroissant avec nombre et % du total, sur un axe de 0 au premier palier rond au-dessus du plus grand % de parti du candidat (5, 10, 20, 25, 50 ou 100 %), sans graduation affichée (décisions du 10/12/2026 et du 11/12/2026, barre non nulle d'au moins 2 px), puis barre grise « Sans nuance officielle » séparée en dessous, sur son propre axe de 0 à 100 % (« commune de moins de 3 500 hab. », « Nuance « Divers » », « non trouvé ou sans source ») ; par élu « parti, élection d'origine » ou « Sans nuance officielle » ; nuances tirées des candidatures officielles 2017-2021 (ministère de l'Intérieur), réutilisées sous le régime du CRPA (source et date de mise à jour citées sur la page, données non modifiées).
- Maire sans nuance d'une commune de moins de 3 500 hab. (décision du 11/12/2026) : « Commune de moins de 3 500 hab. — pas d'étiquette officielle » au lieu de « Sans nuance officielle » (liste des élus, panneau et épingles de la carte, barres par parti, export Excel), pastille « i » sur la sous-partie de la barre grise (le ministère de l'Intérieur ne nuance que les communes de 3 500 hab. et plus et les chefs-lieux d'arrondissement ; source : fichier des listes du 1er tour des municipales 2020, data.gouv.fr) ; texte unique dans `src/lib/endorser-nuances.ts`.
- Mobilisation des élus par parti (décisions du 10/12/2026, etude-parrainages.md §12) : ~~tableau sur la page parrainages de l'élection~~ retiré le 11/12/2026 (la répartition par parti des parrains sur la page candidat suffit) ; calculée et stockée (table EndorserMobilisation, script `scripts/compute-mobilisation-parrainages-2022.ts`), non affichée. Ancienne présentation : trié par taux décroissant, taux « — » sous 20 élus habilités, pastille « i » sur la méthode et ses limites, « Communes sans nuance » en gris en dernier ; table EndorserMobilisation ; conseillers régionaux d'après le RNE avec la nuance de leur liste du 1er tour des régionales 2021.
- Trois pastilles « i » sur le bloc des 3 règles en tête de page.
- Mention « Classement indicatif de l'Observatoire » affichée une seule fois au-dessus des cartes ; plafond de 50 présenté en texte.
- Tri unique des candidats : présentations retenues décroissantes.
- Filtre par famille politique : rangée de boutons « Tous », « Extrême gauche », « Gauche », « Écologistes », « Centre », « Droite », « Extrême droite », « Sans étiquette » ; sélection multiple ; « Tous » = aucun filtre. Choix dans l'adresse (`?famille=gauche,ecologiste`), lu côté serveur, partageable, valeurs inconnues ignorées ; boutons accessibles au clavier, état actif annoncé (`aria-pressed`) ; libellés et ordre dans `src/lib/political-families.ts`. Les jauges et les totaux d'en-tête restent ceux de la publication complète ; mention « X candidats affichés sur 12 » quand un filtre est actif.
- Couleurs discrètes : cartes neutres, sans bordure ni fond colorés ; la couleur de famille apparaît seulement sur une petite pastille à côté du nom (avec le libellé de la famille en texte) et sur la jauge des 500. Libellé de famille et cercle des initiales en gris ; jauge des 30 dans un gris discret (jeton `--faint` : #7c8190 en clair, #7a7f8d en sombre), contraste ≥ 3:1 sur la piste et le fond, en clair et en sombre (WCAG 1.4.11). Règle générale : la jauge des 500 est toujours la plus visible de la carte (contraste sur la piste supérieur à celui de la jauge des 30, pour chaque famille et dans les deux modes). Libellé du filtre « Écologistes » (pluriel), « Écologiste » sur la carte. En-tête : « dont N pour les X candidats » (sans « ci-dessous », faux quand un filtre est actif).

**Priorité 2**
- Temps de parole et d'antenne Arcom (distinction stricte, période d'équité puis d'égalité).
- Fiches candidats et revue de presse dédupliquée.
- Outils pros : exports CSV avec codes INSEE, graphiques PNG/SVG, alertes email (puis Slack/webhook).

## 3. Offres (inchangées, en attente de la décision sur le modèle économique)

Aperçu gratuit · Pass Campagne 19 € TTC (jusqu'au 31/05/2027) · Pass Pro/Rédaction 149 € HT · Pack Cabinet 490 € HT. Stripe Checkout sans inscription, webhook → accès + lien magique (Resend). Paywall appliqué côté serveur.

## 4. Schéma de données (25 tables)

| Table | Champs clés | Note |
|---|---|---|
| **Election** (nouvelle) | id, slug (`presidentielle-2027`), countryCode (ISO 3166-1 alpha-2, `FR` par défaut), type [PRESIDENTIELLE, LEGISLATIVES, EUROPEENNES, MUNICIPALES, DEPARTEMENTALES, REGIONALES], year, round1Date, round2Date (nullable), datePrecision [JOUR, MOIS] (défaut JOUR ; en MOIS, round1Date = 1er du mois annoncé, affiché « mois + année (dates à confirmer) »), endorsementDeadline (nullable), endorsementDeadlineSourceUrl (nullable, source de la date limite des parrainages), status [A_VENIR, EN_COURS, TERMINEE] | 2017 et 2022 deviennent des lignes `Election`, ce qui sert l'historique des parrainages |
| User | id, email, emailVerified (nullable), plan, stripeCustomerId, activeUntil, alertPreferences | `emailVerified` exigé par l'adaptateur Auth.js |
| **VerificationToken** (nouvelle) | identifier, token, expires | Jetons des liens magiques (Auth.js), sessions JWT |
| Candidate | id, **electionId**, slug, fullName, party, partySourceUrl (site du parti ou communiqué, archive web acceptée), politicalNuance + politicalNuanceSourceUrl (nuance officielle du ministère de l'Intérieur ; candidats 2022 : grille des législatives 2022, circulaire INTA2214249C, annexe 1), politicalFamily [EXTREME_GAUCHE, GAUCHE, ECOLOGISTE, CENTRE, DROITE, EXTREME_DROITE, SANS_ETIQUETTE] (classement indicatif de l'Observatoire, déduit de la nuance), currentRole, bio, photoUrl, photoCredit, photoLicense, photoSourceUrl, status [DECLARE, OFFICIEL] | Une ligne par candidature : une personne candidate à deux élections a deux lignes (choix volontairement simple). Photos : Wikimedia Commons uniquement, licence libre (CC BY, CC BY-SA, CC0 ou domaine public) vérifiée sur la page du fichier, aucune copie chez nous (`photoUrl` = miniature officielle Wikimedia à une taille standard, https://w.wiki/GHai, largeur adaptée à l'affichage : 250 px pour la photo de 64 px de l'écran Parrainages ; jamais le fichier original ni une taille non standard, refusés par Wikimedia ; `photoSourceUrl` = page Commons) ; pas de photo plutôt qu'une licence douteuse. À l'écran : auteur (`photoCredit`) et licence (`photoLicense`) affichés sous chaque photo, avec lien vers la page Commons ; initiales dans un cercle si pas de photo ou si elle ne charge pas |
| Poll | id, **electionId**, institute, sponsor, buyer (nullable), fieldworkStart, fieldworkEnd, sampleSize, marginOfError (nullable), round [1, 2], hypothesis, noticeUrl | `buyer` et `marginOfError` ajoutés pour les mentions légales (§6). Scores dans `PollScore` |
| **PollScore** (nouvelle) | id, pollId, candidateId, value (Decimal 5,2) | Sans `sourceUrl`/`publishedAt`/`collectedAt` : tracé par son sondage parent |
| Endorsement | id, **electionId** (remplace `year`), officialName, nuance, nuanceElection, nuanceSourceUrl, nuancePublishedAt (nuance officielle de l'élu, élection d'origine, fichier et date de mise à jour ; décision du 10/12/2026), lastName et firstName (nullable ; colonnes « Nom » et « Prénom » de la source, tri par nom de famille, décision du 10/12/2026), civility (nullable), role, constituency (nullable, circonscription publiée), inseeCode (nullable), departmentCode (nullable, code INSEE du département ou de la collectivité d'outre-mer), quotaGroup (groupe de rattachement, loi n° 62-1292 art. 3 I), candidateId | Unicité (electionId, officialName, role, departmentCode, constituency) en `NULLS NOT DISTINCT` ; voir `etude-parrainages.md` |
| EndorserMobilisation | id, electionId, party (parti affiché, vide = sans nuance), category (catégorie de mandat), eligibleCount (élus habilités, personnes), endorserCount (parrains rattachés), sourceUrl, publishedAt, collectedAt — décision 2A du 10/12/2026, etude-parrainages.md §12 |
| **EndorsementPublication** (nouvelle) | id, electionId, publishedAt, sourceUrl, totalCount, collectedAt | Une ligne par publication du Conseil constitutionnel ; `totalCount` = total exact de la source ; unicité (electionId, publishedAt) |
| Municipality | inseeCode, postalCodes (liste), name, departmentCode, mayorName, politicalNuance | Seul territoire stocké. Les circonscriptions (législatives) seront une décision future, pas maintenant |
| MediaAppearance | id, candidateId, mediaType [TV, RADIO, MEETING], outletName, showName, startsAt (nullable), status, replayUrl, verificationStatus | |
| Proposal | id, candidateId, theme, title, summary, costAnnounced (nullable), status, previousVersion | |
| ArcomMetric | id, candidateId, outletName, periodStart, periodEnd, speakingTimeSec, airtimeSec | |
| **AssetDeclaration** (nouvelle) | id, candidateId, origin [JOURNAL_OFFICIEL, HATVP], documentUrl, declaredAt, realEstate, financialAssets, otherAssets, liabilities, netWorth, verificationStatus (défaut NON_VERIFIE) | Chiffres clés extraits du document, en euros, nullable : vides si absents du document, aucune valeur estimée |

**Module « Alliances et ralliements » : modèle validé par Pablo le 10/12/2026 (modèle A), pas encore appliqué au schéma** (il le sera au moment de construire le module, juste après le module Parrainages). Aucune table existante ne convient : `Headline` contient des titres générés, pas des événements sourcés ; `Candidate.party` n'est qu'un texte, il n'existe pas de table des partis. 2 nouvelles tables et 3 nouveaux enums (schéma porté à 26 tables une fois appliqué).

| Table | Champs clés | Note |
|---|---|---|
| **AllianceEvent** | id, electionId, type `AllianceType` [SOUTIEN, FUSION, ACCORD, RETRAIT, DESISTEMENT], status `AllianceStatus` [ANNONCE, CONFIRME, DEMENTI], eventDate (Date), summary (texte court, nullable), previousEventId (nullable, relie à l'événement précédent), sourceUrl, publishedAt, collectedAt | `eventDate` = date de l'événement, `publishedAt` = date de publication de la source ; `sourceUrl` et `publishedAt` obligatoires. Historique : une ligne par statut sourcé, jamais de mise à jour du statut d'une ligne existante ; un démenti ou une confirmation = nouvelle ligne avec sa propre source, reliée à la précédente par `previousEventId`. Nouvel enum de statut : `DebateStatus` n'a pas DEMENTI |
| **AllianceActor** | id, eventId, role `AllianceRole` [EMETTEUR, BENEFICIAIRE], candidateId (nullable), partyName (nullable) | Un acteur par ligne ; exactement un de `candidateId` et `partyName` rempli (contrainte CHECK dans la migration). `role` donne le sens : qui soutient qui, désistement en faveur de qui. La mention sur la fiche candidat passe par `candidateId` ; un parti est saisi en texte (pas de table des partis) |

Décisions du 10/12/2026 : modèle A (AllianceEvent + AllianceActor, partis en texte) ; `AllianceActor.role` [EMETTEUR, BENEFICIAIRE] ; une ligne `AllianceEvent` par statut sourcé avec `previousEventId` ; module construit juste après le module Parrainages, schéma appliqué à ce moment-là.

Les 11 tables Headline, Debate, DebateParticipant, DebatePollResult, Conviction, CampaignFinance, ElectionResult, Turnout, MunicipalFinance, MayorTerm, MunicipalOfficial et les champs ajoutés à Candidate, Municipality, MediaAppearance et ArcomMetric sont décrits dans `evolutions-v2.md` §3 ; le schéma fait foi (`prisma/schema.prisma`).

Toutes les tables de données portent `sourceUrl`, `publishedAt`, `collectedAt` (exceptions : `PollScore`, tracé par `Poll` ; `Headline`, tracé par `sourceUrls` et `generatedAt`). L'élection affichée par défaut est celle dont le statut est `EN_COURS`. Aucune fonctionnalité spécifique aux autres types d'élection n'est construite maintenant : seul le modèle les permet.

## 5. Bloc « Voter » : liens officiels

| Démarche | Lien | Source |
|---|---|---|
| Vérifier son inscription et trouver son bureau de vote | https://situation.elections.interieur.gouv.fr/ | Fiche Service-Public F34852 |
| Faire une procuration en ligne | https://www.maprocuration.gouv.fr/ | Fiche Service-Public F1604 |
| Comprendre le vote par procuration | https://www.service-public.gouv.fr/particuliers/vosdroits/F1604 | Service-Public |

**Procuration, information à afficher avec ces liens (décret n° 2026-1137 du 9/12/2026, JORF du 10/12/2026, https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055222133 ; code électoral, art. R. 72) :** pour les scrutins dont le 1er tour a lieu après le 1/04/2027, donc la présidentielle 2027, la procuration doit être demandée **au plus tard le vendredi précédant chaque tour, à minuit** (16/04/2027 pour le 1er tour du 18/04, 30/04/2027 pour le 2nd tour du 2/05, dates calculées). Texte de la règle stocké en un seul endroit du code, avec pastille « i » et lien vers le texte officiel (§3 de CLAUDE.md).

Règles : liens externes uniquement, ouverts dans un nouvel onglet, jamais de formulaire ni de collecte de données sur ces démarches. Aucun lien ou bouton « voter en ligne ». Liens à revérifier avant la mise en ligne.

## 6. Conformité

- **Mentions des sondages** : institut, commanditaire **et acheteur s'il diffère**, dates de terrain, échantillon, **marge d'erreur**, rappel que la notice est consultable auprès de la Commission des sondages (lien). Amende jusqu'à 75 000 €.
- **Réserve électorale** : `ELECTORAL_RESERVE_MODE` gèle publication et mise à jour des sondages les 17–18 avril et 1er–2 mai 2027. Statut juridique de notre propre moyenne à faire confirmer par la Commission des sondages.
- **Zéro donnée inventée** : valeur absente de la source → `null`, affichée « Non communiqué ».
- **Open data** : Licence Ouverte 2.0, citer la source. Ne pas dépendre du jeu « Repère 2027 » (plus mis à jour depuis le 25/10/2026).
- ~~**Google News RSS** : usage commercial non garanti, risque pour le module agenda.~~ Retiré le 14/12/2026 : seules les sources d'actualité validées sont suivies (§7).
- **RGPD** : mentions légales, base légale et minimisation pour les données d'élus (parrainages × nuance politique).

## 7. Sources et fréquences

Détail par module, méthode d'extraction et décisions du 14/12/2026 : `etude-veille.md`. Deux mécanismes : (A) veille éditoriale par Claude dans le projet, toutes les 2-3 h, notification à Pablo, un fait tiré d'un texte n'entre en base qu'après sa confirmation ; (B) import automatique par l'app (Vercel Cron) des fichiers officiels structurés, avec contrôles et alerte. Tout démarre à la mise en ligne de l'app (rien avant). Sources d'actualité validées (seules suivies) : AFP via Le Monde, Le Figaro et Libération (rubrique politique), Public Sénat, LCP, sites et communiqués officiels des partis, Conseil constitutionnel ; une déclaration sur un réseau social n'est retenue que reprise par un de ces médias (pas d'API X, pas de Google News).

Sondages (notices de la Commission des sondages, https://www.commission-des-sondages.fr/notices/tag/14/2027-Presidentielle ; aucun jeu officiel structuré, seuls des jeux citoyens sur data.gouv.fr ; veille A, confirmation) · Journal officiel (données ouvertes DILA « JORF », https://www.data.gouv.fr/datasets/jorf-les-donnees-de-l-edition-lois-et-decrets-du-journal-officiel, quotidien ; veille A) · Parrainages (Conseil constitutionnel, au moins 2×/semaine pendant la collecte ; import B) · Maires et communes (RNE, mensuel ; import B) · Programmes (sites officiels, quotidien, détection de diffs ; veille A) · Arcom (à chaque publication ; 1er relevé en veille A pour le format, puis import B) · Actus, agenda, alliances et candidatures (sources d'actualité validées, flux RSS, toutes les 2-3 h ; veille A) · Patrimoine des candidats : HATVP open data (https://www.hatvp.fr/open-data/) et Journal officiel (fréquence à définir) · Population (INSEE, populations légales, annuelle) · Équipe municipale et historique des maires (RNE + extractions RNE sur data.gouv.fr ; partiel avant 2014 environ) · Résultats électoraux par commune (ministère de l'Intérieur sur data.gouv.fr : 2017, 2022 ; 2027 les soirs de vote) · Budgets communaux (DGFiP / OFGL, « Comptes des communes 2018-2025 » sur data.gouv.fr, annuelle) · Localisation des communes parrainantes (Conseil constitutionnel + API Géo ou IGN Admin Express) · Financement de campagne (CNCCFP, comptes publiés après décision ; 2027 seulement après l'élection) · Sondages flash après débat (instituts / médias commanditaires, selon publication) · Photos (Wikimedia Commons, licence CC à citer, ou kit presse de l'équipe) · Condamnations judiciaires : aucune source open data, saisie manuelle uniquement.

## 8. Stack

Next.js 15 (App Router, TypeScript strict) · PostgreSQL 18 (Neon) + Prisma · Tailwind, shadcn/ui, Lucide, Recharts, GeoJSON départements · Stripe Checkout + webhooks · Auth.js magic link via Resend · Vercel Cron · Claude Haiku pour l'extraction agenda/actus uniquement.

## 9. V2 : extension aux pays européens

L'application couvrira plus tard les élections des pays d'Europe. Préparation déjà en place : `Election.countryCode` (code pays ISO 3166-1 alpha-2, `FR` par défaut, indexé).

Points à adapter alors (listés, non traités à ce stade) :

- `ElectionType` : énumération propre à la France (présidentielle, législatives, européennes, municipales, départementales, régionales).
- `Municipality` et codes INSEE : référentiel communal français, clé `inseeCode`.
- Sources officielles par pays (équivalents du Journal officiel, du Conseil constitutionnel, du ministère de l'Intérieur, de l'INSEE, etc.).
- Langues de l'interface.
- Unicité de `Election.slug` par pays (`countryCode` + `slug`) à prévoir en V2.
