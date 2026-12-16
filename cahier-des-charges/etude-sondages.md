# Étude : module Sondages (14 déc. 2026, sans code)

Étape 1 seulement : étude, aucune ligne de code, aucune migration. Les 7 décisions de Pablo (§8) ont été prises le 14/12/2026 ; prochaine étape : 2 (migration).

Rappel des décisions déjà acquises (cahier §2, `etude-veille.md` décision 2A du 14/12/2026) : **tous** les sondages publiés sont affichés, sans sélection d'instituts ; une courbe de moyenne par candidat, chaque sondage en point ; filtre par institut ; comparaison de deux instituts ; pastille « i » sur la méthode ; 1er et 2nd tours strictement séparés ; aucun nouveau sondage publié la veille et le jour de chaque tour ; source = notices de la Commission des sondages, chaque sondage 2027 confirmé par Pablo avant d'entrer en base.

## 1. Règles légales (vérifiées le 14/12/2026)

Texte : loi n° 77-808 du 19 juillet 1977 modifiée (Légifrance, version en vigueur, lue via copie du 02/12/2026 ; https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000522846). Copie de la Commission : https://commission-des-sondages.fr/files/pdf/Loi77.pdf.

| Règle | Contenu | Conséquence pour l'app |
|---|---|---|
| Art. 1 | Les **simulations de vote réalisées à partir de sondages** liés au débat électoral sont assimilées à des sondages. | Notre moyenne peut être vue comme une simulation : on lui applique toutes les règles des sondages (mentions, réserve). Statut à faire confirmer par écrit par la Commission (déjà noté au cahier §6). |
| Art. 2 | Première publication : institut ; commanditaire **et acheteur s'il diffère** ; nombre de personnes interrogées ; dates de terrain ; texte intégral des questions ; mention « tout sondage est affecté de marges d'erreur » ; **marges d'erreur** ; droit de consulter la notice. Les questions et les marges peuvent être sur un site dont l'adresse est donnée. | Chaque sondage affiché porte ces mentions ou un lien direct vers sa notice. |
| Loi organique n° 2021-335 (présidentielle) | Les marges d'erreur doivent figurer à **toute** publication ou diffusion d'un sondage sur la présidentielle, pas seulement la première (rapport Sénat n° 354, 2020-2021, art. 3 bis : https://www.senat.fr/rap/l20-354/l20-35411.html). Texte exact à relire sur Légifrance au moment du code. | Marge d'erreur visible à côté de chaque score (décision 5). |
| Art. 3 | Notice déposée à la Commission **avant** publication, consultable par tous dès la publication. | Source fiable : on n'entre un sondage qu'une fois sa notice en ligne. |
| Art. 11 | La veille et le jour de chaque tour, interdits « par quelque moyen que ce soit » : publication, diffusion **et commentaire** de tout sondage. Présidentielle : à partir du **samedi 0 h** jusqu'à la fermeture du dernier bureau de métropole (20 h). Exception : les données mises en ligne avant peuvent rester en ligne et être commentées **si sont indiqués la date de première publication, le média et l'institut**. | 2027 : du samedi 17 avril 0 h au dimanche 18 avril 20 h, et du samedi 1er mai 0 h au dimanche 2 mai 20 h (heure de Paris). 2022 (test) : 9-10 avril et 23-24 avril 2022. En 2022, le communiqué de la Commission du 3 avril 2022 annonçait la même plage (« vendredi minuit »). |
| Art. 12 | Amende jusqu'à 75 000 €. Mise au point publique ordonnée par la Commission (art. 9). | Aucune tolérance : contrôles automatiques, pas de saisie libre. |

Remarque : l'ancien texte disait que l'interdiction visait aussi les sondages publiés avant la veille ; il a été remplacé (loi n° 2016-508) par l'exception ci-dessus. Seule la version en vigueur fait foi.

## 2. Source

**2027.** Notices de la Commission des sondages, thème « 2027 - Présidentielle » : https://commission-des-sondages.fr/notices/tag/14/2027-Presidentielle (293 notices au 14/12/2026, une page HTML par notice, `/notices/add/NNNN`). Le thème mélange intentions de vote et autres enquêtes (« Baromètre des personnalités », « Les Occitans et la laïcité ») : seules les **intentions de vote** entrent. Exemple vérifié : notice OpinionWay du 10/12/2026 (https://commission-des-sondages.fr/notices/add/2455) : institut, commanditaire, acheteur, terrain 8-9/12/2026, 944 inscrits sur 1 014, méthode, tableau des marges (± 1,4 à ± 3,2 points), **3 hypothèses de 1er tour avec les scores**. La notice suffit donc comme source unique (pas besoin de l'article du média). Aucun jeu officiel structuré.

Circuit 2027 (déjà décidé, `etude-veille.md`) : la veille lit la liste, ouvre chaque nouvelle notice, extrait mentions et scores, Pablo confirme, un script idempotent enregistre. Construit à la fin du module (étape 9 du §7), démarre à la mise en ligne (décision 6B).

**2022 (test).** Notices 2022 : https://commission-des-sondages.fr/notices/year/2022 (fichiers `/medias/fichiers/add/NNNN`, environ 380 sur l'année, tous thèmes ; les pages par thème 2022 renvoient 0 résultat). Les ressaisir à la main serait long. Jeu citoyen **NSPPolls** : data.gouv.fr (https://www.data.gouv.fr/datasets/intention-de-vote-election-presidentielle/, Licence Ouverte, « d'après les notices de la Commission des sondages ») ; fichier complet : https://raw.githubusercontent.com/nsppolls/nsppolls/master/presidentielle.csv, lu le 14/12/2026 :
- 8 863 lignes, **409 sondages** du 19/06/2020 au 22/04/2022, 12 instituts ;
- 1er tour : 558 hypothèses ; 2nd tour : 767 hypothèses (dont des duels avant le 1er tour : Macron/Le Pen, Macron/Pécresse…) ;
- colonnes : candidat, parti, intentions, erreur_sup, erreur_inf, id, institut, commanditaire, début et fin de terrain, échantillon, population, rolling, media, tour, hypothèse, sous_echantillon ;
- **pas de lien vers la notice** de chaque sondage, pas d'acheteur ;
- 35 noms au 1er tour, dont des personnalités jamais candidates ou retirées (Bertrand, Barnier, Montebourg, Taubira, Hollande…) et une ligne « autre » ;
- 182 sondages « rolling » (vagues quotidiennes qui se chevauchent : OpinionWay, Ifop) ; après la liste officielle (07/03/2022) : 189 sondages dont **64 OpinionWay** contre 11 Elabe ou 7 BVA.

## 3. Modèle de données (existant et changements à prévoir)

Tables déjà là (schéma, migration `init`) : `Poll` (un enregistrement = **une hypothèse** d'un sondage : institut, commanditaire, acheteur, terrain, échantillon, `marginOfError`, tour, `hypothesis`, `noticeUrl`, `sourceUrl`, `publishedAt` ; unicité élection + institut + terrain + tour + hypothèse) et `PollScore` (score d'un candidat, `candidateId` obligatoire). `DebatePollResult` (sondages flash après débat) relève du module Face-à-Face, hors périmètre.

Changements, selon les décisions :
1. **Personnalités testées non candidates** (décision 2) : `PollScore.candidateId` devient facultatif, ajout de `personName`, CHECK « exactement un des deux », comme `AllianceActor` (décision 5 Alliances du 14/12/2026).
2. **Marge d'erreur** (décision 5) : `marginOfError` (une seule valeur) ne suffit pas, la notice donne une fourchette selon le score.
3. **Regrouper les hypothèses d'un même sondage** : clé commune `pollGroup` (texte, par exemple le numéro de notice) pour compter « un sondage » et non « une hypothèse » dans la moyenne et dans les compteurs. Champ simple sur `Poll`, pas de nouvelle table.
4. **Média** : l'art. 11 exige le média de première publication ; `sponsor` (commanditaire) le donne dans la plupart des cas. Ajout d'un champ seulement si la confirmation montre des écarts.
5. **Moyenne** : calculée à la lecture côté serveur à partir des sondages (pas de table). Si le calcul devient lent, une table de cache serait une décision à part.

Fait le 14/12/2026 (étape 2) : migration `20261214130000_polls_person_group_base` (points 1 à 3 ; `intentionSampleSize` = base des intentions pour la marge 5B ; `marginOfError` supprimé).

Aucune nouvelle table. Toute migration : `npx prisma generate` dans la même ligne de commande que le script suivant.

## 4. Affichage proposé

Page `/[election]/sondages`, deux onglets séparés « 1er tour » et « 2nd tour » (jamais mélangés, jamais sur le même graphique).

- **En-tête** : nombre de sondages et d'instituts, date du dernier sondage, pastille « i » sur la méthode de la moyenne (texte unique dans `src/lib`, comme `ALLIANCE_METHOD_RULE`, `kind="method"`), pastille « i » règle officielle sur les mentions et sur la réserve (lien Légifrance).
- **Graphique 1er tour** : une courbe de moyenne par candidat, chaque sondage en point (même couleur, plus pâle), axe du temps, nom du candidat au bout de sa courbe (pas de légende à décoder). Survol ou toucher d'un point : institut, commanditaire, dates, échantillon, score, marge, lien notice. Ordre de la liste des candidats : par moyenne décroissante, égalités par ordre alphabétique (ordre factuel, pas de choix éditorial).
- **Filtre par institut** (cases, tous cochés par défaut) et **comparaison de deux instituts** : pour un candidat choisi, deux séries de points côte à côte, sans moyenne générale.
- **Hypothèses** : chaque hypothèse reste visible dans la fiche du sondage (« avec Philippe », « sans Attal »…), libellé tel que la notice l'écrit.
- **2nd tour** : un graphique par duel testé (liste des duels triée par nombre de sondages), deux courbes qui se complètent ; après le 1er tour, seul le duel réel reste en tête.
- **Liste de tous les sondages** (sous le graphique) : un bloc par sondage avec les mentions de l'art. 2 et ses scores, du plus récent au plus ancien. Rien n'est masqué ou trié selon un parti.
- Paywall : aperçu public (compteurs, date de mise à jour, 2 premières lignes), données complètes filtrées côté serveur (règle CLAUDE.md §4).
- Graphique : Recharts 3.11.3 (stack imposée, CLAUDE.md §3), installé à l'étape 5.
- Moyenne affichée seulement si au moins 3 instituts différents dans la fenêtre ; sinon « Pas assez de sondages pour une moyenne » (points seuls). Seuil proposé, à confirmer avec la décision 3.

## 5. Neutralité : risques repérés

| Risque | Exemple | Parade |
|---|---|---|
| Un institut très fréquent pèse plus que les autres | 64 vagues OpinionWay contre 11 Elabe après le 07/03/2022 | Décision 3 |
| Un sondage à nombreuses hypothèses pèse plus | 3 hypothèses dans la notice OpinionWay du 10/12/2026 | Décision 4 |
| Retirer des personnalités testées efface une partie de l'opinion | Bertrand, Montebourg en 2021 ; Philippe, Attal en 2026 | Décision 2 |
| Couleurs qui suggèrent un camp | Deux candidats de la même famille, même couleur | Décision 6 |
| Sélection ou mise en avant | « Sondage du jour » choisi par nous | Aucune mise en avant : ordre chronologique et ordre des moyennes seulement |
| Commentaire pendant la réserve | Titre généré (`Headline`) sur un sondage la veille du vote | Réserve : aucun titre, aucune alerte sur les sondages pendant la plage (décision 7) |

## 6. Reprise 2022 pour tester (selon la décision 1)

Import idempotent par script, comme les parrainages : correspondance des 12 candidats 2022 par nom, les autres noms en personnalités (décision 2) ; contrôles avant écriture : somme des scores de chaque hypothèse entre 98 et 102 %, aucune date de terrain après la publication, aucun doublon sur la clé d'unicité, chaque institut et commanditaire non vide ; contrôle sur échantillon : 20 sondages tirés au hasard comparés à leur notice 2022 (scores, dates, échantillon), écarts listés dans le rapport ; arrêt si un écart.

### Fait le 14/12/2026 (étape 3)

Script `scripts/import-sondages-2022.ts` : flux JSON NSPPolls figé au commit `52ed846` (24/04/2022 20:31:23 UTC, empreinte SHA-256 contrôlée), qui donne le lien de notice de chaque sondage. Résultat : 407 sondages, 1 320 hypothèses (1er tour 556, 2nd tour 764), 8 828 scores (7 647 des 12 candidats, 1 181 de 25 personnalités). Deux passages sans doublon (base locale).

Décisions de Pablo du 14/12/2026 : anomalies (option A) : 3 fragments d'hypothèse en double écartés (Montebourg seul à 0 dans deux rolling OpinionWay de janvier 2022 ; Roussel seul dans l'hypothèse Bertrand d'Ifop, juin 2020) ; 2 rolling OpinionWay sans lien de notice écartés (19/01 et 08/04/2022) ; Redfield & Wilton d'avril 2021 gardé malgré un total de 96 %. Commanditaire absent (23 sondages : 21 Cluster17, 2 Atlas, 1 Redfield & Wilton) : vide, « Non communiqué » (option A). Échantillon : nombre + population telle que publiée (`samplePopulation`, option A) : chez NSPPolls, l'échantillon est celui de la population de référence (311 « Inscrits », 93 « Certains d'aller voter », 3 « Français de plus de 18 ans »), pas toujours le total interrogé.

