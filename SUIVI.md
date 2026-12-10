# SUIVI.md — Sauvegarde du projet

> Mis à jour à chaque décision et à la fin de chaque tâche. Complété intégralement avant tout changement de discussion (règle absolue, voir CLAUDE.md §2).

## 1. Journal des décisions
| Date | Décision | Raison |
|------|----------|--------|
| 2026-12-09 | Stack et règles métier reprises du PDF de contexte | Imposées par Pablo |
| 2026-12-09 | Plan de sauvegarde obligatoire avant tout changement de discussion | Règle absolue de Pablo |
| 2026-12-09 | Tout ce qui est destiné à Claude Code est donné dans un bloc de code copiable | Demande de Pablo |
| 2026-12-09 | CLAUDE.md et SUIVI.md identiques entre le projet Claude et le dossier Claude Code local | Demande de Pablo |
| 2026-12-09 | Synchronisation par dépôt GitHub privé (fait foi) + accès direct au dossier local observatoire-2027 | Pablo veut les deux |
| 2026-12-09 | Claude Code ne pose aucune question ni ne décide ; rapport de fin d'exécution affiché (jamais stocké ni poussé), vérifié dans le projet Claude | Règle indispensable de Pablo |
| 2026-12-09 | Modèle de données multi-élections (table Election, schéma à 9 tables) | Réutiliser l'app aux prochaines élections |
| 2026-12-09 | Pas de lien de vote en ligne ; liens officiels inscription/bureau de vote et procuration | Le vote par Internet n'existe pas pour la présidentielle |
| 2026-12-09 | Cahier des charges v2 : cahier-des-charges/cahier-des-charges-v2.md | Intègre les deux décisions ci-dessus |
| 2026-12-09 | Analyse de rentabilité livrée (doc « Présidentielle 2027 : l'app peut-elle rapporter ? ») — aucune décision prise | Demande de Pablo |
| 2026-12-09 | Auth : table `VerificationToken` ajoutée + sessions JWT (option A) | Le provider Resend d'Auth.js exige un adaptateur avec `VerificationToken` (doc officielle) ; solution standard, sans code d'auth maison |
| 2026-12-09 | Prisma 7.10.1 | Dernière version stable (8.0.0 encore en RC) |
| 2026-12-09 | next-auth 5.0.0-beta.32, version fixée | Version documentée pour l'App Router |
| 2026-12-09 | `Municipality.postalCodes String[]` au lieu de `postalCode String` | Une commune peut avoir plusieurs codes postaux |
| 2026-12-09 | Table `PollScore` (pollId, candidateId, value Decimal) à la place de `Poll.scores Json` | Choix de Pablo |
| 2026-12-09 | Pas de clé étrangère entre `Endorsement.inseeCode` et `Municipality` | Codes INSEE 2017/2022 de communes fusionnées ; élus sans commune |
| 2026-12-09 | Statuts : `VerificationStatus` = NON_VERIFIE, VERIFIE ; `ProposalStatus` = ACTIVE, MODIFIEE, RETIREE | Proposition validée par Pablo |
| 2026-12-09 | Préfixe `/[election]/` dans les URL | Choix de Pablo |
| 2026-12-09 | Suppression restreinte sur toutes les relations (défaut Prisma) | Éviter la perte de données sourcées |
| 2026-12-09 | `Proposal.costAnnounced` laissé tel quel (Decimal nullable, euros) ; période à décider plus tard | Choix de Pablo |
| 2026-12-09 | CLAUDE.md §3 et cahier des charges §4 mis à jour avec le nombre réel de tables (12) | Cohérence des fichiers de référence |
| 2026-12-09 | `/` redirige vers l'élection `EN_COURS` | Choix de Pablo (cohérent avec CDC §4) |
| 2026-12-09 | `PollScore` sans `sourceUrl`/`publishedAt`/`collectedAt`, tracé par son `Poll` parent ; exception écrite dans CLAUDE.md §4 | Choix de Pablo |
| 2026-12-09 | `PollScore.value` en `Decimal(5, 2)` | Choix de Pablo |
| 2026-12-09 | Écarts confirmés : `User.emailVerified`, `sourceUrl`/`publishedAt`/`collectedAt` sur `Election`, `Proposal.previousVersionId`, `Endorsement.inseeCode` nullable | Validés par Pablo |
| 2026-12-09 | Patrimoine des candidats : table `AssetDeclaration` (origin JOURNAL_OFFICIEL/HATVP, documentUrl, declaredAt, 5 montants Decimal(15,2) nullable en euros, verificationStatus défaut NON_VERIFIE, traçabilité) ; aucune valeur estimée | Décision de Pablo |
| 2026-12-09 | Sources HATVP open data et Journal officiel ajoutées au cahier des charges §7 | Décision de Pablo |
| 2026-12-09 | Maquette v2 validée (`maquette/index.html`, données fictives) ; évolutions listées dans `cahier-des-charges/evolutions-v2.md` (11 tables proposées, non appliquées au schéma) | « ok ça me va, on avance avec celle-là » |
| 2026-12-09 | Évolutions `evolutions-v2.md` §3 appliquées au schéma (19 tables) : +Conviction, CampaignFinance, ElectionResult, Turnout, MunicipalFinance, MayorTerm, MunicipalOfficial ; champs ajoutés à Candidate, Municipality, MediaAppearance, ArcomMetric (+ enum ArcomPeriod). Non appliqués : Headline, Debate, DebateParticipant, DebatePollResult, révision de `AppearanceStatus` | Consigne de Pablo ; arrêt sur les points non définis (voir §4) |
| 2026-12-09 | `DebateStatus` = ANNONCE, CONFIRME ; Debate, DebateParticipant, DebatePollResult appliqués | Décision de Pablo |
| 2026-12-09 | `AppearanceStatus` réduit à ANNONCE, CONFIRME (passage diffusé = lien replay, sans statut) | Décision de Pablo |
| 2026-12-09 | `Headline` appliqué, tracé par `sourceUrls` + `generatedAt` ; exception écrite dans CLAUDE.md §4 | Décision de Pablo |
| 2026-12-09 | Montants en euros en `Decimal(15, 2)` ; `spectrumPosition` en `Decimal(3, 2)`, de -1 (gauche) à +1 (droite) | Décision de Pablo |
| 2026-12-09 | Contraintes d'unicité sur les nouvelles tables (ElectionResult, Turnout, MunicipalFinance imposées ; équivalents naturels pour les autres) | Décision de Pablo |
| 2026-12-09 | Schéma à 23 tables ; cahier §0/§4/§7, evolutions-v2.md (l. 3 et 60) et CLAUDE.md §3/§4/§5 mis à jour | Cohérence des fichiers de référence |
| 2026-12-09 | Doublons sur colonnes vides : `NULLS NOT DISTINCT` dans la première migration SQL | Décision de Pablo |
| 2026-12-09 | `spectrumPosition` : contrainte CHECK entre -1 et +1 dans la première migration SQL | Décision de Pablo |
| 2026-12-09 | Équivalents naturels d'unicité validés ; pas de contrainte sur `Headline` | Décision de Pablo |
| 2026-12-09 | Types déduits validés (Float lat/long, `politicalNuance` nullable, montants MunicipalFinance nullable, `PollRound` réutilisé, pas de FK `inseeCode`, `Headline.reviewedBy` texte nullable) ; `Conviction.verificationStatus` @default(NON_VERIFIE) | Décision de Pablo |
| 2026-12-09 | Textes périmés corrigés : statuts d'agenda (CLAUDE.md §3, cahier §2), titre et `spectrumPosition` dans evolutions-v2.md §3 | Décision de Pablo |
| 2026-12-09 | Base de données : Neon (PostgreSQL 17) ; noté dans CLAUDE.md §3 et cahier §8 | Décision de Pablo |
| 2026-12-09 | Projet Next.js initialisé avec create-next-app 15.5.29 (TypeScript, Tailwind, App Router, ESLint, src/) ; next-auth 5.0.0-beta.32, prisma 7.10.1 et @prisma/client 7.10.1 en versions fixées | Consigne de Pablo |
| 2026-12-09 | Adaptateur Prisma : `@prisma/adapter-neon` 7.10.1 (version fixée) | Décision de Pablo |
| 2026-12-09 | `dotenv` 18.0.10 (version fixée, devDependency) pour `prisma.config.ts`, méthode de la doc Prisma | Décision de Pablo |
| 2026-12-09 | Deux URL Neon : `DATABASE_URL` (pooler, application) et `DIRECT_URL` (CLI Prisma, migrations), vides dans `.env.example` | Décision de Pablo |
| 2026-12-09 | Turbopack conservé dans les scripts dev et build | Décision de Pablo |
| 2026-12-09 | Vulnérabilités `npm audit` : attendre les correctifs ; contrôle `npm audit` obligatoire avant mise en production | Décision de Pablo |
| 2026-12-09 | Page de démonstration du gabarit conservée jusqu'aux premières pages | Décision de Pablo |
| 2026-12-09 | Script `"postinstall": "prisma generate"` | Décision de Pablo (Prisma Client généré à chaque installation, dont le build Vercel) |
| 2026-12-09 | Node 22.x fixé via `"engines"` dans package.json | Décision de Pablo (WebSocket natif requis par le pilote Neon) |
| 2026-12-09 | `dotenv` reste en devDependencies | Décision de Pablo |
| 2026-12-09 | Mobile d'abord (téléphone, tablette, ordinateur) ; application web installable (PWA : manifeste, icônes, notifications push pour les alertes) ; pas d'app native ; chaque page vérifiée en 375, 768 et 1280 px. Écrit dans CLAUDE.md §3 et cahier §0/§1 | Décision de Pablo |
| 2026-12-10 | Première migration `20261209231032_init` créée (`migrate dev --create-only`), complétée à la main (`NULLS NOT DISTINCT` sur ElectionResult, Turnout, Debate, DebatePollResult ; CHECK `Candidate_spectrumPosition_check` entre -1 et +1) puis appliquée à Neon avec `migrate deploy` ; aucun seed | Consigne de Pablo |
| 2026-12-10 | PostgreSQL 18 conservé (version de la base Neon fournie) au lieu de 17 ; corrigé dans CLAUDE.md §3, cahier §8 et SUIVI.md | Décision de Pablo |
| 2026-12-10 | Règle 13 : chaque rapport Claude Code est d'abord synthétisé en clair pour Pablo, puis contrôlé, puis décisions avec options ; le prompt suivant seulement après ses choix | Demande de Pablo (trop de décisions sans débrief) |
| 2026-12-10 | Election : enum `DatePrecision` (JOUR, MOIS), champ `datePrecision` @default(JOUR) ; en MOIS, `round1Date` = 1er du mois annoncé et l'app affiche « mois + année (dates à confirmer) », jamais le jour | Décision de Pablo |
| 2026-12-10 | Election : champ `endorsementDeadlineSourceUrl String?` (source de la date limite des parrainages) ; migration `20261209232242_election_date_precision` appliquée | Décision de Pablo |
| 2026-12-10 | Seed : présidentielles 2017 et 2022 (dates des décrets 2017-223 et 2022-66) ; `endorsementDeadline` uniquement depuis la décision du Conseil constitutionnel publiée au JO, en UTC (18 h heure de Paris), lien dans `endorsementDeadlineSourceUrl` ; 2027 en A_VENIR, MOIS, `round1Date` 2027-04-01, `round2Date` vide, source = page officielle annonçant avril 2027 ; slugs `presidentielle-AAAA` | Décision de Pablo |
| 2026-12-10 | `tsx` 4.23.15 (version fixée, devDependency) ; `migrations.seed = "tsx prisma/seed.ts"` dans prisma.config.ts, selon la doc Prisma 7 | Décision de Pablo |
| 2026-12-10 | Présidentielle 2027 : `datePrecision` JOUR (remplace MOIS), 18/04/2027 et 02/05/2027, A_VENIR, source = compte rendu du Conseil des ministres du 1er juillet 2026 (elysee.fr), `publishedAt` 2026-07-01T15:35:00Z, `endorsementDeadline` vide | Décision de Pablo |
| 2026-12-10 | `publishedAt` d'un décret = date du Journal officiel à 00:00 UTC | Décision de Pablo |
| 2026-12-10 | `prisma/seed.ts` écrit (upsert sur slug, 3 élections) et lancé deux fois : 3 lignes, aucun doublon | Consigne de Pablo |
| 2026-12-10 | Préparer la V2 européenne : `Election.countryCode` String @default("FR") (ISO 3166-1 alpha-2), indexé ; migration `20261209233133_election_country_code` appliquée ; seed renseigne `countryCode` ; cahier §9 « V2 : extension aux pays européens » (points à adapter listés, non traités) | Décision de Pablo |
| 2026-12-10 | Documentation : cahier §4 ligne Election complétée (`datePrecision`, `endorsementDeadlineSourceUrl`) ; « clôture parrainages 12 mars » retiré de CLAUDE.md §3 et du cahier §1, remplacé par « date limite des parrainages 2027 : non fixée, à renseigner dès le texte officiel » ; cahier §9 : unicité de `Election.slug` par pays (`countryCode` + `slug`) à prévoir en V2 | Décision de Pablo |
| 2026-12-10 | Structure de l'app : `src/lib/election.ts` (élection EN_COURS, sinon prochaine A_VENIR, sinon dernière TERMINEE) ; `/` redirige côté serveur vers `/[election]` ; layout `[election]` (en-tête, menu des modules, modules non construits sans lien, 404 si slug inconnu) ; tableau de bord minimal (J−x calculé côté serveur, fuseau Europe/Paris, `datePrecision` respectée, source officielle) ; `voter-links.tsx` ; page de démo et SVG du gabarit supprimés ; polices Archivo + Inter via `next/font` (inclus dans Next) | Consigne de Pablo |
| 2026-12-10 | Bloc Voter : 3 liens (ajout « Comprendre la procuration », https://www.service-public.gouv.fr/particuliers/vosdroits/F1604) ; masqué pour les élections TERMINEE ; mention « Le vote par Internet n'existe pas pour l'élection présidentielle » seulement si type = PRESIDENTIELLE | Décision de Pablo |
| 2026-12-10 | Étude parrainages 2022 enregistrée dans `cahier-des-charges/etude-parrainages.md` (source data.gouv.fr / Conseil constitutionnel, format, correspondance, règle de rattachement loi n° 62-1292 art. 3 I, plan en 9 étapes) | Consigne de Pablo |
| 2026-12-10 | Parrainages : Endorsement + `civility`, `constituency`, `departmentCode` facultatif, unicité (electionId, officialName, role, departmentCode, constituency) en `NULLS NOT DISTINCT` ; élus hors département = code INSEE si existant sinon vide ; 52 personnes non retenues ignorées, total exact de la source conservé (stockage à décider) ; COG INSEE de l'année de l'élection ; carte des départements en SVG sans librairie ; sources multiples de Municipality reportées (champs INSEE seulement) | Décision de Pablo |
| 2026-12-10 | Migration `20261209235726_endorsement_constituency` générée par `prisma migrate diff` (base → schéma), `migrate dev` refusant l'environnement non interactif ; `NULLS NOT DISTINCT` ajouté à la main ; appliquée par `migrate deploy` | Consigne de Pablo |
| 2026-12-10 | Table `EndorsementPublication` (total exact par publication du Conseil constitutionnel, unicité electionId + publishedAt) ; Endorsement.`quotaGroup` (code département/COM, sinon FRANCAIS_ETRANGER, PARLEMENT_EUROPEEN ou libellé exact de la source) + index (electionId, candidateId, quotaGroup) ; migration `20261210000251_endorsement_quota_publication` ; schéma à 24 tables (CLAUDE.md §3, cahier §4) ; « Bors-de-Baignes » absent de l'historique INSEE des communes, `inseeCode` vide | Décision de Pablo |
| 2026-12-10 | Cahier §0 ligne 3 : 24 tables avec EndorsementPublication ; « Bors-de-Baignes » reste sans inseeCode | Décision de Pablo |
| 2026-12-10 | Parrainages étape 2 : `scripts/import-cog-2022.ts` charge le COG INSEE 2022 dans Municipality (COM de commune_2022.csv + communes 987/988 de com_comer_2022.csv), upsert sur inseeCode, champs INSEE + sourceUrl/publishedAt seulement ; 35 036 communes | Consigne de Pablo |
| 2026-12-10 | COG 2022 : publishedAt conservés (29/06/2022 communes, 17/05/2022 COMER) ; ajout des communes 975, 977, 978 de com_comer_2022.csv → Municipality 35 040 lignes | Décision de Pablo |
| 2026-12-10 | Règle d'interface : pastille « i » accessible (survol, toucher, clavier) sur tout chiffre soumis à une règle officielle, règle en une phrase + lien vers le texte officiel, texte stocké en un seul endroit du code, sourcé ; écrite dans CLAUDE.md §3 et cahier §1 ; construite avec l'écran Parrainages | Décision de Pablo |
| 2026-12-10 | Parrainages étape 3 : seed des 12 candidats officiels 2022 depuis la décision n° 2022-187 PDR (fullName sans civilité, status OFFICIEL, publishedAt 2022-03-08 00:00 UTC, autres champs vides), upsert (electionId, slug) ; rattachement des noms de la source par table de correspondance exacte (etude-parrainages.md §7) | Consigne de Pablo |
| 2026-12-10 | Fin de session : sauvegarde complète (journal, « Où on en est exactement », prompt de relance) ; prochaine tâche : étape 4 du plan parrainages (import des parrainages 2022) | Consigne de Pablo |
| 2026-12-10 | `Candidate.fullName` reste sans civilité (« Nathalie ARTHAUD ») | Décision de Pablo |
| 2026-12-10 | Parrainages étape 4 : `scripts/import-parrainages-2022.ts` importe la publication du 07/03/2022 (12 195 parrainages des 12 candidats, 1 232 ignorés) ; departmentCode via COG 2022 (départements + COMER, « Wallis et Futuna » → 986), quotaGroup FRANCAIS_ETRANGER / PARLEMENT_EUROPEEN / « Saint-Martin / Saint-Barthélémy » ; inseeCode des maires et maires délégués par libellé exact puis normalisé (accents, casse, tirets, apostrophes), vide sinon ; EndorsementPublication 07/03/2022 totalCount 13 427 ; relancé deux fois sans doublon | Consigne de Pablo |
| 2026-12-10 | Nouvelle-Calédonie, option B : table de correspondance explicite dans `scripts/import-parrainages-2022.ts` (« Mont-Dore (Le) » → 98817, « Île-des-Pins (L') » → 98809, « Boulouparis » → 98802), codes vérifiés dans le COG 2022 ; « Bors-de-Baignes » reste sans inseeCode | Décision de Pablo |
| 2026-12-10 | Nouveau module « Alliances et ralliements » (soutiens, fusions, accords, retraits, désistements ; date, acteurs partis ou candidats, type, statut annoncé / confirmé / démenti, source obligatoire lien + date de publication ; frise par élection + mention sur la fiche candidat ; aucune donnée sans source) : cahier §0, §2, §4 (modèle AllianceEvent + AllianceActor proposé, à valider, non appliqué) et CLAUDE.md §3 ; documentation seulement | Décision de Pablo |
| 2026-12-10 | etude-parrainages.md §4 : maires de Polynésie française et Nouvelle-Calédonie recomptés dans la source (rôle « Maire » : 38 + 13 = 51, chiffre exact ; 48 par libellé exact, 3 par table de correspondance ; + 63 maires délégués en Polynésie) | Consigne de Pablo |
| 2026-12-10 | Alliances et ralliements : modèle A validé (AllianceEvent + AllianceActor, partis en texte) ; `AllianceActor.role` enum `AllianceRole` [EMETTEUR, BENEFICIAIRE] ; une ligne `AllianceEvent` par statut sourcé (démenti = nouvelle ligne avec sa source) + `previousEventId` facultatif ; module construit juste après le module Parrainages, schéma appliqué à ce moment-là ; cahier §0, §2, §4 et CLAUDE.md §3 mis à jour | Décision de Pablo |
| 2026-12-10 | CLAUDE.md règle 11 : un seul commit par tâche, vérifier chaque modification de fichier avant de committer, enchaîner les commandes avec `&&` et jamais avec `;` | Décision de Pablo (2 commits lors de la tâche précédente) |
| 2026-12-10 | Parrainages étape 5 : `scripts/controle-parrainages-2022.ts` (lecture seule) : totaux base = fichier pour les 12 candidats, totalCount 13 427 = fichier ; qualification art. 3 I (≥ 500 retenues, ≥ 30 groupes `quotaGroup`, plafond 50 retenues par groupe) : 12/12 ; liste de la décision n° 2022-187 PDR = candidats en base ; aucun écart. Source et table de correspondance extraites dans `scripts/lib/parrainages-2022-source.ts` (partagé avec l'import) | Consigne de Pablo |
| 2026-12-10 | Écran Parrainages : pas de lien vers la page candidat tant qu'elle n'existe pas ; 3 pastilles « i » sur le bloc des règles en tête de page ; élection TERMINEE : « Retenu par le Conseil constitutionnel » + lien vers la décision, « Qualifié à ce stade » pendant une campagne | Décision de Pablo |
| 2026-12-10 | Pas de nuance officielle des candidats à la présidentielle (fichier des résultats 2022 du ministère de l'Intérieur sans colonne nuance ; circulaires de nuances seulement pour les autres élections) | Constat (tâche arrêtée) |
| 2026-12-10 | Couleur des candidats, option C : candidat → parti (une source par candidat) → famille → couleur (gauche et extrême gauche rouge, écologistes vert, centre orange, droite bleu, extrême droite bleu marine, sans parti gris), mention « Classement indicatif de l'Observatoire » ; tâche suivante | Décision de Pablo |
| 2026-12-10 | Photos des candidats : Wikimedia Commons uniquement, licence libre vérifiée, auteur et licence affichés sous chaque photo, initiales si pas de photo ; Candidate.`photoSourceUrl` ajouté (migration `20261210154001_candidate_photo_source`) ; 12 photos 2022 dans le seed (image principale Wikidata P18, licences CC BY / CC BY-SA / CC0 / domaine public vérifiées, revue Flickr validée sur l'original des recadrages) ; seed lancé deux fois | Décision de Pablo |

## 2. Où on en est exactement
- **Tâche en cours :** aucune. Étape 5/9 du plan parrainages faite le 2026-12-10. **Prochaine tâche : étape 6, écran Parrainages** (`cahier-des-charges/etude-parrainages.md` §7).
- **Fait :**
  - Stack : Next.js 15.5.29 (App Router, TS strict, Tailwind 4, Turbopack), Prisma 7.10.1 + `@prisma/adapter-neon` 7.10.1, next-auth 5.0.0-beta.32, dotenv 18.0.10, tsx 4.23.15 ; Node 22.x ; `postinstall: prisma generate`.
  - Base Neon PostgreSQL 18 connectée en local (`.env` : `DATABASE_URL` pooler, `DIRECT_URL` directe). 24 tables. Migrations appliquées : `20261209231032_init` (+ `NULLS NOT DISTINCT` ×4 et CHECK `spectrumPosition` ajoutés à la main), `20261209232242_election_date_precision`, `20261209233133_election_country_code`, `20261209235726_endorsement_constituency` (+ `NULLS NOT DISTINCT` à la main), `20261210000251_endorsement_quota_publication`, `20261210154001_candidate_photo_source`.
  - Données : seed (`prisma/seed.ts`, `npx prisma db seed`) = 3 présidentielles (2017, 2022, 2027) + 12 candidats officiels 2022 ; Municipality = COG INSEE 2022 (`scripts/import-cog-2022.ts`, 35 040 communes, champs INSEE seulement) ; Endorsement = parrainages 2022 des 12 candidats (`scripts/import-parrainages-2022.ts`, 12 195 lignes) ; EndorsementPublication = 07/03/2022 (13 427).
  - App : `/` → redirection serveur vers l'élection courante ; `/[election]` : en-tête, menu des modules (non construits = sans lien), 404 si slug inconnu ; tableau de bord minimal (J−x côté serveur, fuseau Europe/Paris, `datePrecision`, source) ; bloc Voter (3 liens officiels, masqué si TERMINEE, mention vote Internet si PRESIDENTIELLE).
  - Documentation : CLAUDE.md §3 (24 tables, PostgreSQL 18, parrainages 2027 non fixés, pastille « i »), cahier v2 (§0, §1, §4, §9 V2 européenne), `cahier-des-charges/etude-parrainages.md` (source, format, loi n° 62-1292 art. 3 I, correspondance, plan en 9 étapes).
- **Reste :**
  - Parrainages : étapes 6 à 9 ( écran avec pastilles « i », page candidat, carte SVG, branchement 2027).
  - `DATABASE_URL` / `DIRECT_URL` sur Vercel (à faire par Pablo) ; aucun déploiement à ce jour.
  - PWA (non commencée) ; modèle économique (non tranché) ; `npm audit` avant mise en production.
- **Fichiers touchés (session du 09 au 10/12/2026) :** prisma/schema.prisma, prisma/migrations/*, prisma/seed.ts, prisma.config.ts, scripts/import-cog-2022.ts, scripts/import-parrainages-2022.ts, scripts/controle-parrainages-2022.ts, scripts/lib/parrainages-2022-source.ts, src/lib/db.ts, src/lib/election.ts, src/app/layout.tsx, src/app/page.tsx, src/app/globals.css, src/app/[election]/layout.tsx, src/app/[election]/page.tsx, src/components/module-nav.tsx, src/components/voter-links.tsx, package.json, package-lock.json, CLAUDE.md, cahier-des-charges/cahier-des-charges-v2.md, cahier-des-charges/etude-parrainages.md, SUIVI.md (module Alliances et ralliements ajouté le 10/12/2026, documentation seulement).
- **Dernier état vérifié (2026-12-10) :**
  - Fonctionne : `migrate status` à jour et `migrate diff` base ↔ schéma sans différence ; 24 tables, 5 index `NULLS NOT DISTINCT`, CHECK `spectrumPosition` ; seed relancé deux fois sans doublon (Election 3, Candidate 12) ; Municipality 35 040 lignes / 35 040 codes ; Endorsement 12 195 lignes (8 090 avec inseeCode, 1 seul maire sans inseeCode : « Bors-de-Baignes », 226 sans departmentCode : FRANCAIS_ETRANGER 159, PARLEMENT_EUROPEEN 66, « Saint-Martin / Saint-Barthélémy » 1), 110 quotaGroup, import relancé sans doublon (0 inséré, 12 195 mis à jour) ; contrôles étape 5 sans écart (`scripts/controle-parrainages-2022.ts`) ; tsc, lint et build OK ; `/` → 307 vers `/presidentielle-2027`, slug inconnu → 404 ; pages vérifiées en 375, 768 et 1280 px.
  - Ne fonctionne pas / non fait : aucun déploiement Vercel (variables absentes) ; `npm install` échoue sans `DIRECT_URL` ; `prisma migrate dev` refuse l'environnement non interactif quand il affiche un avertissement (contournement : `migrate diff --script` puis `migrate deploy`) ; Légifrance, info.gouv.fr et interieur.gouv.fr répondent HTTP 403 aux outils (sources lues via copies officielles, Conseil constitutionnel, data.gouv.fr).

## 3. Prochaines tâches
0. **Couleurs des candidats 2022 (option C)** : parti de chaque candidat avec une source par candidat, famille, couleur (table unique dans le code), mention « Classement indicatif de l'Observatoire ».
1. **Étape 6 du plan parrainages : écran Parrainages** (choix d'affichage : cahier §2) (jauges 500 / 30 / plafond 50 calculées côté serveur par `quotaGroup`, pastille « i » ; `cahier-des-charges/etude-parrainages.md` §7).
2. Étapes 7 à 9 du même plan, une par tâche.
2 bis. Juste après le module Parrainages : module « Alliances et ralliements » (application au schéma du modèle validé, cahier §4 : AllianceEvent, AllianceActor, enums AllianceType, AllianceStatus, AllianceRole).
3. Trancher le modèle économique (impacte le paywall, pas le schéma).
4. **À surveiller :** dès la publication au Journal officiel du décret de convocation pour la présidentielle 2027 (au plus tard début février 2027), vérifier les dates de `presidentielle-2027` (18/04 et 02/05/2027) contre le décret, remplacer `sourceUrl` et `publishedAt` par ceux du décret, puis renseigner `endorsementDeadline` depuis la décision du Conseil constitutionnel publiée au JO.

- Ajouts manuels de migration (`NULLS NOT DISTINCT`, CHECK `spectrumPosition`) absents de `schema.prisma` : à reporter à la main si une future migration recrée ces index.
- **Avant toute mise en production :** contrôle `npm audit` obligatoire (vulnérabilités connues au 2026-12-09 : postcss via next 15.5.29 ; effect via @prisma/config / prisma 7.10.1).

## 4. Points ouverts
- Parrainages : « Bors-de-Baignes » sans rattachement officiel (inseeCode vide sauf décision) ; limite « Saint-Martin / Saint-Barthélémy » (libellé commun de la source). Détail : `cahier-des-charges/etude-parrainages.md` §4 et §8.
- PWA : technique des notifications push non choisie (service worker, abonnements, stockage des abonnements : aucune table prévue au schéma), place du push parmi les canaux d'alerte (cahier §2 : email puis Slack/webhook).
- Évolutions de la maquette v2 à trancher : voir `cahier-des-charges/evolutions-v2.md` §4 (condamnations : avis d'avocat avant ouverture ; financement 2027 publié après l'élection ; position gauche-droite éditoriale ; titre IA et Claude Haiku ; sondages flash).
- `npm install` lance `prisma generate` (postinstall), qui exige `DIRECT_URL` : sans `.env` local ni variable définie, l'installation échoue. `DIRECT_URL` doit aussi être définie sur Vercel pour le build.
- `Proposal.costAnnounced` : coût annuel ou coût total ? (champ laissé tel quel, période à décider)
- Patrimoine : méthode d'extraction des chiffres clés non définie (CLAUDE.md §3 réserve Claude Haiku à l'agenda et aux actus), fréquence de collecte HATVP / Journal officiel, place du module dans les priorités du cahier §2.
- Modèle économique à choisir : A hard paywall (CDC actuel) / B gratuit public + Pro payant (recommandé) / C B2B pur. Doc : https://claude.ai/artifact/Pdgpur19wQ6im1yi221DMM
- Test de prévente avant de coder ? (seuil proposé : ≥ 5 préventes Pro/Cabinet avant le 10/01/2027)
- Réduire le MVP à parrainages par commune + alertes + exports ?
- Chatbot, débats et meetings comme modules à part entière ?
- Points clés de l'analyse (hypothèses) : CA central ~17 k€ net Stripe avec le modèle actuel ; fenêtre de vente ~13 semaines (début févr. → début mai 2027) ; pub Meta/Google politique interdite dans l'UE depuis oct. 2025 ; concurrents gratuits (votons-2027.fr, 2027etmoi.fr, PolitPro, ÉlyséeScope) ; mentions sondages à compléter (acheteur, marges d'erreur) ; jeu Repère 2027 plus mis à jour depuis le 25/10/2026 ; Google News RSS = risque d'usage commercial.

## 5. Prompt de relance (toujours dans un bloc de code, copiable d'un clic)
```
Projet : Observatoire Électoral 2027, dépôt pablochanel-source/observatoire-2027 (local : ~/Downloads/observatoire-2027). Avant toute chose : git pull, puis lis CLAUDE.md et SUIVI.md en entier et applique leurs règles (règle 12 : aucune question, arrêt et signalement si un choix manque ; rapport final dans un bloc de code). Lis aussi cahier-des-charges/etude-parrainages.md en entier.
Où on en est : Next.js 15 + Prisma 7 (adaptateur Neon) + base Neon PostgreSQL 18 à 24 tables, 5 migrations appliquées ; seed = présidentielles 2017/2022/2027 + 12 candidats officiels 2022 (avec photos Wikimedia Commons) ; Municipality = COG INSEE 2022 (35 040 communes) ; app : redirection /, layout /[election], tableau de bord minimal, bloc Voter. Endorsement = parrainages 2022 des 12 candidats (12 195), EndorsementPublication 07/03/2022 (13 427). Plan parrainages : étapes 1 à 5 sur 9 faites (contrôles sans écart).
Prochaine étape : tâche unique, couleurs des candidats 2022 (option C, cahier §2 « Écran Parrainages ») : rattacher chaque candidat à son parti avec une source par candidat, famille du parti, couleur de la famille (table unique dans le code), mention « Classement indicatif de l'Observatoire » ; ensuite étape 6 (écran Parrainages). Si un choix n'est pas tranché, arrête-toi et signale-le.
Ne jamais afficher les valeurs de .env. Annonce le skill adapté. Note dans SUIVI.md, un seul commit, push. Termine par le rapport de fin d'exécution.
```
