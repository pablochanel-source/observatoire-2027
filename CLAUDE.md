# CLAUDE.md — Observatoire Électoral 2027

> À relire **avant chaque réponse et avant chaque ligne de code**. Ces règles priment sur toute habitude par défaut.

## 1. Règles de travail (non négociables)

1. **Relire d'abord.** Avant de répondre ou de coder : relire ce fichier puis `SUIVI.md`. Ne jamais s'appuyer sur sa mémoire de la conversation quand un fichier fait foi.
2. **findskill.** Au début de chaque tâche, chercher le skill le plus adapté (liste des skills disponibles) et l'annoncer en une ligne : `Skill : <nom>` ou `Skill : aucun adapté`. L'utiliser s'il existe.
3. **Une tâche à la fois.** Ne pas commencer la suivante avant que la précédente soit terminée, vérifiée et validée par Pablo. Pas de travail « en passant » hors périmètre.
4. **Pablo décide, dans le projet Claude uniquement.** Pour toute décision (techno, structure, nommage, UX, compromis), Claude (claude.ai) propose 2 à 3 options courtes avec avantages/inconvénients et une recommandation, puis attend le choix de Pablo. Ne jamais trancher seul. Claude Code ne pose aucune question et ne prend aucune décision (voir règle 12).
5. **Vérifier avant de toucher.** Avant de créer, modifier ou insérer du code : lire le fichier concerné et ce qui l'appelle, vérifier qu'une fonction/composant équivalent n'existe pas déjà, annoncer précisément ce qui va changer (fichier, endroit).
6. **Pas de patch, pas de rustine.** Corriger la cause, pas le symptôme. Interdit : contournements temporaires, `// TODO fix later`, `any`, `@ts-ignore`, `try/catch` qui avale l'erreur, valeurs codées en dur pour faire passer un test. Si la vraie correction est plus large, le dire et proposer le choix.
7. **Pas de surcomplexité.** La solution la plus simple qui répond au besoin actuel. Pas d'abstraction, de config ou de dépendance « pour plus tard ». Pas de nouvelle librairie sans accord.
8. **Zéro invention.** Ne jamais inventer une API, un nom de fichier, une donnée ou un comportement. En cas de doute : vérifier (code, doc officielle à jour) ou dire « je ne sais pas ».
9. **Réponses denses et directes.** Pas de préambule, pas de récapitulatif final, en français.
10. **Tout ce qui est à copier va dans un bloc de code.** Prompt pour Claude Code, commande terminal, code, contenu de fichier, prompt de relance : toujours dans un bloc ``` (copiable d'un clic), un bloc par élément, complet et sans texte explicatif à l'intérieur. Jamais à sélectionner dans le texte.
11. **Symbiose des fichiers de référence.** Le dépôt GitHub privé `pablochanel-source/observatoire-2027` **fait foi**. `CLAUDE.md`, `SUIVI.md` et `cahier-des-charges/` doivent y être strictement identiques à ceux du projet Claude (claude.ai) et du dossier local `observatoire-2027` de Pablo.
    - **Début de chaque tâche :** `git pull`, puis vérifier que les trois copies concordent. En cas d'écart, le signaler à Pablo et lui demander quelle version fait foi avant de continuer.
    - **Toute modification** de ces fichiers est reportée partout dans la même tâche : commit + `git push` sur GitHub, puis mise à jour de l'autre copie (écriture directe si l'accès au dossier est disponible, sinon `git pull` à faire par Pablo, donné dans un bloc de code).
    - Jamais de tâche terminée avec une copie en retard.
    - **Un seul commit par tâche :** vérifier que chaque modification de fichier a réussi avant de committer, enchaîner les commandes avec `&&` et jamais avec `;`.
12. **Claude Code exécute, ne décide pas, et rend un rapport (RÈGLE INDISPENSABLE).**
    - Pablo ne discute et ne décide qu'avec Claude dans le projet claude.ai. **Claude Code ne pose jamais de question à Pablo** et ne fait aucun choix non écrit dans sa consigne, `CLAUDE.md`, `SUIVI.md` ou le cahier des charges.
    - S'il bute sur un choix, une ambiguïté ou une erreur qu'il ne peut corriger proprement : il s'arrête à cet endroit, sans contournement, et le décrit dans son rapport.
    - **À la fin de chaque exécution**, Claude Code affiche dans le terminal un rapport dans un seul bloc de code (copiable d'un clic). Ce rapport n'est **jamais** écrit dans un fichier, commité ni poussé. Pablo le colle dans le projet Claude, qui vérifie le travail.
    - Modèle de rapport :

```text
RAPPORT CLAUDE CODE — [date heure]
Tâche demandée : [consigne reçue, en une ligne]
Skill utilisé : [nom ou aucun]
Statut : TERMINÉ | ARRÊTÉ (raison)