`publishedAt` = date de la version du fichier NSPPolls (la date de première publication de chaque sondage n'y figure pas ; validé par Pablo le 14/12/2026, option A : aucune « date de 1re publication » affichée pour 2022). Validé par Pablo le 14/12/2026 (option A) : candidat non nommé d'un parti (33 scores Ipsos et Ifop 2021) enregistré sous le libellé du parti tel que publié (« EE-LV », « Les Républicains », « « ext. gauche » »).

Contrôle sur 20 sondages tirés au hasard (graine 20261214), comparés à leur notice sur le site actuel de la Commission (`/medias/fichiers/add/NNNN`, retrouvé par le numéro de notice) : scores publiés identiques pour 19 sur 19 vérifiables (Elabe, Harris Interactive ×4, OpinionWay ×7, Ifop ×3, Cluster17, Ipsos ; colonne « PUBLIE » pour OpinionWay) ; la notice Odoxa / L'Obs (09/2021) ne contient pas de scores. Institut et dates : identiques. Écarts de forme, sans effet sur les scores : chez NSPPolls, l'acheteur d'OpinionWay (Kea Partners) est ajouté aux commanditaires ; l'échantillon est celui de la population de référence (voir ci-dessus). Les liens de notice de NSPPolls sont les anciennes adresses du site de la Commission, qui renvoient aujourd'hui à la liste des notices (point ouvert : remplacer par les adresses actuelles).

### Fait le 14/12/2026 (étape 4)

`src/lib/poll-average.ts` (calcul pur, sans base) et `src/lib/polls.ts` (lecture : 1er tour par sujet, 2nd tour par duel, chaque duel calculé sur ses seuls sondages). Règles appliquées : un point par sujet et par sondage = moyenne de ses hypothèses (4A) ; fenêtre de 30 jours finissant le jour de la moyenne, inclus, sur la date de fin de terrain ; un institut = une voix, son sondage le plus récent qui teste le sujet (3A) ; plusieurs sondages d'un même institut finis le même jour (7 paires Ipsos vague et rolling) comptent ensemble pour une voix (moyenne), choix de Claude à valider ; moyenne affichée à partir de 3 instituts (`AVERAGE_MIN_INSTITUTES`, validé par Pablo le 14/12/2026, option A). Vérification : Macron, Le Pen et Mélenchon au 15/11/2021, au 01/02/2022 et au 08/04/2022 (par exemple 26,44 / 23,19 / 17,05 % sur 11 instituts au 08/04/2022), identiques à 4 décimales à un calcul indépendant fait en Python sur le fichier source.

### Fait le 14/12/2026 (étape 5)

Page `/[election]/sondages` (1er tour), lien « Sondages » du menu activé, section « Sondages » de la page « Sources et crédits » (ancre `sondages`). En-tête : nombre de sondages et d'instituts, date du dernier terrain, pastille « i » méthode (`POLL_METHOD_RULE`), pastille « i » règle officielle (loi n° 77-808, Légifrance), icône source. Graphique (`src/components/poll-chart.tsx`) : chaque sondage en point pâle, courbe de moyenne à la couleur de la famille, nom au bout de la courbe, noms écartés automatiquement pour ne pas se chevaucher (trait fin vers la courbe) ; graduations par trimestre ; survol d'un point : institut, commanditaire, dates de terrain, échantillon et population, score (« moyenne de ses N hypothèses » si plusieurs). Marge et lien notice ne sont pas dans la bulle (la marge dépend de l'hypothèse, la base des intentions varie d'une hypothèse à l'autre dans 61 sondages 2022 ; un lien dans une bulle de survol n'est pas cliquable) : ils sont dans la fiche du sondage, sous le graphique. Sous le graphique : moyennes du jour du dernier terrain (avec nombre d'instituts ou « pas de moyenne (moins de 3 instituts) »), puis sujets plus testés depuis 30 jours avec la date de leur dernier sondage, puis « Tous les sondages » du plus récent au plus ancien, 20 par page : institut, commanditaire (ou « commanditaire non communiqué »), lien notice, terrain, échantillon et population, acheteur, chaque hypothèse avec score ± marge (95 %). Choix de Claude validés par Pablo le 14/12/2026 (option A) : le graphique ne montre que les sujets testés dans les 30 jours qui finissent au dernier sondage (les autres sont listés dessous) ; personnalités non candidates en gris et en italique (`--faint`), mention « en gris » affichée seulement si une personnalité est sur le graphique ; « Jean Lassalle » (sans étiquette) a un gris proche. Vérifié en 1280 px, clair et sombre, sur base locale (2022 : 349 sondages du 1er tour, 18 pages sans erreur ; 2017 et 2027 : « Aucun sondage enregistré ») ; tsc et lint OK.

### Fait le 14/12/2026 (étape 6)

Onglets « 1er tour » (`/[election]/sondages`) et « 2nd tour » (`/[election]/sondages/second-tour`), jamais sur le même graphique. 2nd tour : un graphique par duel testé (2022 : 12 duels, 354 sondages), chaque duel calculé sur ses seuls sondages, axe de 0 à 100 % identique pour tous les duels (pas d'axe tronqué qui grossirait un écart), duels du plus testé au moins testé puis par nom, moyennes au dernier sondage du duel ; un duel sans moyenne (moins de 3 instituts) n'a pas de graphique et figure dans « Duels peu testés », chaque sondage listé (institut, date, scores ; choix de Pablo du 14/12/2026, option A) ; puis liste paginée de tous les sondages du 2nd tour (libellés d'hypothèse tels que publiés, fautes de frappe comprises). Le duel réel en tête après le 1er tour attend les résultats officiels (aucun enregistré). Éléments communs des deux onglets regroupés dans `src/components/poll-parts.tsx`. Vérifié en 1280 px, clair et sombre, 18 pages de liste sans erreur ; tsc et lint OK.

### Fait le 14/12/2026 (étape 7)

Filtre « Instituts affichés » sur les deux onglets : cases (toutes cochées par défaut), formulaire envoyé au serveur (`?institut=` répété), sans JavaScript ; il filtre les points des graphiques, les duels peu testés et la liste des sondages, mais pas la courbe : la moyenne reste celle de tous les instituts, et c'est écrit à côté du filtre (choix de Pablo du 14/12/2026, option A, pour qu'on ne puisse pas fabriquer une moyenne choisie et la présenter comme celle de l'Observatoire). « Comparer deux instituts » (1er tour) : un sujet (encore testé ou non) et deux instituts (`?sujet=&institutA=&institutB=`), les sondages de chaque institut en points reliés par date, couleurs neutres (encre et gris), sans moyenne. Le filtre et la comparaison se conservent l'un l'autre et dans la pagination. Vérifié en 1280 px, clair et sombre ; tsc et lint OK.

### Fait le 14/12/2026 (étape 8)

`src/lib/electoral-reserve.ts` : plages de réserve calculées depuis `Election.round1Date` / `round2Date` (samedi 0 h → dimanche 20 h, heure de Paris, changement d'heure compris) ; aucune plage si la date n'est connue qu'au mois près. Plages vérifiées : 2022 = 8/04 22:00 UTC → 10/04 18:00 UTC et 22/04 22:00 → 24/04 18:00 ; 2027 = 16/04 22:00 → 18/04 18:00 et 30/04 22:00 → 02/05 18:00 ; bornes testées à la seconde (début inclus, fin exclue). Pendant une plage, les deux onglets ne lisent que les sondages publiés avant son début (`Poll.publishedAt`) : moyenne et liste figées, bandeau rouge (dates de la plage, lien Légifrance), date de 1re publication affichée sur chaque sondage. Test visuel avec une date simulée et des dates de publication fictives sur la base locale (non commités). Limite : pour 2022, `publishedAt` est la date du fichier NSPPolls (décision du 14/12/2026), sans effet puisque la réserve 2022 est passée ; pour 2027, `publishedAt` devra être la date de 1re publication (étape 9). Aucun titre ni alerte sur les sondages n'existe encore ; ils devront appliquer la même règle. Page sans sondage : « Aucun sondage publié pour la Présidentielle 2027 pour l'instant » et lien vers les sondages de la dernière élection qui en a (choix de Pablo du 14/12/2026, option A).

### Refonte du 1er tour (14/12/2026, piste B)

Pablo a jugé la page trop brute. Trois pistes ont été maquettées sur les chiffres 2022 (https://claude.ai/artifact/N49fKSV5Gu8NnBbXmYqJiN). Il a d'abord choisi A, puis B (une carte par candidat), en ajoutant deux demandes : comparer jusqu'à 3 candidats, et voir leurs sondages en colonnes avec leur photo.

Ce qui est fait, de haut en bas de la page :

- **Cartes** : une carte par sujet encore testé, de la plus haute à la plus basse moyenne. Chaque carte montre la photo, la moyenne, la variation sur 30 jours, la petite courbe des 6 derniers mois à son échelle propre, le plus bas et le plus haut des sondages des 30 derniers jours, et le nombre d'instituts.
- **Comparer des candidats** : une case « Comparer » sur chaque carte (`?candidat=`, 3 au maximum, l'excédent est ignoré avec une mention). La sélection donne les photos, puis les scores dans les 12 derniers sondages qui testent au moins l'un d'eux, en colonnes groupées par sondage. Les couleurs sont celles des familles, ou des gris neutres si deux candidats ont la même.
- **Comparaison, ajout du 14/12 (demande de Pablo)** : la moyenne actuelle en % s'affiche à droite de chaque nom sélectionné (« pas de moyenne » sinon), et trois types de graphique au choix (`?graphe=`) : colonnes (par défaut), courbes (moyennes seules) ou points (moyennes et chaque sondage), sur la période réglée pour « Évolution ».
- **Lecture au survol (14/12, demande de Pablo)** : sur tous les graphiques à courbes (1er tour, comparaison, 2nd tour), le survol de n'importe quel endroit affiche la date pointée, la moyenne de chaque sujet ce jour-là, et les sondages terminés ce jour-là pour le sujet le plus proche du curseur (institut, commanditaire, terrain, échantillon, score).
- **Masquer/afficher et zoom (14/12, décision A de Pablo)** : au-dessus du graphique « Évolution », une pastille par candidat le masque ou l'affiche ; dès qu'un candidat est masqué, l'axe des %, qui part toujours de 0, se resserre sur les candidats affichés (graduation 1, 2, 5 ou 10 points). « Tout afficher » revient à la vue complète.
- **Sélection de candidats (14/12, demande de Pablo)** : plus de limite à 3 (lien « Comparer tous les candidats » ; au-delà de 3, 6 sondages en colonnes et couleurs de famille). Cliquer sur le nom d'une carte sélectionne ce seul candidat : moyenne, graphique au choix et historique complet de ses sondages (paginé). Tant qu'une sélection existe, le graphique « Évolution » ne montre que les candidats sélectionnés. L'axe des % des graphiques du 1er tour part de 0 et s'ajuste à la plus haute valeur affichée.
- **2nd tour, même présentation (15/12, demande de Pablo)** : une carte par duel, du plus testé au moins testé (dernière moyenne de chaque candidat, variation sur 30 jours, petite courbe commune des 6 derniers mois de test ; un duel sans moyenne montre son dernier sondage). Un clic ouvre le duel (`?duel=`, par défaut le plus testé) : 12 derniers sondages en colonnes, courbes ou points avec choix de période, puis l'historique paginé du duel. La liste de tous les sondages devient compacte (chaque duel du sondage sur une ligne). Le filtre par institut est replié.
- **Après le 1er tour (15/12, décision A de Pablo)** : à partir du dimanche du 1er tour à 20 h (heure de Paris), le vrai duel passe seul en tête (« Le duel du 2nd tour ») et les duels hypothétiques publiés pendant la campagne restent consultables dans une section repliée « Duels testés avant le 1er tour ». Le vrai duel est déduit des données : le seul duel dont un sondage finit son terrain après le jour du vote ; tant qu'il n'y en a pas un et un seul, tous les duels restent affichés.
- **Export Excel (15/12, demande de Pablo)** : lien « Télécharger les données (Excel) » sur les deux onglets (`/api/sondages/export`). Onglet « À lire » (périmètre, méthode, date) ; onglet « Sondages » : une ligne par score de chaque hypothèse (institut, commanditaire, dates de terrain, échantillon et population, base des intentions, hypothèse, candidat ou personnalité, famille indicative, score, marge à 95 %, notice, source) ; onglet « Moyennes » : date, sujet, moyenne, nombre d'instituts (tous instituts). Le fichier suit la sélection de la page (candidats au 1er tour, duel au 2nd tour, avec un lien « tous les duels ») et la réserve électorale. Ouvert à tous jusqu'au branchement du Pass Pro.
- **Export Excel « prêt à analyser » (15/12, décisions de Pablo : classeur A, puis graphiques + Instituts A)** : le fichier devient un classeur construit pour un cabinet. Synthèse : titre, situation, périmètre, une ligne par candidat (statut, famille indicative, moyenne 30 j avec barre de données, variation 30 j en vert/rouge, plus bas et plus haut des sondages 30 j, nombre de sondages et d'instituts ; au 2nd tour une ligne par candidat de chaque duel), puis deux graphiques en image (évolution des moyennes sur 180 jours, nom et valeur en bout de courbe ; classement en barres au 1er tour, barre partagée par duel au 2nd tour). Évolution : moyenne jour par jour, un sujet par colonne. Sondages : un sondage par ligne (2nd tour : un duel par ligne), filtres. Instituts : écart moyen de chaque institut à notre moyenne le jour de la fin de son terrain (positif = mesure plus haute que la moyenne ; ce n'est pas un jugement de qualité), puis dernier score publié. Détail : une ligne par score avec toutes les mentions. Méthode : onglets, méthode de la moyenne, familles, réserve. Images dessinées en SVG et converties en PNG côté serveur (@resvg/resvg-js, police Inter).
- **Page de garde de l'export (15/12, demande de Pablo)** : premier onglet « Page de garde » aux couleurs de l'app (drapeau, nom en Archivo, élection, filet noir), titre du tour, date et heure d'export (heure de Paris), situation, périmètre, instituts, sommaire des onglets et rappel de la méthode ; image, avec titre, date et périmètre repris en texte dessous.
- **Onglets lisibles (15/12, décision B de Pablo)** : chaque onglet Évolution, Sondages, Instituts commence par un titre, une phrase d'explication et un graphique (moyenne sur toute la période ; tous les sondages en points avec la moyenne ; un point par institut selon son écart). Évolution : une ligne par semaine (lundi). Sondages : regroupés par mois, ligne de mois qui rappelle les colonnes, seulement les sujets du tableau. Couleurs écrites dans les cases : en-têtes aux couleurs des familles, fond plus foncé pour un score plus haut, écarts bleu/orange (jamais rouge/vert : pas de jugement), instituts de moins de 5 sondages en gris. Les données complètes restent dans Détail.
- **Durée de la moyenne et dates libres (16/12, décision A de Pablo)** : réglage « Moyenne sur 30 / 60 / 90 / 120 jours » (`?moyenne=`, 30 par défaut ; la règle « un institut = une voix, dernier sondage par institut dans la fenêtre, 3 instituts minimum » ne change pas, seule la durée de la fenêtre change) et période libre « du… au… » (`?du=&au=`) en plus des boutons 3 mois / 6 mois / tout (un clic sur l'un d'eux efface les dates). Les deux s'appliquent aux graphiques des deux tours et à l'export Excel (Synthèse « situation au » dernier jour de la période, Évolution, Sondages, Instituts limités à la période ; la page de garde indique période et durée de moyenne).
- **Évolution** : graphique commun limité à 3 mois par défaut (`?periode=6m|tout`), courbes seules. Les points des sondages n'apparaissent que sur demande (`?points=1`). Le filtre par institut est replié.
- **Comparer deux instituts** : repliée.
- **Tous les sondages** : liste compacte, une ligne par sondage avec les 5 premiers sujets en colonnes. « Détail » déplie la fiche complète.

Le 2nd tour est inchangé.

## 7. Plan en étapes

1. Étude (ce document) et décisions de Pablo.
2. Migration (décisions 2, 5, regroupement des hypothèses).
3. Import 2022 et contrôles.
4. Calcul de la moyenne (`src/lib`), avec vérification à la main sur 3 dates et 3 candidats.
5. Écran 1er tour (graphique, liste des sondages, pastilles).
6. Écran 2nd tour (duels).
7. Filtre et comparaison d'instituts.
8. Réserve légale (décision 7) et test des plages 2022 et 2027.
9. Branchement 2027 : lecture des notices par la veille, confirmation par Pablo, script d'enregistrement.

### Fait le 16/12/2026 (étape 9, sondages déjà publiés)

Décisions de Pablo du 16/12/2026 : import immédiat en un lot validé (A) ; candidats déclarés en couleur, autres personnalités en gris (A) ; Odoxa lu dans le rapport de l'institut quand la notice ne donne pas les scores (A) ; « < 1 » enregistré à 0 et affiché « < 1 % » (A) ; lot validé avec ses 7 propositions (A) ; familles des partis sans nuance officielle proposées par Claude (B) puis validées (A). Détail dans `SUIVI.md` §1.

- Lecture : 296 notices du thème « 2027 - Présidentielle » ; 84 notices d'intentions de vote retenues (83 sondages, 459 hypothèses : 348 au 1er tour, 111 duels), de mars 2023 au 15/12/2026 ; score = colonne que l'institut désigne comme publiée ; chaque hypothèse totalise 100 % (97 à 103 accepté pour les arrondis). Notices écartées : potentiel électoral, primaire, stature, autres sujets, question ouverte, sous-population.
- Données : `scripts/data/sondages-2027.json` (une entrée par sondage, une notice et une source par hypothèse) ; `scripts/data/candidats-2027.ts` (16 candidats déclarés, liste LCP du 3/12/2026, familles).
- Écran : « < 1 % » sans marge ; lien « Notice de cette hypothèse » quand un sondage a deux notices ; lien « Rapport de l'institut » quand les scores viennent du rapport ; page Sources : sondages lus dans leur notice, rapports Odoxa un par un ; export : « < 1 » et statut « Candidat déclaré ».
- Reste : lecture automatique des nouvelles notices par la veille (démarre à la mise en ligne, décision 6B), mise à jour des candidats déclarés jusqu'à la liste officielle.

## 8. Décisions à prendre (posées une par une)

1. **Source des sondages 2022 pour tester** — A : NSPPolls complet (409 sondages, Licence Ouverte) + contrôle de 20 sondages contre les notices ; B : NSPPolls après la liste officielle seulement (189 sondages) ; C : ressaisie à la main depuis les notices. Reco A. **Choix de Pablo (14/12/2026) : A.**
2. **Personnalités testées qui ne sont pas candidates** — A : un nom en texte, comme dans Alliances ; B : les créer comme candidats avec un statut « testé » ; C : ne garder que les candidats. Reco A. **Choix de Pablo (14/12/2026) : A.**
3. **Calcul de la moyenne sur 30 jours** — A : un institut = une voix (son dernier sondage dans la fenêtre) ; B : tous les sondages comptent pareil ; C : pondération par taille d'échantillon et ancienneté. Reco A. **Choix de Pablo (14/12/2026) : A.** **Précisé le 16/12/2026 (option A de Pablo)** : la voix d'un institut est la moyenne de tous ses sondages de la fenêtre, et non plus son seul dernier sondage, pour que 60, 90 et 120 jours changent réellement la moyenne.
4. **Plusieurs hypothèses dans un sondage** — A : un seul point par candidat et par sondage (moyenne de ses hypothèses) ; B : chaque hypothèse compte comme un sondage ; C : pas de courbe avant la liste officielle des candidats. Reco A. **Choix de Pablo (14/12/2026) : A.**
5. **Marge d'erreur** — A : fourchette de la notice (minimum et maximum) ; B : marge de chaque score calculée avec la formule utilisée par les notices ; C : les deux. Reco B : même calcul que les notices (niveau de confiance 95 %), possible pour 2022 comme pour 2027, comparé à la notice à chaque confirmation ; le champ `marginOfError` devient inutile. **Choix de Pablo (14/12/2026) : B.**
6. **Couleurs des courbes** — A : couleur de famille (comme Parrainages) + nom au bout de la courbe ; B : toutes grises, couleur seulement pour le candidat choisi ; C : palette neutre sans lien politique. Reco A : même code couleur que le reste de l'app (classement indicatif déjà validé), le nom au bout de la courbe distingue deux candidats de la même famille. **Choix de Pablo (14/12/2026) : A.** Reste à voir à l'étape 5 : couleur d'une personnalité testée non candidate (pas de famille enregistrée ; proposition : gris neutre).
7. **Réserve légale (samedi 0 h → dimanche 20 h)** — A : page visible mais figée automatiquement selon les dates, avec la date de dernière mise à jour et la mention de la loi ; B : module masqué pendant la plage ; C : interrupteur manuel (`ELECTORAL_RESERVE_MODE`). Reco A, plus une demande écrite à la Commission sur le statut de la moyenne. **Choix de Pablo (14/12/2026) : A.** La variable manuelle `ELECTORAL_RESERVE_MODE` du cahier est abandonnée.

## Sources consultées le 14/12/2026

- Loi n° 77-808, version en vigueur : https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000522846
- Commentaire des règles 2022 (art. 2, 3, 11, 12 ; communiqué du 3 avril 2022) : https://www.actu-juridique.fr/ntic-medias-presse/election-presidentielle-gare-au-respect-des-regles-en-matiere-de-sondages/
- Marges d'erreur à la présidentielle (loi organique n° 2021-335) : https://www.senat.fr/rap/l20-354/l20-35411.html
- Notices 2027 : https://commission-des-sondages.fr/notices/tag/14/2027-Presidentielle ; exemple : https://commission-des-sondages.fr/notices/add/2455
- Notices 2022 : https://commission-des-sondages.fr/notices/year/2022
- NSPPolls : https://www.data.gouv.fr/datasets/intention-de-vote-election-presidentielle/ et https://raw.githubusercontent.com/nsppolls/nsppolls/master/presidentielle.csv
- Exemple d'agrégateur 2027 (méthode, hypothèses) : https://about.contexte.com/qui-sommes-nous/notre-actualite/comment-nous-avons-bati-notre-agregateur-de-sondages-de-la-presidentielle-2027
