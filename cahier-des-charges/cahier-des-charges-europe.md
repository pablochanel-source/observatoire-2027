# Cahier des charges additionnel — Extension européenne

> Version 1 du 14/12/2026. Complète `cahier-des-charges-v2.md` §9. Aucun code.
> Objectif de Pablo : devenir la référence en Europe pour suivre les élections de chaque pays, des municipales à la présidentielle.
> Règle appliquée : chaque fait vient d'une source consultée le 14/12/2026 (liste au §8). Ce qui n'a pas pu être vérifié est marqué **à vérifier**. Les décisions de Pablo sont au §7 : rien n'est acquis tant qu'elles ne sont pas tranchées et inscrites dans `SUIVI.md`.

## 1. Périmètre

« Pays d'Europe » n'a pas de définition unique. Trois cercles possibles (décision D3, §7) :

- **UE à 27** : calendrier officiel du Comité européen des régions [S1], découpage territorial commun d'Eurostat (LAU / NUTS) [S20].
- **UE + AELE** (Suisse, Norvège, Islande, Liechtenstein) : la Suisse est francophone en partie et publie d'excellentes données ouvertes [S13] ; Eurostat couvre aussi l'AELE dans ses tables LAU [S20].
- **UE + AELE + Royaume-Uni + pays candidats** : couverture maximale, sources hétérogènes, non étudiées ici.

