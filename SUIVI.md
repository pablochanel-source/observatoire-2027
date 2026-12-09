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

## 2. Où on en est exactement
- **Tâche en cours :** aucune (tâche « arborescence + schema.prisma » terminée, à vérifier dans le projet Claude).
- **Fait :** CLAUDE.md, SUIVI.md, analyse de rentabilité, cahier des charges v2, dépôt GitHub privé créé et alimenté ; décisions schéma/auth/versions consignées (§1) ; `prisma/schema.prisma` écrit (11 tables : 9 du CDC + `VerificationToken` + `PollScore`), validé par `prisma validate` 7.10.1.
- **Reste :** l'arborescence Next.js validée (préfixe `/[election]/`) n'est pas encore créée : aucun `package.json`, aucune dépendance installée, pas de `prisma.config.ts`.
- **Fichiers touchés :** SUIVI.md, prisma/schema.prisma.
- **Dernier état vérifié :** schéma valide et formaté (Prisma 7.10.1). Aucune migration, aucune base connectée.

## 3. Prochaines tâches
1. ~~Arborescence + schema.prisma~~ → schema.prisma écrit le 2026-12-09 ; création de l'arborescence Next.js à décider.
2. Trancher Supabase ou Neon.
3. Trancher le modèle économique (impacte le paywall, pas le schéma).

## 4. Points ouverts
- Supabase ou Neon pour PostgreSQL ?
- `Proposal.costAnnounced` : coût annuel ou coût total ? (champ laissé tel quel, période à décider)
- Modèle économique à choisir : A hard paywall (CDC actuel) / B gratuit public + Pro payant (recommandé) / C B2B pur. Doc : https://claude.ai/artifact/Pdgpur19wQ6im1yi221DMM
- Test de prévente avant de coder ? (seuil proposé : ≥ 5 préventes Pro/Cabinet avant le 10/01/2027)
- Réduire le MVP à parrainages par commune + alertes + exports ?
- Chatbot, débats et meetings comme modules à part entière ?
- Points clés de l'analyse (hypothèses) : CA central ~17 k€ net Stripe avec le modèle actuel ; fenêtre de vente ~13 semaines (début févr. → début mai 2027) ; pub Meta/Google politique interdite dans l'UE depuis oct. 2025 ; concurrents gratuits (votons-2027.fr, 2027etmoi.fr, PolitPro, ÉlyséeScope) ; mentions sondages à compléter (acheteur, marges d'erreur) ; jeu Repère 2027 plus mis à jour depuis le 25/10/2026 ; Google News RSS = risque d'usage commercial.

## 5. Prompt de relance (toujours dans un bloc de code, copiable d'un clic)
```
Projet : Observatoire Électoral 2027. Avant toute chose, lis CLAUDE.md puis SUIVI.md en entier et applique leurs règles.
Où on en est : [résumé de la section 2].
Prochaine étape : [première ligne de la section 3].
Annonce le skill adapté. Ne me pose aucune question : si un choix manque, arrête-toi et signale-le. Termine par le rapport de la règle 12 dans un bloc de code.
```