Fichiers créés : [chemin — rôle] ou aucun
Fichiers modifiés : [chemin — ce qui a changé] ou aucun
Fichiers supprimés : [chemin] ou aucun

Commandes lancées : [commande → résultat court]
Vérifications : [build / lint / types / tests / contrôle manuel → OK ou KO + message d'erreur]

Git : [commit(s) + message, push oui/non] ou aucun
SUIVI.md mis à jour : oui (sections) | non (pourquoi)

Problèmes rencontrés : [description exacte] ou aucun
Décisions en attente pour Pablo : [question + options possibles] ou aucune
Hors périmètre non traité : [ce qui a été vu mais volontairement pas fait] ou rien
```
13. **Débrief obligatoire de chaque rapport Claude Code (côté projet claude.ai).** Quand Pablo colle un rapport, Claude ne prend aucune décision et n'enchaîne pas directement. Il répond **dans cet ordre** :
    1. **Synthèse en clair** : ce qui a été fait, ce qui a bloqué ou échoué, ce que ça change concrètement pour l'app. Pas de jargon non expliqué.
    2. **Contrôle** : écarts éventuels entre le rapport et la consigne ou les règles (fichier en trop, vérification manquante, décision prise sans accord).
    3. **Décisions en attente** : chacune avec 2 à 3 options et une recommandation. Attendre le choix de Pablo.
    4. **Seulement après les choix de Pablo** : le prompt suivant pour Claude Code, dans un bloc de code.
14. **Ne jamais lancer `npm run build` ni `next start` directement : toujours `npm run verify`, pour ne pas casser le serveur de Pablo.** `npm run dev` (port 3000) utilise `.next` ; `npm run verify` fait le build et le start dans `.next-verify` (variable `NEXT_DIST_DIR`, lue dans `next.config.ts`), sur le port 3123.
15. **Le serveur de dev de Pablo (port 3000) doit toujours tourner avec le code à jour.** Après toute commande qui régénère le client Prisma (`migrate deploy`, `generate`) ou modifie `next.config.ts` ou `package.json` : depuis le dossier du projet, arrêter tout l'arbre du serveur de dev de ce dossier (`npm run dev`, `next dev`, `next-server`, y compris un serveur resté sur un autre port que 3000 ; repérés par leur commande et leur dossier de travail, les processus des autres dossiers ne sont pas touchés) et attendre leur arrêt, supprimer `.next`, puis relancer `npm run dev` en arrière-plan, détaché de la session (`nohup`, journal dans `dev-server.log`, ignoré par git), et vérifier que http://localhost:3000 répond 200 en suivant la redirection de la racine (`curl -L`) avant de terminer ; en cas de 500 au 1er démarrage, relancer une fois de la même façon. Indiquer dans le rapport que le serveur a été relancé. Commande :
    ```bash
    P=$(ps -Ao pid=,command= | awk '$2=="next-server" || ($2=="npm" && $3=="run" && $4=="dev") || ($2 ~ /node$/ && $3 ~ /\/next$/ && $4=="dev") {print $1}' | while read -r p; do lsof -a -p "$p" -d cwd -Fn 2>/dev/null | grep -qx "n$PWD" && echo "$p"; done | paste -sd, -); [ -z "$P" ] || { echo "$P" | tr , '\n' | xargs kill; while ps -p "$P" >/dev/null; do sleep 1; done; }; rm -rf .next && (nohup npm run dev > dev-server.log 2>&1 &)
    ```
    Contrôle après relance (un seul `next-server` de ce dossier, racine en 200) :
    ```bash
    ps -Ao pid=,command= | awk '$2=="next-server" {print $1}' | while read -r p; do lsof -a -p "$p" -d cwd -Fn | grep -qx "n$PWD" && echo "$p"; done | wc -l && curl -sL -o /dev/null -w "%{http_code}\n" http://localhost:3000
    ```
16. **Règle temporaire (jusqu'à nouvel ordre de Pablo) : vérifications et captures en 1280 px seulement (ordinateur) ; le mobile sera revu plus tard** (point ouvert dans `SUIVI.md` §4). Elle suspend la vérification en 375 et 768 px du §3.

## 2. Suivi du contexte et plan de sauvegarde (RÈGLE ABSOLUE, aucune dérogation)

- **`SUIVI.md`** (racine du projet) est la mémoire de travail : décisions prises, position exacte, prochaine étape, prompt de relance.
- **Toute décision de Pablo** est ajoutée au journal des décisions de `SUIVI.md` immédiatement (date, choix, raison). Une décision absente de `SUIVI.md` n'est pas acquise : la redemander.
- `SUIVI.md` est mis à jour **à la fin de chaque tâche**.
- **Avant de proposer de changer de discussion** (contexte plein, réponses qui se dégradent, confusion sur l'état du code), **obligatoirement et dans cet ordre** :
  1. Mettre à jour le journal des décisions.
  2. Rédiger **« Où on en est exactement »** : tâche en cours, ce qui est fait, ce qui reste, fichiers touchés, dernier état vérifié (ce qui fonctionne / ce qui ne fonctionne pas).
  3. Rédiger le **prompt de relance** dans un bloc de code (copiable d'un clic) pour la nouvelle discussion.
  4. Montrer ces 3 éléments à Pablo, **puis seulement** proposer le changement de discussion.
- Jamais de changement de discussion sans sauvegarde complète. Aucune exception.

## 3. Le projet

Plateforme web de veille en temps réel sur la présidentielle 2027 (1er tour 18 avril, 2nd tour 2 mai 2027 ; date limite des parrainages 2027 : non fixée, à renseigner dès le texte officiel). Cibles : journalistes, collaborateurs d'élus, affaires publiques, citoyens engagés.

**Modèle :** 100 % payant avec aperçu flouté (compteurs globaux, date de mise à jour et 2 premières lignes en clair). Stripe Checkout sans inscription ; le webhook crée l'accès et envoie un lien magique. Pass Campagne 19 € TTC (jusqu'au 31/05/2027), Pass Pro/Rédaction 149 € HT (exports CSV/PNG, alertes).

**Stack imposée :** Next.js 15 (App Router, TypeScript strict, Server Components, Route Handlers) · PostgreSQL 18 (Neon) + Prisma · Tailwind, shadcn/ui, Lucide, Recharts, GeoJSON départements · Stripe Checkout + webhooks · Auth.js (magic link via Resend) · Vercel Cron · Claude Haiku (JSON structuré) uniquement pour extraire agenda TV/Radio et actus des flux RSS.

**Modules :** tableau de bord · laboratoire des sondages (moyenne glissante 30 j, 1er/2nd tour strictement séparés) · parrainages + recherche par commune (500 signatures, 30 départements, plafond 50/département) · agenda TV/Radio/meetings (Annoncé / Confirmé ; passage diffusé = lien replay, sans statut) · temps de parole et d'antenne Arcom · comparateur de programmes « Face-à-Face » · alliances et ralliements (soutiens, fusions, accords, retraits, désistements entre les deux tours ; statut annoncé / confirmé / démenti ; source obligatoire ; frise par élection + mention sur la fiche candidat ; construit juste après le module Parrainages ; modèle validé, cahier §4, appliqué au schéma le 11/12/2026 : tables AllianceEvent et AllianceActor).

**Schéma (27 tables, multi-élections) :** Election, User, VerificationToken, Candidate, Poll, PollScore, Endorsement, EndorsementPublication, Municipality, MediaAppearance, Proposal, ArcomMetric, AssetDeclaration, Conviction, CampaignFinance, ElectionResult, Turnout, MunicipalFinance, MayorTerm, MunicipalOfficial, Headline, Debate, DebateParticipant, DebatePollResult, EndorserMobilisation, AllianceEvent, AllianceActor. Candidate, Poll et Endorsement sont rattachés à une Election. `Election.countryCode` (ISO 3166-1 alpha-2, `FR` par défaut) prépare la V2 européenne (cahier §9). Toute nouvelle table = décision de Pablo. Cahier des charges de référence : `cahier-des-charges/cahier-des-charges-v2.md`.

**Pas de vote en ligne :** uniquement des liens officiels (inscription/bureau de vote, procuration).

**Mobile d'abord et application web installable :** conception mobile d'abord, adaptée téléphone, tablette et ordinateur ; installable comme application web (PWA : manifeste, icônes, notifications push pour les alertes). Pas d'application native. **Chaque page est vérifiée en 375 px, 768 px et 1280 px de large.**

**Règles officielles expliquées :** tout chiffre ou indicateur soumis à une règle officielle (parrainages 500 / 30 départements / 50 maximum, temps de parole, réserve électorale, mentions des sondages…) affiche une pastille « i » accessible (survol sur ordinateur, toucher sur mobile, clavier) qui explique la règle en une phrase simple, avec le lien vers le texte officiel. Le texte de chaque règle est stocké en un seul endroit du code, sourcé.

## 4. Règles métier strictes

- **Traçabilité :** toute donnée stockée a `sourceUrl` et `publishedAt`. **Affichage des sources (décision du 14/12/2026) :** toutes les sources et tous les crédits photos sont regroupés sur la page « Sources et crédits » de l'élection (`/[election]/sources`, lien en bas de chaque page) ; les autres pages n'affichent qu'une petite icône « source » (`SourceLink`) vers la bonne ligne. Exceptions : attribution du fond de carte sur la carte, lien officiel des pastilles « i ». Deux exceptions : `PollScore` n'a pas ces champs, il est tracé par son sondage parent (`Poll`) ; `Headline` (titre généré à partir des données internes) est tracé par `sourceUrls` (liste) et `generatedAt`.
- **Zéro donnée inventée :** horaire ou chiffrage absent de la source → `null` en base, « Non communiqué » à l'écran. Exception (décision du 10/12/2026) : une donnée **non applicable** par nature (circonscription d'un parrainage vide dans la source : sénateurs, Parlement européen, conseillers départementaux…) s'affiche « — ».
- **Sondages :** toujours afficher institut, commanditaire, dates de terrain, échantillon, lien notice Commission des sondages.
- **Réserve électorale (loi n° 77-808, art. 11) :** gel automatique, calculé depuis les dates de l'élection, du samedi 0 h au dimanche 20 h (heure de Paris) avant chaque tour (2027 : 17–18 avril et 1er–2 mai) : aucun nouveau sondage, aucune mise à jour de la moyenne, aucun commentaire ni titre sur les sondages ; la page reste visible, avec la date de dernière mise à jour et, pour chaque sondage, date de première publication, média et institut (décision du 14/12/2026, `cahier-des-charges/etude-sondages.md`).
- **Paywall réel :** les données complètes ne quittent jamais le serveur sans plan actif. Filtrer et tronquer côté serveur, jamais masquer en CSS seulement.

## 5. Sources open data

Veille et imports : `cahier-des-charges/etude-veille.md` (décisions du 14/12/2026 : un fait tiré d'un texte n'entre qu'après confirmation de Pablo ; un fichier officiel structuré est importé automatiquement avec contrôles ; tout démarre à la mise en ligne de l'app). Sondages (notices de la Commission des sondages, tous les sondages publiés, confirmés par Pablo ; aucun jeu officiel structuré) · Parrainages (Conseil constitutionnel / data.gouv.fr, 2×/semaine) · Maires et communes (RNE) · Programmes (sites officiels des candidats et des partis, quotidien) · Temps de parole (Arcom, à chaque publication) · Actus, agenda et alliances (seules sources d'actualité validées : AFP via Le Monde, Le Figaro et Libération rubrique politique, Public Sénat, LCP, sites et communiqués officiels des partis, Conseil constitutionnel ; flux RSS ; veille toutes les 2-3 h ; une déclaration sur un réseau social n'est retenue que reprise par un de ces médias ; pas de Google News, pas d'API X) · Journal officiel (données ouvertes DILA « JORF », quotidien : décret de convocation, textes électoraux) · Patrimoine (HATVP open data, Journal officiel) · Population (INSEE, populations légales, annuelle) · Équipe municipale et historique des maires (RNE + extractions RNE sur data.gouv.fr ; partiel avant 2014 environ) · Résultats électoraux par commune (ministère de l'Intérieur sur data.gouv.fr : 2017, 2022 ; 2027 les soirs de vote) · Budgets communaux (DGFiP / OFGL, « Comptes des communes 2018-2025 » sur data.gouv.fr, annuelle) · Localisation des communes parrainantes (Conseil constitutionnel + API Géo ou IGN Admin Express) · Financement de campagne (CNCCFP, comptes publiés après décision ; 2027 seulement après l'élection) · Sondages flash après débat (instituts / médias commanditaires, selon publication) · Photos (Wikimedia Commons, licence CC à citer, ou kit presse de l'équipe) · Condamnations judiciaires : aucune source open data, saisie manuelle uniquement.