Types d'élections visés partout : chef de l'État (s'il est élu au suffrage direct), parlement national, régions / États fédérés, municipales, européennes.

## 2. Calendrier des prochaines grandes élections (décembre 2026 → fin 2028)

Sources : calendrier du Comité européen des régions, date de référence 1/09/2026, mise à jour du 7/10/2026 [S1] ; page Wikipédia « 2027 elections in the European Union » [S2] ; sources nationales citées. « Prévue » = date légale ou attendue, non encore convoquée.

| Date | Pays | Élection | Statut |
|---|---|---|---|
| 30/01/2027 | Allemagne | Président fédéral (Assemblée fédérale, vote indirect) | Confirmée [S1] [S3] |
| 7/03/2027 | Estonie | Parlement (Riigikogu) | Confirmée [S1] |
| 17/03/2027 | Pays-Bas | États provinciaux (12 provinces) | Confirmée [S1] |
| 18/04/2027 | France | Présidentielle (2nd tour 2/05) | Confirmée [S1] |
| 18/04/2027 | Finlande | Parlement | Prévue [S1] |
| 18/04/2027 | Allemagne | Landtag Sarre et Schleswig-Holstein | Confirmée [S1] |
| 25/04/2027 | Allemagne | Landtag Rhénanie-du-Nord-Westphalie | Confirmée [S1] |
| printemps 2027 (15/04-15/06) | Italie | Municipales : Rome, Milan, Naples, Turin, Bologne, Trieste… (≈ 5,5 M d'électeurs) | Date non fixée [S4] [S5] |
| 23/05/2027 | Espagne | Municipales (8 132 communes) et 12 parlements régionaux | Prévue (4e dimanche de mai) [S1] [S6] |
| 24/05/2027 | Pays-Bas | Sénat (vote indirect) | Confirmée [S1] |
| 30/05/2027 | Allemagne | Bürgerschaft de Brême | Confirmée [S1] |
| 26/09/2027 | Allemagne | Landtag Basse-Saxe | Confirmée [S1] |
| automne 2027 | Pologne | Diète et Sénat | Prévue, au plus tard le 11/11/2027 [S1] [S2] |
| 2027 (avril ou automne) | Italie | Parlement (Chambre et Sénat), nouvelle loi « Stabilicum » | Date non fixée, au plus tard le 22/12/2027 selon [S2] ; options débattues [S4] [S5] |
| 2027 | Grèce | Parlement | Au plus tard le 25/07/2027 [S2] |
| 2027 | Slovaquie | Conseil national | Au plus tard le 28/09/2027 [S2] |
| octobre 2027 | Slovénie | Présidentielle | Prévue [S1] |
| 17/10/2027 | Finlande (Åland) | Parlement et communes d'Åland | Confirmée [S1] |
| 24/10/2027 | Suisse | Conseil national et Conseil des États | Confirmée [S7] |
| 2027 | Lituanie | Municipales | 7/03/2027 selon [S2], « date à confirmer » selon [S1] : **à vérifier** |
| 2027 | Autriche, Bulgarie, Lettonie | Régionales (Tyrol, Haute-Autriche), municipales (Bulgarie), président (Lettonie, vote du Parlement) | Dates à confirmer [S1] |
| mars 2028 | France | Départementales et régionales | Prévue [S1] |
| 2028 | Autriche, Chypre, Tchéquie | Présidentielles | Dates à confirmer [S1] |
| 2028 | Croatie, Luxembourg, Roumanie, Lituanie (oct.) | Parlement | Dates à confirmer [S1] |
| 8/10/2028 | Grèce | Municipales et régionales | Date légale [S1] |
| automne 2028 | Allemagne | Landtag Bavière et Hesse | Prévue [S1] |

Déjà passée, à noter : **Espagne, législatives anticipées du 29/11/2026** (convoquées le 5/10/2026 [S8] ; aucune majorité absolue, Cortes réunies le 23/12/2026 ; nouvelle élection si aucune investiture dans les deux mois [S9]). Une élection répétée en 2027 est donc possible.

Aucune élection nationale prévue avant 2029 en Belgique [S10] (fédérales, régionales, européennes tous les 5 ans ; communales et provinciales tous les 6 ans).

## 3. Découpage par vagues

Critères : (1) une grande élection dans les 12 mois, (2) l'audience (taille du pays, proximité avec le public francophone), (3) l'ouverture des données officielles.

| Vague | Pays | Pourquoi |
|---|---|---|
| **1** (proposée) | **Italie, Espagne, Suisse** | Italie : législatives 2027 (nouvelle loi électorale) + municipales des grandes villes. Espagne : municipales et régionales du 23/05/2027, données de résultats en CC BY 4.0. Suisse : fédérales du 24/10/2027, données ouvertes en temps réel, public francophone. |
| 2 | Allemagne, Pologne, Pays-Bas, Belgique, Luxembourg | Allemagne : 5 Landtage en 2027. Pologne : législatives automne 2027. Pays-Bas : provinciales 17/03/2027. Belgique et Luxembourg : francophones, élections 2028-2029. |
| 3 | Grèce, Slovaquie, Finlande, Estonie, Slovénie, Portugal, Autriche, Tchéquie, Roumanie | Élections nationales 2027-2028, audience plus faible. |
| 4 | Tous les autres pays du périmètre retenu (D3) | Complétude. |

Le choix de la vague 1 est la décision D1 (§7).

## 4. Vague 1 en détail

### 4.1 Italie

**Élections et modes de scrutin**

- **Parlement (Chambre des députés et Sénat).** Nouvelle loi « Stabilicum », adoptée définitivement par la Chambre le 8/10/2026 (227 voix contre 164), en attente de promulgation et de publication au Journal officiel (Gazzetta Ufficiale) [S11] : **à vérifier** au moment du code. Contenu [S11] :
  - proportionnelle avec prime de majorité : la liste ou coalition qui obtient au moins 42 % reçoit 70 sièges de plus à la Chambre et 35 au Sénat (plafond hors prime : 220 députés, 113 sénateurs) ; sous 42 %, répartition proportionnelle pure ; pas de second tour ;
  - seuil national de 3 % par liste ; exception : dans une coalition à 10 % ou plus, la première liste sous 3 % obtient des sièges ;
  - listes de 7 candidats par circonscription, alternance femmes-hommes, jusqu'à 3 voix de préférence, tête de liste bloquée ;
  - chaque liste ou coalition déclare son chef (candidat à la présidence du Conseil), nom absent du bulletin ;
  - Italiens de l'étranger : 8 députés (2 circonscriptions) et 4 sénateurs (1 circonscription).
- **Municipales.** Élection directe du maire. Communes de plus de 15 000 habitants : second tour (« ballottaggio ») deux semaines plus tard si aucun candidat n'a 50 % + 1 voix (40 % en Sicile) ; moins de 15 000 habitants : un seul tour [S12]. Scrutin entre le 15 avril et le 15 juin [S4].
- **Régionales.** Lois propres à chaque région : **à étudier** en vague 1 bis (Sicile en 2027 [S1]).
- **Président de la République** : élu par le Parlement, hors périmètre de suivi « campagne ».

**Équivalent des parrainages : signatures des listes** [S11]. 1 500 à 2 000 signatures par circonscription plurinominale (112 500 à 150 000 au total), divisées par deux en cas de dissolution anticipée d'au moins 4 mois. Dispenses pour les partis représentés au Parlement (règles détaillées dans [S11]). Amendement du Sénat : 6 000 à 7 000 signatures par circonscription pour les partis sans aucun élu. Aucune publication officielle nominative des signataires trouvée : **à vérifier**. Le module Parrainages français ne se transpose pas ; il devient un indicateur « liste admise / rejetée ».

**Sondages.** Publication et diffusion interdites pendant les 15 jours précédant le vote (loi n° 28 du 22/02/2000, art. 8, al. 1) ; l'AGCOM étend l'interdiction aux enquêtes d'opinion susceptibles d'influencer [S14]. Notices des sondages : site officiel tenu pour l'AGCOM, **à vérifier**.

**Transparence et financement** [S15]. Dons de plus de 500 € à un parti : liste transmise à la Chambre des députés et publiée sur le site du parti (D.L. 149/2013, art. 5, al. 3) ; statuts et comptes annuels publiés par chaque parti avant le 15 juillet ; plafond de 100 000 € par donateur et par an. **« Elezioni trasparenti »** (loi n° 3/2019, art. 1, al. 14-15) : chaque parti publie le CV et le casier judiciaire de ses candidats 14 jours avant le vote, repris dans une section « Elezioni trasparenti » au plus tard le 7e jour ; documents hébergés sur les sites des partis [S16]. Point sensible RGPD : décision D6.

**Sources officielles**

| Donnée | Source | Format | Licence | Fréquence |
|---|---|---|---|---|
| Résultats, participation, listes et candidats (élus) | Ministère de l'Intérieur, portail Eligendo (elezioni.interno.gov.it), rubrique « Open Data » [S17] | CSV (séparateur `;`) | **Non affichée explicitement** ; licence italienne IODL présumée par des réutilisateurs, non confirmée [S17] : **à vérifier** | Soir du vote, puis définitif |
| Historique des résultats | Ministère de l'Intérieur, « Dato storico delle elezioni » / archivio storico | Consultation, exports | **à vérifier** (site inaccessible aux outils le 14/12/2026) | Archives |
| Députés élus, résultats officiels Chambre | Camera dei deputati, pages « elezioni » avec tableaux CSV / Excel [S18] | CSV, Excel | **à vérifier** | Après chaque élection |
| Convocation, loi électorale | Gazzetta Ufficiale | Texte | Réutilisation libre des actes officiels : **à vérifier** | À la publication |
| Dons > 500 €, comptes des partis | Sites des partis + Chambre des députés [S15] | PDF, pages web | Publication légale, pas de licence ouverte | Mensuelle / annuelle |
| CV et casier des candidats | Sites des partis, section « Elezioni trasparenti » [S16] | PDF | Publication légale (voir D6) | 14 à 7 jours avant le vote |
| Liste des communes | ISTAT (codes communaux) ou Eurostat LAU [S20] | CSV / Excel | **à vérifier** | Annuelle |

Langue : italien (allemand et français dans certaines régions à statut spécial, **à vérifier**).

### 4.2 Espagne

**Élections et modes de scrutin**

- **Cortes Generales.** Dernières le 29/11/2026 [S9]. Congrès : 350 sièges, scrutin de liste bloquée à la proportionnelle par province (méthode D'Hondt, seuil de 3 % par circonscription) ; Sénat : vote limité majoritaire. Base : loi organique 5/1985 (LOREG), art. 163 et 166 : **à vérifier** sur le texte consolidé du BOE (inaccessible aux outils le 14/12/2026).
- **Municipales (23/05/2027).** Listes bloquées, D'Hondt, seuil de 5 % des suffrages valables (blancs compris) ; communes de moins de 250 habitants : listes ouvertes (2 à 4 voix selon la taille) ; maire élu par le conseil à la majorité absolue, sinon tête de la liste arrivée en tête ; 8 132 communes [S6].
- **Régionales (23/05/2027)** dans 12 communautés (Aragon, Asturies, Baléares, Canaries, Cantabrie, Castille-La Manche, Communauté valencienne, Estrémadure, Madrid, Murcie, Navarre, La Rioja) [S1] ; une loi électorale par communauté : **à étudier**.

**Équivalent des parrainages : « avales »** [S19]. Un parti sans élu à la dernière élection générale recueille les signatures de 0,1 % des électeurs de chaque province où il se présente (LOREG art. 169.3) ; groupements d'électeurs : 1 %. Exemples 29/11/2026 : Madrid 5 537, Barcelone 4 399, Soria 78. Pas de publication nominative des signataires connue. Indicateur pour l'app : « candidature proclamée / rejetée ».

**Candidatures officielles.** Publiées au Bulletin officiel de l'État (BOE) pour le Congrès et le Sénat, puis proclamées (29/11/2026 : publication le 28/10, proclamation le 2/11) [S19] [S21]. Municipales : bulletins officiels des provinces (BOP) : **à vérifier**.

**Sondages.** Interdiction de publier un sondage électoral pendant les 5 jours précédant le vote (LOREG art. 69.7, reprise de la loi 14/1980) [S22]. Mentions obligatoires : **à vérifier** sur le texte de l'article 69.

**Financement.** Le Tribunal de Cuentas contrôle les comptes de campagne ; ses rapports sont publiés par le Congrès (PDF) [S23]. Délais et seuils : **à vérifier**.

**Sources officielles**

| Donnée | Source | Format | Licence | Fréquence |
|---|---|---|---|---|
| Résultats depuis 1976 (Congrès, Sénat, municipales, Cabildos, européennes, référendums) | Ministère de l'Intérieur, jeu « Resultados Electorales » sur datos.gob.es ; téléchargement `descargas.interior.gob.es/datasets/resultados_electorales/` [S24] | Excel (XLSX) | **CC BY 4.0** [S24] | Après chaque élection |
| Résultats détaillés (fichiers par élection) | infoelectoral.interior.gob.es [S24] | Fichiers téléchargeables | **à vérifier** (avis légal du ministère) | Après chaque élection |
| Résultats provisoires en direct | Ministère de l'Intérieur, dispositif du soir électoral [S25] | **à vérifier** | **à vérifier** | Soir du vote |
| Candidatures | BOE (Congrès, Sénat) ; BOP (municipales, **à vérifier**) | PDF / HTML | Réutilisation du BOE : **à vérifier** | Une fois par élection |
| Comptes de campagne | Tribunal de Cuentas via Congrès [S23] | PDF | Publication officielle | Après l'élection |
| Communes | INE (codes) ou Eurostat LAU [S20] | **à vérifier** | **à vérifier** | Annuelle |

Langues : espagnol ; catalan, basque, galicien et valencien co-officiels dans leurs communautés (question D2).

### 4.3 Suisse

**Élections et modes de scrutin** [S7] [S26] [S27]

- **Conseil national (24/10/2027).** 200 sièges répartis entre les 26 cantons selon la population (au moins 1 par canton). Cantons à plusieurs sièges : proportionnelle de listes ; les sièges vont d'abord aux listes selon leurs suffrages, puis aux candidats les mieux élus de chaque liste. Six cantons à un siège (UR, GL, OW, NW, AR, AI) : majoritaire. L'électeur peut **panacher** (ajouter à la main des candidats d'autres listes) et **cumuler** (inscrire deux fois un candidat) ; les listes peuvent s'**apparenter** (suffrages additionnés puis répartis). Méthode de répartition exacte : **à vérifier** (rapport de la Chancellerie fédérale sur les méthodes d'attribution).
- **Conseil des États.** 46 sièges, règles cantonales ; majoritaire dans la plupart des cantons, proportionnelle à Neuchâtel et dans le Jura ; second tour en novembre si nécessaire ; Appenzell Rhodes-Intérieures vote à la Landsgemeinde fin avril (25/04/2027).
- **Conseil fédéral** : élu par le Parlement le 15/12/2027 [S7] (pas d'élection populaire du chef de l'exécutif).
- **Cantonales et communales** : 26 systèmes cantonaux, calendriers propres : **à étudier** (vague 1 bis).

**Équivalent des parrainages : signatures des listes** [S28]. 100 signatures (cantons de 2 à 10 sièges), 200 (11 à 20 sièges), 400 (plus de 20 sièges : ZH, BE). Dispense : parti inscrit au registre de la Chancellerie fédérale à la fin de l'année précédente, représenté dans le canton et ayant obtenu au moins 3 % à la dernière élection. Calendrier : inscription au registre des partis jusqu'au 31/12/2026 ; dépôt des listes un lundi d'août 2027 selon le canton [S7].

**Sondages.** Aucune loi ; autorégulation : le Conseil suisse de la presse demande de publier les questions, le nombre de personnes interrogées, la représentativité et la marge d'erreur ; en pratique, pas de publication dans les 10 jours précédant le vote [S29].

**Financement** [S30]. Depuis la loi sur la transparence : partis représentés à l'Assemblée fédérale et campagnes de plus de 50 000 CHF déclarent les dons de plus de 15 000 CHF par donateur ; dons anonymes et de l'étranger interdits ; budget publié environ un mois avant le vote, décompte final environ deux mois et demi après ; registre public du Contrôle fédéral des finances (politikfinanzierung.efk.admin.ch), conservé 5 ans.

**Sources officielles**

| Donnée | Source | Format | Licence | Fréquence |
|---|---|---|---|---|
| Résultats Conseil national (sièges, partis, participation, listes, candidats, par canton et commune), en temps réel le jour du vote | Office fédéral de la statistique (OFS), données ouvertes sur opendata.swiss [S13] [S31] | JSON, CSV | « Utilisation libre. Obligation d'indiquer la source » [S31] | Temps réel puis définitif |
| Candidats et listes | Même jeu OFS (candidats, voix, élus) [S31] ; listes déposées : cantons | JSON | idem | Après dépôt (août) |
| Calendrier et règles | ch.ch/elections2027 (Chancellerie fédérale) [S7] | Pages web | **à vérifier** | Continu |
| Financement | Registre du Contrôle fédéral des finances [S30] | Web | **à vérifier** | Avant et après le vote |
| Communes | OFS (numéros de commune) ou Eurostat LAU (AELE) [S20] | **à vérifier** | **à vérifier** | Annuelle |

Langues : allemand, français, italien (romanche) ; données OFS en allemand, français et italien [S31].

## 5. Impact sur le schéma (constats, sans code)

Le schéma actuel (27 tables) est pensé pour la France. Points à adapter, chacun à trancher avant code :

1. **`Election.slug` unique au monde** → unique par pays (`countryCode` + `slug`), déjà noté au cahier §9.
2. **`ElectionType`** (6 valeurs françaises) ne couvre pas : Conseil national et Conseil des États, Congrès et Sénat espagnols, Landtag, États provinciaux, élections indirectes. Décision D4.
3. **`Municipality`** a pour clé le code INSEE et un `departmentCode` français. Il faut un référentiel territorial par pays (commune, province, canton, région, circonscription). Décision D5.
4. **Listes de candidats.** En Italie, en Espagne et en Suisse on vote surtout pour des **listes** (plusieurs candidats, ordre, coalitions, apparentements), pas pour une personne. Il faut une notion de liste rattachée à une circonscription, avec ses candidats ordonnés et ses sièges obtenus. Nouvelle(s) table(s) = décision de Pablo (CLAUDE.md §3).
5. **Résultats en sièges.** `ElectionResult` et `Turnout` doivent porter des sièges par circonscription, pas seulement des voix.
6. **Parrainages.** `Endorsement` est propre à la France (500 élus, 30 départements). Ailleurs : signatures non nominatives → indicateur « candidature / liste admise ». Le module reste français.
7. **Temps de parole.** `ArcomMetric` est propre à l'Arcom ; l'équivalent italien (AGCOM, « par condicio ») ou suisse (règles SSR) est **à étudier**.
8. **Sondages.** La période d'interdiction varie (France : veille et jour du vote ; Italie : 15 jours ; Espagne : 5 jours ; Suisse : usage de 10 jours, sans loi). `ELECTORAL_RESERVE_MODE` devient une règle par pays, stockée en un seul endroit et sourcée, comme les pastilles « i ».
9. **Monnaie et fuseau.** Financements en CHF pour la Suisse ; fuseau Europe/Paris codé en dur aujourd'hui (tableau de bord) → fuseau par pays.
10. **Alliances et ralliements** : le modèle (événements sourcés, acteurs, statut) convient tel quel aux coalitions italiennes et aux apparentements suisses.

## 6. Impact sur l'app

- **Adresses** : un préfixe pays (`/fr/…`, `/it/…`, `/es/…`, `/ch/…`) devant l'élection, à décider avec D2.
- **Langues** : traduction de l'interface et des textes des règles officielles ; nouvelle librairie probable = accord de Pablo (CLAUDE.md règle 7). Décision D2.
- **Règles officielles expliquées** : une pastille « i » par règle et par pays, texte sourcé dans la langue de l'interface, lien vers le texte officiel du pays.
- **Veille et sources d'actualité** : la liste validée (AFP via Le Monde, Le Figaro…) est française. Chaque pays demande sa propre liste de médias validés par Pablo, comme pour la France (décision du 14/12/2026).
- **Offres et prix** : Pass Campagne 19 € TTC pensé pour la présidentielle française ; TVA et monnaie par pays, offre par pays ou offre Europe : à trancher avec le modèle économique (point ouvert).
- **Page « Sources et crédits »** : déjà par élection, convient.
- **Photos** : même règle (Wikimedia Commons, licence CC citée).

## 7. Décisions à prendre (posées une par une à Pablo)

| N° | Question | Options | Recommandation |
|---|---|---|---|
| D1 | Quels pays en vague 1 ? | A. Italie + Espagne + Suisse. B. Francophones d'abord (Suisse, Belgique, Luxembourg). C. Un seul pays (Italie). | **A** : trois grandes élections en 2027, données ouvertes en Espagne et en Suisse ; la Belgique et le Luxembourg n'ont pas d'élection nationale avant 2028-2029. |
| D2 | Langue de l'interface hors France | A. Français seul au début. B. Langue du pays + français. C. Langue du pays + anglais. | **B** : le public visé lit sa langue ; le français reste pour l'audience actuelle. |
| D3 | Périmètre « Europe » | A. UE 27. B. UE + AELE (dont Suisse). C. UE + AELE + Royaume-Uni + candidats. | **B** : la Suisse est en vague 1 ; Royaume-Uni à ajouter plus tard s'il y a de l'audience. |
| D4 | Type d'élection | A. Agrandir l'énumération actuelle. B. Table des types par pays (nom, niveau, mode de scrutin). | **B** : des dizaines de types d'élections en Europe, une énumération deviendrait ingérable. |
| D5 | Référentiel des communes | A. Codes Eurostat LAU pour tous les pays. B. Code national de chaque pays (INSEE, ISTAT, INE, OFS) + code LAU en plus. | **B** : les sources officielles de résultats utilisent les codes nationaux ; LAU sert à relier les pays. |
| D6 | Casiers judiciaires italiens (« Elezioni trasparenti ») | A. Lien vers la page du parti seulement. B. Résumé dans l'app. C. Ne pas en parler. | **A** : information publique légale, mais donnée personnelle sensible ; un lien évite de la recopier. |

Après D1 : pour chaque pays retenu, vérifier les points marqués **à vérifier**, puis rédiger le plan de construction (comme `etude-parrainages.md`), sans code avant accord.

## 8. Sources (consultées le 14/12/2026)

- [S1] Comité européen des régions, « EU-27 Elections Calendar », référence 1/09/2026, mise à jour 7/10/2026 : https://www.cor.europa.eu/sites/default/files/2026-10/eu27_elections_update_261007_final.pdf
- [S2] Wikipédia (en), « 2027 elections in the European Union » : https://en.wikipedia.org/wiki/2027_elections_in_the_European_Union
- [S3] evangelisch.de, « Steinmeier-Nachfolge wird am 30. Januar 2027 gewählt », 26/02/2026 : https://www.evangelisch.de/inhalte/253164/26-02-2026/steinmeier-nachfolge-wird-am-30-januar-2027-gewaehlt
- [S4] Il Foglio, « So when is the vote? », 8/09/2026 : https://www.ilfoglio.it/en/politics/2026/09/08/news/so-when-is-the-vote--406901
- [S5] Il Post, « Le elezioni che ci aspettano », 9/06/2026 : https://www.ilpost.it/2026/06/09/elezioni-amministrative-2027-voto-anticipato-election-day/
- [S6] Wikipédia (en), « 2027 Spanish local elections » : https://en.wikipedia.org/wiki/2027_Spanish_local_elections
- [S7] ch.ch (Confédération), « Calendrier électoral », élections fédérales 2027 : https://www.ch.ch/fr/elections2027/calendrier-electoral/
- [S8] Maldita.es, 5/10/2026 : https://maldita.es/control-del-poder/20261005/sanchez-elecciones-29-noviembre-legislatura-2027/
- [S9] Política Electoral, « Elecciones generales 29-N 2026 » : https://www.politicaelectoral.com/es/espana/eventos/elecciones-generales-29n-2026
- [S10] Vlaanderen.be, « Les élections en Belgique » : https://www.vlaanderen.be/fr/autorite/les-elections-en-belgique
- [S11] Pagella Politica, « Abbiamo una nuova legge elettorale » : https://pagellapolitica.it/articoli/approvata-legge-elettorale-stabilicum-cosa-prevede
- [S12] Sky TG24, « Elezioni comunali: come funziona il ballottaggio » : https://tg24.sky.it/politica/approfondimenti/elezioni-comunali-ballottaggio-cosa-serve
- [S13] Office fédéral de la statistique, « Federal elections and votations: Open Government Data offering » : https://www.bfs.admin.ch/bfs/en/home/services/ogd/elections.html
- [S14] Fanpage.it, interdiction des sondages (loi 28/2000 art. 8) : https://www.fanpage.it/politica/perche-da-domani-non-possono-piu-essere-diffusi-i-sondaggi-politici-sulle-elezioni/
- [S15] Regione Calabria, « Obblighi di trasparenza e contributi ai partiti » : https://www.regione.calabria.it/website/portalmedia/2021-09/OBBLIGHI-DI-TRASPARENZA-E-CONTRIBUTI-AI-PARTITI.pdf
- [S16] Regione Piemonte, « Elezioni trasparenti 2024 » : https://www.regione.piemonte.it/web/amministrazione/autonomie-locali/elezioni-regionali/elezioni-trasparenti-2024
- [S17] Projet « open-voting » (réutilisation des données Eligendo) : https://falaimo99.github.io/open-voting/index.html
- [S18] Camera dei deputati, résultats en CSV / Excel : https://www.camera.it/deputati/elezioni/risultati-17-relazioni-csv-excel
- [S19] Demócrata, « La carrera por los avales de los partidos extraparlamentarios… 29N » : https://www.democrata.es/elecciones-generales-espana/elecciones-29n-avales-partidos-extraparlamentarios-firmas-plazos/
- [S20] Eurostat, « Local administrative units (LAU) » : https://ec.europa.eu/eurostat/web/nuts/local-administrative-units
- [S21] Demócrata, « The BOE publishes the definitive candidacies… » : https://www.democrata.es/en/politics/the-boe-publishes-the-definitive-candidacies-for-the-congress-and-the-senate-for-the-general-election/
- [S22] Maldita.es, « Sin encuestas los 5 días antes de las elecciones », 24/11/2026 : https://maldita.es/malditateexplica/20261124/sin-encuestas-los-5-dias-antes-de-las-elecciones-desde-hace-40-anos-culpa-de-fraga/
- [S23] Congreso de los Diputados, Tribunal de Cuentas : https://www.congreso.es/en/cem/tribunal-de-cuentas
- [S24] datos.gob.es, « Resultados Electorales » (Ministère de l'Intérieur) : https://datos.gob.es/es/catalogo/e00003801-resultados-electorales
- [S25] Ministère de l'Intérieur (Espagne), dispositif des résultats provisoires du 29/11/2026 : https://www.interior.gob.es/opencms/es/detalle/articulo/Dispositivo-de-recepcion-de-resultados-provisionales-para-las-Elecciones-Generales-del-29-de-noviembre-de-2026/
- [S26] ch.ch, « Élection du Conseil des États » : https://www.ch.ch/de/wahlen2027/organisation-der-wahlen/standeratswahlen/
- [S27] ch.ch, « Vocabulaire électoral » : https://www.ch.ch/fr/elections2027/vocabulaire-electoral/
- [S28] ch.ch, « Candidature au Conseil national » : https://www.ch.ch/fr/elections2027/candidature/candidature-au-conseil-national/
- [S29] ch.ch, « Election campaign rules » : https://www.ch.ch/en/elections2027/election-campaign/election-campaign-rules/
- [S30] ch.ch, « Transparence du financement » : https://www.ch.ch/fr/elections2027/campagnes-electorales/transparence-du-financement/
- [S31] opendata.swiss, jeu « Eidg. Wahlen 2023 » (OFS) : https://opendata.swiss/fr/dataset/eidg-wahlen-2023/resource/1cd03e48-bb87-4d89-825b-84ccd32a0b83
