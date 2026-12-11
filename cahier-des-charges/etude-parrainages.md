# Étude : module Parrainages sur les données réelles de 2022 (10 déc. 2026)

> Étude réalisée le 10/12/2026 sur la publication finale du Conseil constitutionnel (7 mars 2022). Décisions de Pablo du 10/12/2026 intégrées. Complète `cahier-des-charges-v2.md` (§2 Parrainages) sans le remplacer.

## 1. Source officielle

| Élément | Valeur |
|---|---|
| Jeu de données | « Parrainages des candidats à l'élection présidentielle française de 2022 », data.gouv.fr, organisation **Conseil constitutionnel** (id `61f109d1fdf76c4be0604d0c`) |
| Page | https://www.data.gouv.fr/datasets/parrainages-des-candidats-a-lelection-presidentielle-francaise-de-2022 |
| Licence | `other-pd` |
| Fréquence annoncée | « deux fois par semaine » (`semiweekly`) ; 11 publications du 01/02 au 07/03/2022, les mardis et jeudis |
| Fichiers | 34 : CSV, JSON et XLSX par publication + « derniers parrainages connus » |
| Fichier de référence | publication du 07/03/2022 : https://static.data.gouv.fr/resources/parrainages-des-candidats-a-lelection-presidentielle-francaise-de-2022/20220307-183308/parrainagestotal.csv |
| Site du Conseil constitutionnel | presidentielle2022.conseil-constitutionnel.fr (page « les parrainages » en HTTP 403 lors de l'étude) |

**Mise en garde publiée avec le jeu de données :** « le total des parrainages affiché ne préjuge pas de la validité de la candidature. Seule la décision finale du Conseil constitutionnel fait foi. »

## 2. Format exact

- UTF-8 sans BOM, séparateur `;`, guillemets sur certains champs, fins de ligne LF, dates `jj/mm/aaaa`.
- JSON : mêmes lignes, clés sans accents (`Civilite`, `Prenom`, `Departement`, `DatePublication`), dates ISO `2022-02-01T00:00:00`.
- **Cumulatif :** chaque publication contient les précédentes (vérifié : 01/03 ⊂ 07/03) ; `Date de publication` = publication où le parrainage est apparu.
- **Volume au 07/03/2022 :** 13 427 lignes, 64 personnes parrainées.

| Colonne | Contenu observé |
|---|---|
| Civilité | `M.` (9 889), `Mme` (3 538) |
| Nom | majuscules |
| Prénom | — |
| Mandat | 29 libellés accordés en genre ; 8 712 « Maire », 468 maires délégués |
| Circonscription | selon le mandat : commune, « 3ème circonscription », région, EPCI, circonscription consulaire ; vide sur 2 401 lignes (sénateurs, conseillers départementaux, de Paris, métropolitains de Lyon, collectivités d'outre-mer, Parlement européen, maires d'arrondissement) |
| Département | libellé seul (110 valeurs), dont « Français de l'étranger », « Parlement européen », « Saint-Martin / Saint-Barthélémy », « Wallis et Futuna » |
| Candidat | « NOM Prénom » ; doubles espaces possibles (`SMATI  Rafik`) |
| Date de publication | 11 valeurs |

**Personnes parrainées :** 12 candidats retenus (décision n° 2022-187 PDR) = 12 195 lignes ; 52 autres personnes = 1 232 lignes (dont des candidatures déclarées non retenues, par exemple « TAUBIRA Christiane » 274, et des personnes non candidates, par exemple « PESQUET Thomas » 1).

## 3. Règle légale de rattachement (plafond de 50)

Loi n° 62-1292 du 6 novembre 1962, **article 3, I**, version compilée par les services du Conseil constitutionnel (édition du 1er septembre 2021, https://www.conseil-constitutionnel.fr/sites/default/files/2021-11/20211_loi62.pdf), applicable à 2022 :

- « Une candidature ne peut être retenue que si, parmi les signataires de la présentation, figurent des élus d'au moins trente départements ou collectivités d'outre-mer, sans que plus d'un dixième d'entre eux puissent être les élus d'un même département ou d'une même collectivité d'outre-mer. »
- « les députés et les sénateurs représentant les Français établis hors de France et les conseillers à l'Assemblée des Français de l'étranger, les conseillers à l'Assemblée des Français de l'étranger et les vice-présidents présidents des conseils consulaires sont réputés être les élus d'un même département. »
- « les députés et les sénateurs élus en Nouvelle-Calédonie et les membres des assemblées de province de la Nouvelle-Calédonie sont réputés être élus d'un même département d'outre-mer ou d'une même collectivité d'outre-mer. »
- « les ressortissants français membres du Parlement européen élus en France sont réputés être les élus d'un même département. »
- Présidents d'EPCI : « réputés être les élus du département auquel appartient la commune dont ils sont délégués ».
- Conseillers régionaux : élus des départements correspondant à leur section départementale (art. L. 338-1 du code électoral), avec des règles particulières pour l'Alsace, la Corse et la métropole de Lyon (rattachée au Rhône).

Conséquence : « Français de l'étranger » et « Parlement européen » comptent chacun comme **un groupe** pour le plafond de 50 et pour le seuil de 30, sans code INSEE. Le calcul des jauges doit donc regrouper par **libellé de rattachement**, pas seulement par `departmentCode`.

Pour 2027, la même compilation mentionne la transmission « par voie électronique […] au plus tard à compter du 1er janvier 2027 » : texte à revérifier dans sa version en vigueur avant le branchement 2027.

## 4. Correspondance avec le schéma (après migration du 10/12/2026)

| Endorsement | Source | Remarque |
|---|---|---|
| electionId | constante `presidentielle-2022` | — |
| candidateId | Candidat | rapprochement sur le nom normalisé (espaces multiples) ; les 52 non retenus sont ignorés |
| officialName | Prénom + Nom | — |
| lastName | Nom | **ajouté** le 10/12/2026 (migration `20261210211932_endorsement_person_name`), tel que publié, particule comprise (« MELLON (DE) ») ; tri par nom de famille |
| firstName | Prénom | **ajouté** le 10/12/2026, tel que publié |
| civility | Civilité | **ajouté** |
| role | Mandat | libellé brut |
| constituency | Circonscription | **ajouté**, inclus dans la clé d'unicité (cas réel : deux maires homonymes en Dordogne) |
| inseeCode | Circonscription + Département → COG | maires et maires délégués seulement |
| departmentCode | Département → COG | **facultatif** ; codes INSEE des collectivités d'outre-mer quand ils existent ; vide pour « Français de l'étranger » et « Parlement européen » |
| quotaGroup | Département → règle de l'art. 3, I | **ajouté** : code du département ou de la collectivité d'outre-mer ; sinon `FRANCAIS_ETRANGER`, `PARLEMENT_EUROPEEN`, ou le libellé exact de la source ; index (electionId, candidateId, quotaGroup) |
| publishedAt | Date de publication | 00:00 UTC |
| sourceUrl | URL de la publication data.gouv.fr | — |

Clé d'unicité : `(electionId, officialName, role, departmentCode, constituency)` en `NULLS NOT DISTINCT`.

**EndorsementPublication** (table ajoutée le 10/12/2026) : une ligne par publication du Conseil constitutionnel (electionId, publishedAt, sourceUrl, totalCount, collectedAt), unicité (electionId, publishedAt). `totalCount` conserve le total exact de la source, personnes non retenues comprises (13 427 au 07/03/2022), alors que l'import n'en garde que 12 195.

**Limite connue :** la source publie un libellé commun « Saint-Martin / Saint-Barthélémy » alors que ce sont deux collectivités distinctes (977 et 978) ; ces parrainages ont pour `quotaGroup` ce libellé exact et ne peuvent pas être répartis entre les deux collectivités.

**Rapprochement des communes (COG INSEE 2022) :** maires 8 712 → 8 658 exacts, 2 après normalisation (accents, tirets), 51 en Polynésie française (38) et Nouvelle-Calédonie (13) (fichier `com_comer_2022.csv`) dont 48 par libellé exact et 3 en Nouvelle-Calédonie par table de correspondance explicite (§8), 1 introuvable (« Bors-de-Baignes », Charente, 1 ligne). Recompté dans la source le 10/12/2026 : 51 lignes de mandat « Maire » (51 communes distinctes) ; s'y ajoutent 63 lignes de maires délégués en Polynésie française (114 lignes de maires au total pour les deux collectivités), toutes rattachées par libellé exact.

**Vérification « Bors-de-Baignes » dans l'historique officiel des communes (INSEE, `mvtcommune_2022.csv` du COG 2022, 13 739 mouvements du 19/02/1943 au 01/01/2022) :** aucun libellé « Bors-de-Baignes », ni avant ni après mouvement. Le seul mouvement qui associe Bors et Baignes est le changement de nom du 01/01/2016 de la commune 16053 : « Bors (Canton de Baignes-Sainte-Radegonde) » → « Bors (Canton de Charente-Sud) ». Le COG ne permet donc pas de rattacher officiellement « Bors-de-Baignes » à un code INSEE : `inseeCode` reste vide pour cette ligne, sauf décision contraire. Aucun homonyme dans un même département. Les maires délégués donnent le nom de la **commune nouvelle**, pas de la commune déléguée.

**Candidate :** la source ne fournit que « NOM Prénom ». Les 12 candidats viennent de la décision n° 2022-187 PDR (JORF n° 0056 du 8 mars 2022).

**Municipality :** seuls les champs INSEE (code, nom, département) seront importés pour l'instant (décision 6) ; un seul `sourceUrl` pour des champs multi-sources reste un point ouvert.

## 5. Données préalables et sources

| Donnée | Source officielle | État |
|---|---|---|
| Candidats 2022 | Décision CC n° 2022-187 PDR | Vérifiée |
| Communes 2022 | INSEE, COG 2022 (`cog_ensemble_2022_csv.zip`, fichiers `commune_2022.csv`, `departement_2022.csv`, `comer_2022.csv`, `com_comer_2022.csv`) | Téléchargé, testé |
| Coordonnées | IGN ADMIN EXPRESS COG 2022, couche WFS `ADMINEXPRESS-COG.2022:chef_lieu_commune` (chef-lieu = mairie), jointure `id_com` → `ADMINEXPRESS-COG.2022:commune` (`insee_com`), édition du 15/04/2022 (catalogue IGN), Licence ouverte 2.0 | Fait le 11/12/2026 : `Municipality.latitude`/`longitude` remplies pour 34 949 communes sur 35 040 ; 91 sans position (85 communes de Saint-Pierre-et-Miquelon, Saint-Barthélemy, Saint-Martin, Polynésie française et Nouvelle-Calédonie, absentes d'ADMIN EXPRESS ; 6 communes « mortes pour la France » de la Meuse, sans chef-lieu). API Géo écartée : communes actuelles seulement |
| GeoJSON des départements (carte) | IGN ADMIN EXPRESS COG CARTO, dernière édition (01/01/2026), service WFS data.geopf.fr (Licence ouverte 2.0) | Vérifiée le 10/12/2026 : 101 départements, sans les collectivités d'outre-mer ; `public/carte/departements.geojson` (WGS84, 410 Ko) le 11/12/2026 |
| Fond de carte | OpenFreeMap (instance publique), style Liberty (`https://tiles.openfreemap.org/styles/liberty`, en couleurs ; remplace Positron, trop terne, décision du 11/12/2026) en thème clair et Dark (`https://tiles.openfreemap.org/styles/dark`) en thème sombre ; données OpenStreetMap, schéma OpenMapTiles ; gratuit, sans clé ni inscription, usage commercial autorisé, sans limite de vues ni de requêtes, sans garantie de disponibilité (openfreemap.org, openfreemap.org/tos) ; attribution obligatoire, ajoutée automatiquement par MapLibre depuis la description des tuiles : « OpenFreeMap © OpenMapTiles Data from OpenStreetMap » ; depuis le 11/12/2026, contrôle d'attribution compact (bouton « i ») qui regroupe aussi les sources IGN et la Licence ouverte 2.0 : ouvert au chargement, replié par MapLibre au premier déplacement de la carte, cas admis par les règles d'attribution d'OpenStreetMap (osmfoundation.org, « Attribution Guidelines », cartes interactives : repli « automatically on map interaction such as panning » ; licence retrouvable par un bouton « (i) ») | Décision de Pablo du 11/12/2026, appliquée le 11/12/2026 (remplace le Plan IGN) ; les deux styles répondent 200 ; l'adresse du style Dark n'est pas écrite dans la documentation (Positron et Liberty le sont), elle suit le même schéma |
| Codes postaux | Base officielle des codes postaux (La Poste, data.gouv.fr) | Non vérifiée |
| Population | INSEE, populations légales | Non vérifiée |
| Maire et nuance | RNE ; nuances 2020 : ministère de l'Intérieur | Non vérifiée |

## 6. Décisions de Pablo (10/12/2026)

1. Endorsement : `constituency String?`, `civility String?`, `departmentCode` facultatif, `constituency` dans la clé d'unicité (`NULLS NOT DISTINCT`).
2. Élus hors département : code officiel INSEE quand il existe (986, 977, 978…), sinon vide.
3. Les 52 personnes non retenues sont ignorées à l'import ; le total exact de la source est conservé pour l'affichage (lieu de stockage à décider, voir §8).
4. Référentiel des communes : COG INSEE de l'année de chaque élection.
5. Carte des départements en SVG généré depuis le GeoJSON officiel, sans librairie ; points par commune décidés plus tard.
6. Sources multiples de Municipality reportées ; seuls les champs INSEE sont importés pour l'instant.
7. Table `EndorsementPublication` (id, electionId, publishedAt, sourceUrl, totalCount, collectedAt), unicité (electionId, publishedAt).
8. Endorsement : `quotaGroup` rempli à l'import selon l'art. 3, I de la loi n° 62-1292 ; index (electionId, candidateId, quotaGroup).
9. « Bors-de-Baignes » : vérifier dans l'historique officiel des communes de l'INSEE, sans rien supposer (résultat au §4).
11. Étape 7, données (10/12/2026) : (1B) libellés des départements dans un seul fichier, `src/lib/departments.ts`, source INSEE COG 2022 (`departement_2022.csv` : 101, `comer_2022.csv` : 8), plus « Français de l'étranger », « Parlement européen », « Saint-Martin / Saint-Barthélémy » ; (2B) colonnes `lastName` et `firstName` dans Endorsement depuis « Nom » et « Prénom » ; (3B) circonscription vide affichée « — » (non applicable, exception notée dans CLAUDE.md §4) ; (4A) ordre des départements : codes INSEE (01…19, 2A, 2B, 21…95, 971…989), puis Français de l'étranger, Parlement européen, Saint-Martin / Saint-Barthélémy, défini dans `src/lib/departments.ts`.
15. Mobilisation des élus par parti (décisions du 10/12/2026, §12) : tableau sur la page parrainages de l'élection (1A), table agrégée EndorserMobilisation (2A), conseillers régionaux et assemblées uniques du RNE avec la nuance de leur liste du 1er tour des régionales 2021 des deux côtés (option D, à la place de 3A : candidatures officielles du 2nd tour non publiées nationalement) ; pourcentages sous 0,05 % affichés « < 0,1 % » (c).
14. Nuance des élus parrainants, décisions révisées (rapport ff2e08f) : (1A) DIV et NC = sous-partie grise « Nuance « Divers » » ; (2A) nuance du 2nd tour des municipales 2020 quand elle diffère, élection d'origine « municipales 2020, 2nd tour » ; (3) KLEIN Roland (57) rattaché par la circonscription publiée si elle tranche sans doute, sinon table d'exceptions sans nuance ; (4A) colonne `nuancePublishedAt` ; (5A) « commune de moins de 3 500 hab. » déduit des fichiers 2020 (commune sans liste nuancée). Remplace les barres par famille : sur la page d'un candidat, barres PAR PARTI des parrains (table unique code de nuance sans préfixe L / BC- → parti affiché → famille pour la couleur), triées par nombre décroissant avec nombre et % du total ; barre grise « Sans nuance officielle » toujours en dernier avec 3 sous-parties ; par élu : parti + élection d'origine, ou « Sans nuance officielle » ; code non rattachable à un parti sans doute : libellé officiel, signalé.
13. Nuance des élus parrainants (décisions du 10/12/2026) : (1) pas de camembert ; sur la page d'un candidat, les barres par mandat sont remplacées par des barres par famille politique des parrains (mêmes couleurs de famille que les candidats), plus une barre grise « Sans nuance officielle » toujours affichée en dernier, découpée en « commune de moins de 3 500 hab. » et « non trouvé ou sans source » ; la jauge des 500 reste la plus visible ; par élu : « nuance, élection d'origine » ou « Sans nuance officielle » ; (2) codes ambigus : DIV et NC → part grise ; UGE et UCG → GAUCHE ; UCD → DROITE ; UDI → CENTRE ; REG et GJ → SANS_ETIQUETTE ; le reste selon la table de etude-parrainages.md §9 ; (3) les 5 jeux sans licence explicite sont réutilisés sous le régime du CRPA : source et date de mise à jour citées, données non modifiées.
12. Nuance des élus parrainants (10/12/2026, voir §9) : (1A) camembert sur toutes les présentations, part grise « Sans nuance officielle » visible, découpée en « commune de moins de 3 500 hab. » et « non trouvé ou sans source » ; (2A) regroupement par famille politique (classement indicatif de l'Observatoire) ; (3A) par élu : nuance + élection d'origine, « Sans nuance officielle » sinon ; (4A) colonnes nuance, élection d'origine et source sur Endorsement ; (5A) arrêt sur ambiguïté d'homonyme + table d'exceptions explicite ; (6A) Lyon, Français de l'étranger, Parlement européen sans nuance ; (7A) licences vérifiées avant import.
10. Étape 7, page de parrainages d'un candidat (10/12/2026) : adresse `/[election]/parrainages/[slug]` (404 si slug inconnu pour l'élection) ; par élu : nom et prénom, mandat, circonscription ou commune, département, date de publication ; tri par département puis nom ; pages de 50 (`?page=`, côté serveur, valeur invalide = page 1) ; répartition par mandat regroupée au masculin (table explicite dans un seul fichier), barres en gris `--faint` ; en-tête = carte de l'écran Parrainages ; carte des communes et couleur de mairie reportées (étape 8) ; tout visible tant que l'authentification n'existe pas ; aucun filtre ; export CSV reporté avec le paywall ; lien « Voir ses N parrainages » sous les jauges de chaque carte de l'écran Parrainages.

## 7. Plan en 9 étapes

1. ~~Décisions et migration du schéma Endorsement~~ → fait le 10/12/2026 (migrations `20261209235726_endorsement_constituency` et `20261210000251_endorsement_quota_publication`).
2. ~~Référentiel communes : import COG 2022 dans Municipality, champs INSEE seulement~~ → fait le 10/12/2026 : script `scripts/import-cog-2022.ts` (`npx tsx scripts/import-cog-2022.ts`), upsert sur `inseeCode`, relancé deux fois.
   - Sources : `commune_2022.csv` (lignes `TYPECOM = COM` uniquement : 34 955 ; communes déléguées, associées et arrondissements municipaux exclus) et `com_comer_2022.csv` (lignes de nature COM : Saint-Pierre-et-Miquelon 975 : 2, Saint-Barthélemy 977 : 1, Saint-Martin 978 : 1, Polynésie française 987 : 48, Nouvelle-Calédonie 988 : 33 ; ajout de 975, 977, 978 le 10/12/2026), https://www.insee.fr/fr/statistiques/fichier/6051727/.
   - Champs remplis : `inseeCode`, `name` (LIBELLE), `departmentCode` (DEP, ou code COMER), `sourceUrl` (URL du fichier), `publishedAt` (communes : 29/06/2022, dernière mise à jour du fichier Communes indiquée sur la page INSEE ; COMER : 17/05/2022, date « Dernière mise à jour » de la page). `postalCodes` vide ; aucun autre champ.
   - Résultat en base : 35 040 communes = 34 955 + 85, 35 040 codes distincts (deux passages).
3. ~~Candidats 2022 : les 12 retenus, source décision n° 2022-187 PDR~~ → fait le 10/12/2026 dans `prisma/seed.ts` : upsert sur (electionId, slug), `status` OFFICIEL, `fullName` tel qu'écrit dans l'article 1er de la décision sans la civilité, `sourceUrl` https://www.conseil-constitutionnel.fr/decision/2022/2022187PDR.htm, `publishedAt` 2022-03-08T00:00:00Z (JORF n° 0056 du 8 mars 2022) ; aucun autre champ rempli. Seed lancé deux fois : 12 candidats, aucun doublon.

   **Rattachement prévu pour l'étape 4 (colonne `Candidat` du fichier des parrainages → slug) :** table de correspondance explicite, comparaison exacte de la chaîne de la source, sans rapprochement approximatif. Les 12 chaînes ci-dessous ont été vérifiées présentes à l'identique dans la publication du 07/03/2022 :

   | Colonne `Candidat` (source) | Lignes | slug |
   |---|---|---|
   | ARTHAUD Nathalie | 576 | nathalie-arthaud |
   | ROUSSEL Fabien | 626 | fabien-roussel |
   | MACRON Emmanuel | 2 098 | emmanuel-macron |
   | LASSALLE Jean | 642 | jean-lassalle |
   | LE PEN Marine | 622 | marine-le-pen |
   | ZEMMOUR Éric | 741 | eric-zemmour |
   | MÉLENCHON Jean-Luc | 906 | jean-luc-melenchon |
   | HIDALGO Anne | 1 440 | anne-hidalgo |
   | JADOT Yannick | 712 | yannick-jadot |
   | PÉCRESSE Valérie | 2 636 | valerie-pecresse |
   | POUTOU Philippe | 596 | philippe-poutou |
   | DUPONT-AIGNAN Nicolas | 600 | nicolas-dupont-aignan |

   Total : 12 195 lignes. Toute autre valeur (52 personnes, 1 232 lignes) est ignorée et seulement comptée dans `EndorsementPublication.totalCount`. Garde-fou : l'import s'arrête si l'une des 12 chaînes attendues est absente du fichier (changement de format ou de graphie).
4. ~~Import parrainages 2022 : script idempotent depuis la publication du 07/03/2022~~ → fait le 10/12/2026 : `scripts/import-parrainages-2022.ts` (`npx tsx scripts/import-parrainages-2022.ts`), relancé deux fois (12 195 insérés, puis 0 inséré et 12 195 mis à jour).
   - Endorsement : 12 195 lignes (totaux par candidat identiques à la table de l'étape 3) ; `departmentCode` par libellé exact du COG 2022 (`departement_2022.csv`, `comer_2022.csv`), « Wallis et Futuna » → 986 ; vide pour « Français de l'étranger », « Parlement européen » et « Saint-Martin / Saint-Barthélémy » ; `quotaGroup` selon §4.
   - `inseeCode` (maires et maires délégués) : libellé exact dans le département, sinon libellé normalisé (accents, casse, tirets, apostrophes) unique, sinon vide. Sur les 12 candidats : 2 après normalisation (« Montgaillard en Albret », « FAUX »), 3 en Nouvelle-Calédonie par table de correspondance explicite (§8), 1 sans rattachement : « Bors-de-Baignes » (Charente).
   - EndorsementPublication : 07/03/2022, `totalCount` 13 427.
5. ~~Contrôles : totaux par candidat contre le fichier, qualification à 500 contre la décision du Conseil constitutionnel~~ → fait le 10/12/2026 : `scripts/controle-parrainages-2022.ts` (`npx tsx scripts/controle-parrainages-2022.ts`), lecture seule, relançable, code de sortie 1 en cas d'écart ; source et table de correspondance partagées avec l'import dans `scripts/lib/parrainages-2022-source.ts`. Lancé deux fois : aucun écart.
   - Totaux : les 12 candidats ont en base exactement le nombre de lignes du fichier (576 à 2 636) ; `EndorsementPublication.totalCount` = 13 427 = lignes du fichier.
   - Qualification (loi n° 62-1292, art. 3, I ; règle de calcul : présentations retenues = somme par `quotaGroup` de min(nombre, 50), cahier §2 « plafond 50 retenues ») : les 12 remplissent les 3 conditions (≥ 500 retenues, de 75 à 107 groupes ≥ 30). Le plafond limite les présentations retenues, pas les présentations reçues : 4 candidats dépassent 50 présentations reçues dans un groupe (Macron 987 : 110, Pécresse 77 : 105, Hidalgo 31 : 96, Jadot 69 : 70), sans effet sur la qualification (retenues après plafond : 2 009, 2 441, 1 339, 692).
   - Décision n° 2022-187 PDR : les 12 noms de l'article 1er (lus sur la page du Conseil constitutionnel) = les 12 `Candidate.fullName` en base, tous qualifiés ; la décision ne publie aucun total de présentations.
6. ~~Écran Parrainages : jauges 500 signatures, 30 départements ou collectivités, plafond 50, calcul côté serveur selon les règles de rattachement du §3 ; chaque jauge porte une pastille « i » (règle en une phrase + lien vers la loi n° 62-1292), première construction de cette pastille, texte des règles stocké en un seul endroit du code.~~ → fait le 10/12/2026 : `/[election]/parrainages` ; règles, phrases et calcul (`computeEndorsementQuota`, partagé avec le script de contrôle) dans `src/lib/endorsement-rules.ts` ; pastilles « i » sur le bloc des 3 règles en tête de page (`src/components/info-dot.tsx`).
7. ~~Page de parrainages d'un candidat : liste et répartition par mandat~~ → fait le 10/12/2026 (choix : §6, décisions 10 et 11) : `/[election]/parrainages/[slug]` (404 si slug inconnu pour l'élection) ; données : migration `20261210211932_endorsement_person_name` (lastName, firstName, facultatifs), import relancé deux fois, `src/lib/departments.ts` (libellés INSEE COG 2022 et ordre d'affichage) ; regroupement des mandats `src/lib/endorsement-roles.ts` (28 libellés → 17 groupes) ; calcul côté serveur `getCandidateEndorsementPage` (`src/lib/endorsements.ts`). Contrôle : somme de la répartition par mandat = total pour les 12 candidats ; `controle-parrainages-2022.ts` sans écart.
8. ~~Carte des départements~~ → carte SVG faite (commit 254ac60) puis refusée le 11/12/2026 (trop sombre, encarts d'outre-mer trop gros) ; remplacée le 11/12/2026 par une carte MapLibre GL JS sur `/[election]/parrainages/[slug]` (décisions de Pablo du 11/12/2026) :
   - `maplibre-gl` 6.22.0 (version fixée), composant client chargé par `next/dynamic` sans rendu serveur (`src/components/endorsement-map-canvas.tsx`, worker déclaré par `setWorkerUrl(new URL(…, import.meta.url))`, méthode documentée pour Turbopack) ; fond OpenFreeMap depuis le 11/12/2026 : Liberty en thème clair (Positron d'abord, remplacé le 11/12/2026), Dark en thème sombre, bascule automatique selon le thème du système ; attribution compacte (bouton « i ») : OpenFreeMap / OpenMapTiles / OpenStreetMap lue par MapLibre dans la description des tuiles, puis contours IGN ADMIN EXPRESS COG CARTO et positions IGN ADMIN EXPRESS COG 2022 avec leur édition et la Licence ouverte 2.0 (§5) ; aucun texte sous la carte ni au-dessus (légende des épingles et paragraphe des sources retirés le 11/12/2026) ; ancien fond Plan IGN et transformation de ses couleurs (`src/lib/plan-ign-style.ts`) retirés ; sources et conditions dans `src/lib/map-sources.ts`.
   - Contours : `scripts/generate-departments-map.ts` adapté (même source et datation, option A) écrit `public/carte/departements.geojson` (WGS84, Douglas-Peucker 0,005°, 4 décimales, 410 Ko, 138 Ko compressé) et `src/lib/department-contours.ts` (source, édition) ; contours fins sans aplat, département survolé ou sélectionné légèrement teinté (bleu du site).
   - Communes : `scripts/import-positions-communes-2022.ts` (relançable, vérifie l'édition au catalogue IGN) remplit `Municipality.latitude`/`longitude` depuis ADMIN EXPRESS COG 2022 (§5) ; 114 parrainages de 55 communes de Polynésie française (101) et de Nouvelle-Calédonie (13) sans position, listés dans le panneau « position non disponible, sans épingle ».
   - Interactions : vue de départ France métropolitaine ; boutons de recentrage France métropolitaine, Guadeloupe, Martinique, Guyane, La Réunion, Mayotte ; liste déroulante des 101 départements (accès clavier) ; clic sur un département → zoom, une épingle par commune (couleur de la famille du parti, gris si sans nuance, nuance « Divers » ou familles différentes ; nombre d'élus si plusieurs), panneau latéral (total, retenues après plafond, barres par parti, communes et parrains : nom, mandat, parti ; « Élus sans commune ») ; clic sur une épingle → élus de la commune ; 975, 977, 978, 986, 987, 988, Français de l'étranger, Parlement européen, Saint-Martin / Saint-Barthélémy en liste cliquable ouvrant le même panneau.
   - Données : Route Handler `/api/parrainages/groupe?election=&candidat=&groupe=` (`getCandidateGroupEndorsements`, `src/lib/endorsements.ts`), chargé à la demande ; calcul des barres par parti partagé avec la page (`summarizeNuances`). Tout visible tant que l'authentification n'existe pas (paywall à brancher dans ce Route Handler).
   - Retirés : `src/lib/department-map.ts`, `src/components/department-map.tsx`, `department-map-view.tsx`, jetons `--map-0` à `--map-5`.
   - Contrôle : pour les 12 candidats, somme des panneaux des 101 départements + groupes hors carte = total (576 à 2 636), et dans chaque panneau, élus des communes + élus sans commune = total du groupe.
9. Branchement 2027 : étude du 11/12/2026 (sans code ni base), décisions de Pablo attendues.

   **9.1 Publications 2022 et 2017 (API data.gouv.fr, fichiers relus le 11/12/2026)**
   - Règle : loi n° 62-1292, art. 3, I (compilation du Conseil constitutionnel, https://www.conseil-constitutionnel.fr/sites/default/files/2021-11/20211_loi62.pdf) : « Au fur et à mesure de la réception des présentations, le Conseil constitutionnel rend publics, au moins deux fois par semaine, le nom et la qualité des citoyens qui ont valablement présenté des candidats » ; « Une fois envoyée, une présentation ne peut être retirée » ; présentations reçues « au plus tard le sixième vendredi précédant le premier tour de scrutin à dix-huit heures », soit le **12/03/2027 à 18 h** pour un 1er tour le 18/04/2027 ; liste des candidats « au plus tard le quatrième vendredi précédant le premier tour », soit le **26/03/2027** (dates calculées).
   - 2022 (jeu `61f109d1fdf76c4be0604d0c`, créé le 26/01/2022, fréquence `semiweekly`) : 11 publications, mardi et jeudi (01/02 au 03/03), dernière le lundi 07/03 ; dépôt sur data.gouv.fr le jour même entre 17 h 09 et 19 h 21 (UTC), sauf celles des 17/02 et 24/02, déposées le lendemain (08 h 59 et 11 h 15). Par publication : 3 nouvelles ressources (CSV, JSON, XLSX) à une nouvelle adresse horodatée (`/AAAAMMJJ-HHMMSS/`), plus une ressource fixe « derniers parrainages connus » (id `3e34f95f-917f-4d34-9524-eec88284bfd1`) remplacée à chaque fois ; adresse stable qui redirige vers la dernière version : https://www.data.gouv.fr/fr/datasets/r/3e34f95f-917f-4d34-9524-eec88284bfd1 (301 vérifié).
   - 2017 (jeu `58b9774c88ee3824533614cb`) : 6 publications (01/03 au 18/03/2017), CSV et JSON, déposées 2 à 6 jours après la date de la publication.
   - Changements de format observés : 2017 → 2022 : colonne « Candidat-e parrainé-e » devenue « Candidat », fins de ligne CRLF devenues LF, XLSX ajouté ; entre publications 2022 : « Date de publication » entre guillemets ou non selon le fichier (01/02 au 10/02 et 07/03 : guillemets ; 15/02 au 03/03 : sans) ; UTF-8 sans BOM partout ; intitulés des ressources irréguliers (« XSLX », espaces).
   - Cumul et retraits : chaque publication reprend les précédentes, mais **pas strictement** : 2022 : 4 lignes disparues (08/02 : civilité corrigée ; 10/02 : circonscription corrigée ; 15/02 : candidat corrigé, et 1 ligne disparue sans remplacement) ; 2017 : 106 (dont 103 au 18/03 : libellé de département changé). Aucune ligne modifiée à clé constante : une correction = une ligne retirée + une ligne ajoutée.
   - 2027 : aucun jeu de données du Conseil constitutionnel sur data.gouv.fr au 11/12/2026 (4 jeux, dont 2017 et 2022) ; `presidentielle2027.conseil-constitutionnel.fr` ne répond pas (le site 2022 répond 200). Décret n° 2026-1137 du 9/12/2026 (JORF du 10/12/2026, https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055222133 ; texte collé par Pablo depuis Légifrance le 11/12/2026, Légifrance restant en HTTP 403 pour les outils) : à partir du 1/01/2027, présentations adressées au Conseil constitutionnel par voie postale **ou** par voie électronique (copie du formulaire rempli et signé, par le téléservice du Conseil constitutionnel, après identification électronique présumée fiable et certifiée) ; **aucune règle de publication modifiée** (publication au fur et à mesure, au moins deux fois par semaine, loi n° 62-1292, art. 3, I). Rien d'annoncé sur le format ou l'adresse des données 2027.

   **9.2 Ce que l'import 2022 doit changer pour tourner en continu**
   - Source : lire l'API du jeu de données (`/api/1/datasets/{id}/`) et ne traiter que si la ressource « derniers parrainages connus » (ou la plus récente) a une date de modification nouvelle ; date de publication = maximum de « Date de publication » du fichier ; `EndorsementPublication` reste la trace (une ligne par publication, `totalCount`).
   - Idempotence : relance sans effet si la publication est déjà en base (unicité electionId + publishedAt) ; upsert sur la clé d'unicité existante.
   - Publications successives : traiter le fichier cumulatif comme l'état complet ; ajouter les nouvelles lignes, **retirer** celles absentes (corrections du Conseil, cf. 9.1) ; arrêt et alerte si les retraits dépassent un seuil (à décider) ; `publishedAt` d'un parrainage = sa « Date de publication » d'origine.
   - Changement de format : vérifier avant toute écriture : en-tête exact (guillemets tolérés), encodage UTF-8, séparateur, dates `jj/mm/aaaa`, libellés de département connus, total en baisse ; sinon arrêt sans écriture et alerte. 2017 → 2022 montre qu'un nom de colonne peut changer.
   - Candidats 2027 inconnus : le fichier liste toute personne parrainée (64 en 2022, 52 non candidates ou non retenues) ; la table explicite `CANDIDATE_SLUGS` ne peut plus être fixe : options en 9.3.
   - Nuances des élus 2027 : dernières élections publiées (data.gouv.fr, ministère de l'Intérieur, Licence ouverte 2.0) : municipales 2026 (T1 et T2, `CODE_NUANCE_DE_LISTE`, élus par liste), législatives 2024 (liste provisoire des élus), sénatoriales 2023 et 2026 (résultats) ; départementales et régionales : 2021 restent les dernières trouvées ; RNE (20/11/2026) : aucune nuance ; grille 2026 et familles 2027 : point ouvert existant (§9). Couverture attendue des maires : 17,8 % (§9).
   - Référentiel des communes : COG 2027 (décision 4 : COG de l'année de l'élection) ; mêmes rattachements (exceptions à revoir).
   - Recalculs après chaque import : nuances, positions (communes nouvelles), jauges (calcul déjà côté serveur).

   **9.3 Options**
   - Planification (le site n'est pas déployé) :
     - (A) Vercel, route protégée appelée par Cron Jobs : Hobby limité à 1 fois par jour, à l'heure près (±59 min), et réservé à l'usage personnel ou non commercial (conditions de Vercel) ; Pro (20 $/mois, crédit d'usage de 20 $ inclus) : jusqu'à 1 fois par minute ; Cron Jobs annoncés comme fonction ancienne remplacée par Vercel Schedules (bêta ; Hobby : toutes les 15 min, 5 000 exécutions par période) ; durée maximale d'une fonction : 300 s par défaut, durée de l'import en production à mesurer.
     - (B) GitHub Actions (`schedule`) lançant le script : 5 min minimum, retards possibles en charge (« some queued jobs may be dropped », doc GitHub) ; minutes gratuites du dépôt privé non vérifiées ; secret DATABASE_URL à stocker chez GitHub.
     - (C) Lancement manuel (`npx tsx`) deux fois par semaine : sans coût, dépend d'une personne.
     - Recommandation : (C) tant que le site n'est pas déployé, puis (A) en Pro (le paiement par Stripe rend le site commercial) avec vérification toutes les heures et toutes les 15 min les mardis et jeudis de 17 h à 22 h (heure de Paris), relance sans effet si rien n'a changé.
   - Candidats inconnus : (A) table de correspondance éditée à la main (comme 2022) + alerte avec les noms nouveaux et leur nombre de parrainages, parrainages conservés hors base jusqu'à l'ajout ; (B) création automatique d'un Candidate au statut « présenté » ; (C) nouvelle table d'attente (décision de Pablo, règle des 25 tables). Recommandation : (A).
   - Alerte : (A) courriel par Resend (déjà prévu dans la pile pour les liens magiques) ; (B) journal + ligne d'état sur la page d'administration. Recommandation : (A).
   - Seuil de retraits : (A) arrêt dès 1 retrait ; (B) arrêt au-delà de 1 % des lignes ; recommandation : (B), retraits listés dans l'alerte (2017 : 104 au 18/03 sur 14 296, 0,7 %).

   **9.4 Plan**
   1. Décisions de Pablo (options 9.3).
   2. Généraliser le script : élection et jeu de données en paramètres, lecture de l'API data.gouv.fr, contrôles de format, ajout et retrait.
   3. Rejouer les 11 publications 2022 dans l'ordre sur une base de test : état final identique à l'import actuel (12 195 lignes, contrôle sans écart), 4 retraits constatés.
   4. Candidats inconnus et alerte selon les décisions.
   5. Nuances 2027 (municipales 2026, législatives 2024, sénatoriales 2023 et 2026) : étude puis import, comme pour 2022.
   6. Route de collecte protégée + planification, au déploiement.
   7. Dès la création du jeu 2027 par le Conseil constitutionnel : vérifier son format sur la 1re publication (en-tête, encodage, libellés, ressource fixe « derniers parrainages connus », **colonne éventuelle sur le mode de dépôt, postal ou électronique**, décret n° 2026-1137), puis brancher ; toute colonne nouvelle = arrêt de l'import et décision de Pablo.

   **9.5 Décisions de Pablo (11/12/2026, rapport 9d110bb)**
   - Planification : (C) lancement manuel (`npx tsx`) deux fois par semaine tant que le site n'est pas déployé ; puis (A) Vercel Pro, choix entre Cron Jobs et Schedules à trancher au déploiement ; vérification toutes les heures, et toutes les 15 min les mardis et jeudis de 17 h à 22 h (heure de Paris).
   - Candidats inconnus : (A) table de correspondance tenue à la main + alerte listant les nouveaux noms et leur nombre de parrainages.
   - Alerte : (A) courriel par Resend.
   - Retraits : (B) arrêt au-delà de 1 % des lignes de la publication précédente, avec la liste des retraits dans l'alerte ; en dessous, retraits appliqués et listés.

## 8. Points ouverts

- ~~Stockage du total exact de la source~~ → table `EndorsementPublication`, décidée et créée le 10/12/2026.
- ~~Code de « Saint-Martin / Saint-Barthélémy » et regroupement des élus sans code~~ → `quotaGroup`, décidé le 10/12/2026 (limite Saint-Martin / Saint-Barthélémy au §4).
- « Bors-de-Baignes » : aucun rattachement officiel dans le COG (voir §4) ; `inseeCode` vide sauf décision contraire.
- ~~Nouvelle-Calédonie : 3 libellés différents du COG~~ → décidé le 10/12/2026 (option B) : table de correspondance explicite dans `scripts/import-parrainages-2022.ts` (`MUNICIPALITY_EXCEPTIONS`), codes vérifiés dans `com_comer_2022.csv` : « Mont-Dore (Le) » → 98817 (« Le Mont-Dore »), « Île-des-Pins (L') » → 98809 (« L'Île-des-Pins »), « Boulouparis » → 98802 (« Bouloupari »). Sur toute la source, ces 3 libellés et « Bors-de-Baignes » étaient les seuls maires non rattachés par libellé exact ou normalisé ; §4 corrigé le 10/12/2026. Seul « Bors-de-Baignes » reste sans inseeCode.

## 9. Nuance politique des élus parrainants (étude du 10/12/2026, sans code ni base)

**Sources (ministère de l'Intérieur, data.gouv.fr)** et rattachement par nom + prénom + commune (maires) ou département (autres mandats) :

| Source | Champ | Licence sur data.gouv.fr |
|---|---|---|
| Municipales 2020, candidatures T1 et T2 | « Nuance Liste » (communes de 3 500 hab. et plus et chefs-lieux d'arrondissement seulement, mention du fichier) | non précisée |
| Législatives 2017, candidats T1 | « Nuance candidat », « Nuance Supp. » | Licence ouverte (fr-lo) |
| Sénatoriales 2017, candidats + résultats | nuance de liste (résultats, par n° de dépôt) et nuance des candidats au scrutin majoritaire | Licence ouverte (fr-lo) |
| Sénatoriales 2020, candidatures | « Nuance de liste », « Nuance candidat » | non précisée |
| Départementales 2021, candidatures T1 | « Nuance Binôme » | non précisée |
| Régionales 2021, candidatures T1 (avec Corse, Martinique, Guyane) | « Nuance Liste » | non précisée |
| Européennes 2019 | aucune nuance | Licence ouverte |
| RNE (novembre 2026) et maires sortants au 27/02/2026 | aucune nuance | Licence ouverte 2.0 |

**Licence « non précisée » :** aucune mention de licence dans les descriptions ni les ressources de ces jeux (API data.gouv.fr, 10/12/2026) ; le site du ministère répond HTTP 403 aux outils. Guide CADA-CNIL de la publication en ligne et de la réutilisation des données publiques (p. 20-22) : « Il n'y a pas d'obligation pour les administrations de fixer une licence pour leurs données publiques mises à disposition gratuitement » ; réutilisation libre par principe (CRPA, art. L. 321-1 et suivants), sous réserve que les informations « ne soient pas altérées, que leur sens ne soit pas dénaturé et que leurs sources et la date de leur dernière mise à jour soient mentionnées », et du respect des règles sur les données à caractère personnel. Ce n'est donc pas la Licence ouverte par défaut, mais le régime du CRPA.

**Couverture des parrainages 2022 :** 4 946 / 12 195 (40,6 %) ; maires 1 292 / 7 708 (16,8 %), dont 5 098 en communes de moins de 1 000 hab. et 1 258 de 1 000 à 3 499 hab. sans nuance ; conseillers départementaux 99,8 %, régionaux 91,8 %, députés 95,1 %, sénateurs 88,0 %, conseillers de Paris 100 % ; par candidat de 4,4 % (Lassalle) à 65,6 % (Hidalgo).

**2027 (municipales 2026) :** la réforme a généralisé le scrutin de liste (listes déposées dans les 34 836 communes), mais la circulaire du ministre de l'Intérieur du 2 février 2026 retient le seuil de 3 500 habitants et les chefs-lieux d'arrondissement (réponse ministérielle à la question écrite n° 08112, JO Sénat du 25/06/2026 ; Conseil d'État, 27/02/2026, n° 512694, recours rejetés ; six blocs : extrême gauche, gauche, divers, centre, droite, extrême droite). Fichiers 2026 (Licence ouverte 2.0) : 3 282 communes avec au moins une liste nuancée ; sur les communes des 8 091 maires et maires délégués parrains de 2022, la liste gagnante de 2026 est nuancée dans 1 444 cas (17,8 %), contre 17,7 % rattachés en 2022 : pas de gain. La question au Sénat cite un mémento du ministère selon lequel « une nuance individuelle est attribuée à tous les maires, quelle que soit la taille de la commune » ; aucun fichier publié de cette nuance n'a été trouvé sur data.gouv.fr (ni dans les résultats 2026, colonne `CODE_NUANCE_DE_LISTE` vide pour les petites communes, ni dans le RNE).

**Table de correspondance proposée (grilles 2017-2021 → familles ; préfixes `L` des listes et `BC-` des binômes retirés ; libellés à confirmer dans les circulaires, Légifrance inaccessible aux outils) :**

| Code | Famille proposée | Parrainages 2022 rattachés |
|---|---|---|
| EXG | EXTREME_GAUCHE | 0 |
| COM, SOC, RDG, DVG, UG | GAUCHE | COM 49, SOC 337, RDG 1, DVG 561, UG 519 |
| FI | GAUCHE (décision du 10/12/2026 pour 2022) | 18 |
| ECO, VEC | ECOLOGISTE | ECO 91, VEC 8 |
| REM, MP, MDM, UC, DVC | CENTRE | REM 302, MP 3, MDM 38, UC 70, DVC 229 |
| LR, DVD, UD, DLF, DSV | DROITE | LR 539, DVD 663, UD 415, DLF 1, DSV 0 |
| FN, RN, EXD, UXD | EXTREME_DROITE | FN 8, RN 257, EXD 6, UXD 0 |

**Codes ambigus, non tranchés :** DIV « divers » (159 : SANS_ETIQUETTE ou part grise ?) ; UGE union gauche-écologistes (286 : GAUCHE ou ECOLOGISTE ?) ; UCD union centre-droite (242 : CENTRE ou DROITE ?) ; UCG union centre-gauche (7 : CENTRE ou GAUCHE ?) ; UDI (47 : CENTRE ou DROITE ?) ; REG régionalistes (18) ; GJ gilets jaunes (0) ; NC (1, municipales 2020, libellé à confirmer). Pour 2027 : grille 2026 (26 codes de liste, libellés publiés dans le fichier des candidatures) avec LFI dans le bloc extrême gauche (point ouvert « familles 2027 »).

## 10. Import des nuances : arrêt avant le code (10/12/2026)

Mesures sur les fichiers officiels 2017-2021 et les 12 195 parrainages 2022 (lecture seule) :
- **Homonymes :** une seule ambiguïté entre personnes différentes : KLEIN Roland (Moselle, président d'EPCI), présent sur deux listes de communes différentes (57606 LDVC, 57630 LDVD). Aucune ambiguïté dans les fichiers des législatives 2017, sénatoriales, départementales et régionales.
- **1er tour ≠ 2nd tour (municipales 2020) :** 62 parrains figurent sur une liste nuancée différemment au 1er et au 2nd tour (fusion de listes) : 27 maires (ex. LSOC → LUG, LLR → LDVD) et 35 élus de Paris et Lyon (conseillers de Paris, maires d'arrondissement : LVEC au 1er tour, LUG au 2nd) ou présidents d'EPCI. Aucune règle de priorité n'est écrite.
- **DIV et NC :** décision « part grise », mais la barre grise n'a que deux sous-parties (« commune de moins de 3 500 hab. », « non trouvé ou sans source ») et aucune ne décrit une nuance officielle « Divers ».
- **Population :** `Municipality.population` est vide (COG seul). Sans population INSEE, « commune de moins de 3 500 hab. » ne peut venir que des fichiers 2020 : commune présente sans aucune liste nuancée (le ministère ne nuance que les communes de 3 500 hab. et plus et les chefs-lieux d'arrondissement).
- **Date de la source :** la décision 3 (date de mise à jour citée) et CLAUDE.md §4 (`publishedAt` sur toute donnée) demandent une date pour la nuance : une 4e colonne s'ajouterait aux 3 décidées (nuance, élection d'origine, source).

## 11. Import des nuances : fait (10/12/2026)

- Colonnes `Endorsement.nuance` (code tel que publié), `nuanceElection`, `nuanceSourceUrl`, `nuancePublishedAt` (date de mise à jour de la ressource data.gouv.fr). Nuance vide avec source : commune présente dans les candidatures 2020 sans liste nuancée (« commune de moins de 3 500 hab. ») ; tout vide : non trouvé ou sans source.
- `scripts/import-nuances-parrainages-2022.ts`, relançable (lancé deux fois, résultats identiques) : avec nuance 4 984 / 12 195 (40,9 % ; étude : 40,6 %, écart dû aux députés des Français de l'étranger, code « ZZ », et à tous les candidats des résultats sénatoriaux 2017) ; communes sans liste nuancée 6 551 ; non trouvé ou sans source 660 ; par source : municipales 2020 1 555, 2nd tour 64, départementales 2021 1 539, régionales 2021 1 032, législatives 2017 512, sénatoriales 2017 141, sénatoriales 2020 141.
- Ambiguïtés tranchées (table `AMBIGUITY_EXCEPTIONS`) : KLEIN Roland → Sarrebourg ; VIAL Cédric et BERTHET Martine (Savoie, mêmes personnes en 2017 et 2020) → nuance 2020. Listes illisibles du fichier du 1er tour 2020 ignorées : Le Lardin-Saint-Lazare (24229) liste 1, Bas-en-Basset (43020) liste 2.
- Table `src/lib/endorser-nuances.ts` : libellés officiels lus dans la circulaire des municipales 2020 (annexes 1 et 2) et la grille des sénatoriales 2020 ; codes sans grille lisible affichés tels quels : UGE, UCD, UCG, DSV, MP, NC.
- Page candidat : somme des barres = total pour les 12 candidats ; part avec nuance de 4,4 % (Lassalle) à 66,1 % (Hidalgo).

## 12. Mobilisation des élus par parti : fait (10/12/2026)

**11/12/2026 :** tableau retiré de l'écran `/[election]/parrainages` (décision de Pablo : la répartition par parti des parrains sur la page candidat suffit) ; table EndorserMobilisation et script conservés, sans affichage.

- Élus habilités (gagnants, personnes) : députés 2017 (feuille « Elus » des résultats du 2nd tour) ; sénateurs 2017 (feuille des élus) et 2020 (proportionnelle : plus forte moyenne, sièges = candidats − 2, art. L. 300 ; majoritaire : sièges déduits des voix, élus au 1er tour à la majorité absolue et au quart des inscrits, art. L. 294, puis au 2nd tour ; total 172 contrôlé) ; conseillers départementaux 2021 (binômes « Elus ») ; conseillers régionaux et membres des assemblées de Corse, Guyane et Martinique en fonction au 4 mars 2022 d'après le RNE, nuance de leur liste du 1er tour des régionales 2021 (région + nom + premier prénom, une seule nuance sinon compté à part) ; municipales 2020 : maire = tête de la liste ayant le plus de sièges au dernier tour (≥ 1 000 hab. ; « LNC » = sans nuance), maires d'arrondissement et conseillers de Paris par secteur, communes < 1 000 hab. sans nuance.
- Personnes : mandats regroupés par département + nom + premier prénom, élu compté une fois dans le mandat nuancé de l'élection la plus récente. 41 971 mandats, 40 316 personnes.
- Parrains : rattachés à l'élu (commune pour les maires, département + nom + premier prénom sinon ; conseillers de Paris et maires d'arrondissement par la nuance de l'import) : 11 072 sur 12 195 ; non rattachés : 850 mandats non couverts, 255 élus non retrouvés, 17 élus déjà rattachés, 1 homonyme ambigu.
- Résultat 2022 (élus / parrains / taux) : RN 255 / 237 / 92,9 % ; PCF 104 / 94 / 90,4 % ; LREM / Renaissance 324 / 287 / 88,6 % ; Écologistes 129 / 106 / 82,2 % ; MoDem 45 / 35 / 77,8 % ; UGE 468 / 348 / 74,4 % ; Union de la gauche 797 / 568 / 71,3 % ; PS 453 / 321 / 70,9 % ; Union du centre 102 / 71 / 69,6 % ; LR 712 / 481 / 67,6 % ; Union de la droite 864 / 520 / 60,2 % ; UCG 24 / 12 / 50,0 % ; UCD 689 / 336 / 48,8 % ; UDI 78 / 34 / 43,6 % ; Divers gauche 1 099 / 451 / 41,0 % ; Régionaliste 98 / 35 / 35,7 % ; Divers droite 1 682 / 554 / 32,9 % ; Divers centre 584 / 191 / 32,7 % ; Divers 476 / 100 / 21,0 % ; taux masqués (moins de 20 élus) : LFI 17 / 17, PRG 15 / 1, Extrême droite 6 / 5, DLF 1 / 1 ; communes sans nuance 31 246 / 6 258 / 20,0 % ; comptés à part : 48 conseillers régionaux non retrouvés (9 parrains).
- Limites : RNE du 20/11/2026 (élus partis entre 2022 et 2026 absents) ; élus remplacés depuis 2017-2020 non suivis ; 9 communes sans élu au dernier tour publié non comptées ; cumuls non détectés pour les maires des communes < 1 000 hab. (sans nom).
