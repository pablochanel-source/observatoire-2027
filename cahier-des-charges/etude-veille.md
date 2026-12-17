# Étude : veille automatique des données (14 déc. 2026, sans code ; décisions de Pablo au §4)

> Étude sans code : aucune tâche planifiée installée (décision 6B : démarrage à la mise en ligne de l'app). Décisions déjà acquises : veille d'actualité toutes les 2-3 h (fréquence B), notification sur le téléphone de Pablo dans le projet Claude, rien n'entre dans l'app sans son accord ; sources d'actualité validées : AFP via Le Monde, Le Figaro, Libération (rubrique politique), Public Sénat, LCP, sites et comptes officiels des partis, Conseil constitutionnel. Parrainages 2027 : déjà décidé le 11/12/2026 (etude-parrainages.md §7, 9.5).

## 1. Deux mécanismes distincts

| | A. Veille éditoriale (Claude, dans le projet) | B. Import automatique (l'app, Vercel Cron) |
|---|---|---|
| Pour quoi | Faits annoncés dans un texte (article, communiqué, décision) : alliances, candidatures, retraits, débats, agenda, programmes | Fichiers officiels structurés (CSV, XML) : parrainages, résultats, élus, populations |
| Qui lit | Claude, via une tâche planifiée du projet | Un script de l'app (Route Handler appelé par Vercel Cron) |
| Sortie | Notification sur le téléphone : fait, citation courte, lien, date de publication ; Pablo répond « oui » / « non » | Données en base, avec contrôles ; alerte courriel (Resend) si anomalie, import arrêté |
| Entrée en base | Après « oui » : Claude prépare un script d'insertion (ou une PR) ; Pablo lance une commande | Automatique si les contrôles passent |
| Coût | Un passage de Claude toutes les 2-3 h (8 à 12 par jour) | Vercel Pro (déjà décidé pour les parrainages) |

Règle proposée : tout ce qui vient d'un **texte** passe par A (confirmation) ; tout ce qui vient d'un **fichier officiel structuré** passe par B (automatique + contrôles). Les deux n'existent pas encore : A peut démarrer tout de suite (rien à déployer), B demande que l'app soit en ligne.

## 2. Tableau par module

Légende : **C** = confirmation de Pablo ; **Auto** = automatique avec contrôles ; ⚠ = source officielle ajoutée (nécessaire, ne touche pas aux sources d'actualité).

| Module | Quoi surveiller | Source | Méthode d'extraction | Fréquence | C / Auto |
|---|---|---|---|---|---|
| **Alliances et ralliements** | Soutiens, fusions, accords, retraits, désistements ; démentis et confirmations d'un événement déjà enregistré | Sources d'actualité validées | Flux RSS des rubriques politique + pages communiqués des partis ; Claude lit, repère, cite, relie à l'événement précédent (`previousEventId`) | 2-3 h (décidé) | **C** |
| **Calendrier de l'élection** | Décret de convocation (dates des tours), date limite des présentations, liste officielle des candidats (~26/03/2027), décisions du Conseil constitutionnel | Conseil constitutionnel (validé) + ⚠ Journal officiel, données ouvertes DILA « JORF » (XML quotidien, Licence ouverte, https://www.data.gouv.fr/datasets/jorf-les-donnees-de-l-edition-lois-et-decrets-du-journal-officiel) | Recherche quotidienne dans le JO du jour (mots « élection du Président de la République ») ; Claude extrait dates + NOR + lien | Quotidien (JO) ; Conseil constitutionnel avec la veille 2-3 h | **C** (rare, structurant : `Election`, `Candidate.status = OFFICIEL`) |
| **Candidats** | Déclarations de candidature, retraits, investitures par un parti | Sources d'actualité validées | Comme Alliances ; création d'une fiche `Candidate` (statut DECLARE) | 2-3 h | **C** |
| **Parrainages** | Publications du Conseil constitutionnel (mardi et jeudi) | Conseil constitutionnel, fichier sur data.gouv.fr (adresse stable) | Téléchargement CSV, import, contrôles (retraits > 1 % = arrêt) | Déjà décidé : 1 h, et 15 min mardi et jeudi 17 h-22 h | **Auto** (décidé 11/12) ; candidat inconnu = **C** |
| **Sondages** | Chaque nouveau sondage publié : institut, commanditaire, acheteur, dates de terrain, échantillon, marge d'erreur, scores, hypothèse, tour | ⚠ Commission des sondages : notices par sondage, liste par thème « 2027-Présidentielle » (https://www.commission-des-sondages.fr/notices/tag/14/2027-Presidentielle) ; **aucun jeu officiel structuré** | Lecture de la liste des notices, ouverture de chaque nouvelle notice (fichier de l'institut), extraction des mentions et des scores | 2-3 h (même passage que la veille) ; 2×/jour suffit | **C** (décision 2A : tous les sondages affichés) ; gel automatique 17-18/04 et 1-2/05 (`ELECTORAL_RESERVE_MODE`) |
| **Agenda TV / radio / meetings** | Passages annoncés, confirmations, replays | Sources d'actualité validées + agendas publiés sur les sites des partis | Claude lit et remplit `MediaAppearance` (Annoncé / Confirmé, horaire `null` si absent) | 2-3 h ; replay le lendemain | **C** |
| **Débats et Face-à-Face** | Débats annoncés (chaîne, date, participants), sondages flash après débat | Sources d'actualité validées ; sondage flash = notice de la Commission des sondages | Comme Agenda ; résultat flash comme un sondage | 2-3 h ; soir de débat : passage à J+1 matin | **C** |
| **Programmes (comparateur)** | Publication ou modification d'un programme, nouvelle mesure chiffrée | Sites officiels des candidats et des partis (validé) | Copie datée de la page programme, comparaison avec la précédente ; Claude résume le changement | Quotidien | **C** (chaque mesure : thème, chiffrage ou `null`) |
| **Temps de parole Arcom** | Chaque relevé publié | ⚠ Arcom, publications sur arcom.fr pendant la campagne ; 2022 publié en données ouvertes après coup (https://www.data.gouv.fr/datasets/temps-de-parole-des-candidats-election-presidentielle-2022/) | Téléchargement du fichier du relevé (format 2027 à vérifier au 1er relevé), import `ArcomMetric` | Veille 2-3 h repère la publication | **C** pour le 1er relevé (format), puis **Auto** |
| **Résultats (soirs de vote)** | Participation, résultats national et par commune, 18/04 et 02/05 | ⚠ Ministère de l'Intérieur (data.gouv.fr ; 2024 : résultats publiés la nuit même) | Téléchargement des fichiers publiés, import `ElectionResult`, `Turnout` ; contrôle somme des voix | Toutes les 15 min de 20 h à 2 h les soirs de vote, puis définitifs | **Auto** ; résultats proclamés par le Conseil constitutionnel = **C** |
| **Patrimoine** | Déclarations des candidats (publiées avec la liste officielle) | Conseil constitutionnel / Journal officiel (déjà dans le cahier) ; HATVP données ouvertes pour les élus | Lecture du document, chiffres clés, `verificationStatus = NON_VERIFIE` | Une fois (fin mars 2027) | **C** |
| **Financement de campagne** | Décisions de la CNCCFP | CNCCFP (déjà dans le cahier) | Lecture des décisions | Après l'élection | **C** |
| **Condamnations** | Condamnations définitives | Aucune source ouverte (cahier) ; repérées par la veille d'actualité | Signalement seulement ; saisie manuelle après vérification de la décision | 2-3 h | **C** (toujours) |
| **Ma commune / élus** | Maires et conseillers, nuances | RNE (data.gouv.fr, ministère de l'Intérieur) | Téléchargement CSV, import | Mensuel | **Auto** |
| **Population, budgets** | Populations légales, comptes des communes | INSEE ; DGFiP / OFGL (data.gouv.fr) | Téléchargement, import | Annuel | **Auto** |
| **À la une (titre IA)** | Seuils franchis (500 parrainages, retrait d'un candidat, écart hors marge) | Données internes | Règle dans l'app, titre en BROUILLON | À chaque import | **C** (déjà prévu : relu avant publication) |

## 3. Comment Claude extrait (mécanisme A)

1. Tâche planifiée du projet toutes les 2-3 h (heures de Paris, par exemple 7 h à 23 h).
2. Lecture des flux RSS des rubriques politique (Le Monde, Le Figaro, Libération, Public Sénat, LCP), des pages communiqués des partis, des pages actualités du Conseil constitutionnel et de la liste des notices de la Commission des sondages. Adresses exactes des flux à relever et tester une par une à l'installation (non vérifiées ici : les sites ne répondent pas depuis cet environnement).
3. Filtre : ne garde que ce qui touche un module (mots clés + candidats et partis connus), dédoublonne (même fait repris par plusieurs titres = un seul signalement, la source d'origine en premier : communiqué du parti ou dépêche AFP).
4. Une seule notification par passage, et rien si rien de nouveau. Chaque fait : module, phrase de résumé, citation courte, lien, date de publication, ce qui serait enregistré (table, champs).
5. Après « oui » : script d'insertion idempotent (comme les imports 2022) ou PR ; Pablo lance une commande. « Non » : fait mémorisé comme refusé, plus jamais signalé.
6. Rien n'est recopié des articles au-delà d'une citation courte : en base, uniquement le fait, le lien et la date (droit d'auteur et droits voisins de la presse).

## 4. Décisions de Pablo (14/12/2026)

1. **A** : un fait tiré d'un texte passe par la confirmation de Pablo ; un fichier officiel structuré est importé automatiquement, avec contrôles et alerte.
2. **A** : sondages lus dans les notices de la Commission des sondages, chacun confirmé par Pablo. Neutralité : l'app affiche **tous** les sondages publiés, sans sélection d'instituts ; courbe de moyenne par candidat, chaque sondage en point, filtre par institut, comparaison de deux instituts, pastille « i » expliquant la méthode de la moyenne, aucun nouveau sondage publié la veille et le jour de chaque tour (cahier §2).
3. **A** : Journal officiel lu chaque jour en données ouvertes DILA « JORF ».
4. **A** : Google News RSS retiré ; seules les sources d'actualité validées sont suivies.
5. **A** : sites et communiqués des partis suivis ; une déclaration sur un réseau social n'est retenue que si un média validé la reprend ; pas d'API X.
6. **B** : rien n'est lancé avant la mise en ligne de l'app ; toute la veille (A et B) démarre d'un coup à ce moment-là.

Reste à faire à l'installation : relever et tester une par une les adresses des flux RSS ; vérifier le format des relevés Arcom 2027 au 1er relevé. Point ouvert : rôle de Claude Haiku dans l'app (CLAUDE.md §3), la veille éditoriale passant par Claude dans le projet.

## 5. Construction (17/12/2026)

Décision de Pablo du 17/12/2026 (option A) : la veille est une tâche Claude dans le projet (pas de Vercel Cron, pas de table « en attente », pas d'écran d'administration).

- `scripts/veille.ts` : relève les nouveautés et les affiche en JSON, sans rien écrire en base. Sondages : nouvelles notices du thème « 2027 - Présidentielle » (signalées « intentions de vote » si le titre porte « IV ») ; actualité : articles des flux RSS vérifiés qui parlent de la présidentielle et d'un événement suivi (candidature, ralliement, retrait, accord, parrainage, décret…). `--marquer` enregistre les éléments signalés dans l'état (`/mnt/project-files/veille/vus.json`, hors dépôt ; au premier passage, les notices du lot du 16/12/2026 comptent comme vues).
- Circuit : la tâche planifiée (créée à la mise en ligne, 6B) lance le script toutes les 2-3 h, Claude lit chaque nouveauté, notifie Pablo (une notification par passage, rien si rien de nouveau) ; sur « oui », ajout dans `scripts/data/` (sondages, alliances, candidats) par une PR que Claude fusionne, puis Pablo lance l'import.
- Sources branchées (17/12/2026) : Commission des sondages (notices) ; flux RSS de LCP, Public Sénat, Le Monde, Le Figaro et Libération (rubrique politique ; retenus : présidentielle dans le titre ou le chapeau et événement dans le titre) ; Conseil constitutionnel (tout article sur la présidentielle) ; Journal officiel (fichiers quotidiens DILA « JORF », textes de moins de 30 jours sur une élection, les électeurs, un scrutin, les sondages ou le Président de la République ; lien Légifrance).
- Une source injoignable n'arrête pas le passage : elle est listée dans « errors » et signalée à Pablo. Dans l'environnement cloud, lancer avec `NODE_USE_ENV_PROXY=1`.
