// Alliances et ralliements : une entrée = un événement sourcé (décision de Pablo du 14/12/2026).
// Ajouter une entrée après confirmation de Pablo (veille d'actualité), puis lancer : npx tsx scripts/import-alliances.ts
// Règles (SUIVI.md §1, décisions du 14/12/2026) :
// - Source obligatoire : lien (sourceUrl) et date de publication (publishedAt, ISO avec fuseau).
// - quote : citation exacte du politique, copiée de la source, jamais un résumé ; null si la source n'en donne pas.
// - status : ANNONCE pour une déclaration de ralliement ; CONFIRME après un acte concret sourcé (meeting commun, accord
//   signé…) ; une consigne de second tour compte comme actée dès sa déclaration publique (CONFIRME). Une confirmation ou
//   un démenti est une nouvelle entrée, plus bas dans la liste, reliée par previousId. Seule la dernière entrée de chaque
//   chaîne s'affiche, et seulement si elle est CONFIRME.
// - Acteurs : candidat de l'élection (slug, officiel ou déclaré), parti ou personnalité (nom, famille facultative qui
//   donne sa couleur, classement indicatif de l'Observatoire).
// - id : fixe et unique, préfixé par l'élection ; ne jamais le changer une fois importé.
import { AllianceRole, AllianceStatus, AllianceType, PoliticalFamily } from "../../src/generated/prisma/enums";

export type AllianceActorEntry = { role: AllianceRole } & (
  | { candidate: string }
  | { party: string; family: PoliticalFamily | null }
  | { person: string; family: PoliticalFamily | null }
);

export type AllianceEntry = {
  id: string;
  /** Slug de l'élection */
  election: string;
  type: AllianceType;
  status: AllianceStatus;
  /** Date de l'événement, AAAA-MM-JJ */
  eventDate: string;
  quote: string | null;
  /** Entrée que celle-ci confirme ou dément */
  previousId: string | null;
  sourceUrl: string;
  /** Date de publication de la source, ISO avec fuseau */
  publishedAt: string;
  actors: AllianceActorEntry[];
};

const { EMETTEUR, BENEFICIAIRE } = AllianceRole;

// Présidentielle 2022, consignes du soir du 1er tour (10/04/2022). Non saisies (décision 4 du 14/12/2026 : consignes
// négatives, ou pas de consigne) : Mélenchon, Poutou, Lassalle, Arthaud, motion des Républicains.
export const ALLIANCES: AllianceEntry[] = [
  {
    id: "presidentielle-2022-hidalgo-macron-t2",
    election: "presidentielle-2022",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.CONFIRME,
    eventDate: "2022-04-10",
    quote:
      "Je vous appelle avec gravité à voter contre l'extrême droite de Marine Le Pen en vous servant du bulletin de vote Emmanuel Macron",
    previousId: null,
    // Public Sénat, « Second tour de la présidentielle : qui appelle à voter pour qui ? »
    sourceUrl:
      "https://www.publicsenat.fr/actualites/politique/second-tour-de-la-presidentielle-qui-appelle-a-voter-pour-qui-201854",
    publishedAt: "2022-04-10T22:33:00Z",
    actors: [
      { role: EMETTEUR, candidate: "anne-hidalgo" },
      { role: BENEFICIAIRE, candidate: "emmanuel-macron" },
    ],
  },
  {
    id: "presidentielle-2022-pecresse-macron-t2",
    election: "presidentielle-2022",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.CONFIRME,
    eventDate: "2022-04-10",
    // Vote personnel annoncé, compté comme soutien (décision 3 du 14/12/2026).
    quote: "je voterai en conscience Emmanuel Macron",
    previousId: null,
    sourceUrl:
      "https://www.publicsenat.fr/actualites/politique/second-tour-de-la-presidentielle-qui-appelle-a-voter-pour-qui-201854",
    publishedAt: "2022-04-10T22:33:00Z",
    actors: [
      { role: EMETTEUR, candidate: "valerie-pecresse" },
      { role: BENEFICIAIRE, candidate: "emmanuel-macron" },
    ],
  },
  {
    id: "presidentielle-2022-jadot-macron-t2",
    election: "presidentielle-2022",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.CONFIRME,
    eventDate: "2022-04-10",
    quote:
      "les électrices et les électeurs écologistes à faire barrage à l'extrême droite en mettant un bulletin Emmanuel Macron le 24 avril prochain",
    previousId: null,
    sourceUrl:
      "https://www.publicsenat.fr/actualites/politique/second-tour-de-la-presidentielle-qui-appelle-a-voter-pour-qui-201854",
    publishedAt: "2022-04-10T22:33:00Z",
    actors: [
      { role: EMETTEUR, candidate: "yannick-jadot" },
      { role: BENEFICIAIRE, candidate: "emmanuel-macron" },
    ],
  },
  {
    id: "presidentielle-2022-roussel-macron-t2",
    election: "presidentielle-2022",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.CONFIRME,
    eventDate: "2022-04-10",
    // La citation ne nomme pas Emmanuel Macron ; l'article range Fabien Roussel « Derrière Macron ».
    quote: "battre l’extrême droite, à la mettre en échec, en se servant du seul bulletin à notre disposition",
    previousId: null,
    // Les Nouvelles Calédoniennes (avec AFP), « Présidentielle : les candidats déçus donnent leur consigne de vote »
    sourceUrl:
      "https://www.lnc.nc/article-direct/politique/france/presidentielle-les-candidats-decus-donnent-leur-consigne-de-vote",
    publishedAt: "2022-04-11T06:05:00+11:00",
    actors: [
      { role: EMETTEUR, candidate: "fabien-roussel" },
      { role: BENEFICIAIRE, candidate: "emmanuel-macron" },
    ],
  },
  {
    id: "presidentielle-2022-zemmour-le-pen-t2",
    election: "presidentielle-2022",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.CONFIRME,
    eventDate: "2022-04-10",
    quote: "J'appelle mes électeurs à voter pour Marine Le Pen",
    previousId: null,
    // Corse Net Infos (la rédaction avec AFP), « Présidentielle : Eric Zemmour : "J'appelle mes électeurs à voter pour Marine Le Pen" »
    sourceUrl:
      "https://www.corsenetinfos.corsica/Presidentielle-Eric-Zemmour-J-appelle-mes-electeurs-a-voter-pour-Marine-Le-Pen_a64015.html",
    publishedAt: "2022-04-10T21:28:00+02:00",
    actors: [
      { role: EMETTEUR, candidate: "eric-zemmour" },
      { role: BENEFICIAIRE, candidate: "marine-le-pen" },
    ],
  },
  {
    id: "presidentielle-2022-dupont-aignan-le-pen-t2",
    election: "presidentielle-2022",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.CONFIRME,
    eventDate: "2022-04-10",
    quote: "C'est pourquoi je voterai Marine Le Pen",
    previousId: null,
    // La Libre Belgique, « Présidentielle française : battus, ces candidats ont déjà dévoilé pour qui ils voteront au deuxième tour »
    sourceUrl:
      "https://www.lalibre.be/international/europe/elections-france/2022/04/10/presidentielle-francaise-battus-ces-candidats-ont-deja-devoile-pour-qui-ils-voteront-au-deuxieme-tour-AAX6JTGV6JHPVM3MXGPQACPIGA/",
    publishedAt: "2022-04-10T18:59:25Z",
    actors: [
      { role: EMETTEUR, candidate: "nicolas-dupont-aignan" },
      { role: BENEFICIAIRE, candidate: "marine-le-pen" },
    ],
  },
  // Présidentielle 2027. Accord de coalition des Écologistes avec La France insoumise : annoncé le 30/11/2026, approuvé
  // par le vote des militants écologistes (10-13/12/2026). Ajout demandé par Pablo le 16/12/2026 (veille non lancée, 6B).
  {
    id: "presidentielle-2027-ecologistes-melenchon-accord",
    election: "presidentielle-2027",
    type: AllianceType.ACCORD,
    status: AllianceStatus.ANNONCE,
    eventDate: "2026-11-30",
    quote: "On va faire campagne de toutes nos forces pour que Jean-Luc Mélenchon soit au deuxième tour et pour qu'il gagne",
    previousId: null,
    // LCP, « Présidentielle 2027 : Marine Tondelier annonce un accord avec LFI pour faire gagner Jean-Luc Mélenchon »
    // (annonce au 20 Heures de France 2 ; accord soumis au vote des militants du 10 au 13 décembre)
    sourceUrl:
      "https://lcp.fr/actualites/presidentielle-2027-marine-tondelier-annonce-un-accord-avec-lfi-pour-faire-gagner-jean",
    publishedAt: "2026-11-30T20:59:00+01:00",
    actors: [
      { role: EMETTEUR, person: "Marine Tondelier", family: PoliticalFamily.ECOLOGISTE },
      { role: EMETTEUR, party: "Les Écologistes", family: PoliticalFamily.ECOLOGISTE },
      { role: BENEFICIAIRE, candidate: "jean-luc-melenchon" },
    ],
  },
  {
    id: "presidentielle-2027-ecologistes-melenchon-accord-vote",
    election: "presidentielle-2027",
    type: AllianceType.ACCORD,
    // Acte concret sourcé : accord approuvé par le vote des militants.
    status: AllianceStatus.CONFIRME,
    eventDate: "2026-12-13",
    quote: "les militant·es des Écologistes ont approuvé à 67% des suffrages exprimés",
    previousId: "presidentielle-2027-ecologistes-melenchon-accord",
    // LCP, « Présidentielle 2027 : les Écologistes approuvent leur accord de coalition avec La France insoumise à 67% »
    // (75 % de participation, résultat annoncé en conférence de presse au siège du parti)
    sourceUrl:
      "https://lcp.fr/actualites/presidentielle-2027-les-ecologistes-approuvent-leur-accord-de-coalition-avec-la-france",
    publishedAt: "2026-12-13T10:09:00+01:00",
    actors: [
      { role: EMETTEUR, party: "Les Écologistes", family: PoliticalFamily.ECOLOGISTE },
      { role: BENEFICIAIRE, candidate: "jean-luc-melenchon" },
    ],
  },
  // Soutiens déclarés repérés par la veille le 17/12/2026, ajoutés à la demande de Pablo (17/12/2026). Déclarations
  // seules : « Annoncé », non affichés tant qu'un acte concret sourcé ne les confirme pas. Non saisi : Bernard Cazeneuve
  // (« tout proche de soutenir » Raphaël Glucksmann, Libération du 16/12/2026) : aucune déclaration à ce jour.
  {
    id: "presidentielle-2027-bouamrane-glucksmann",
    election: "presidentielle-2027",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.ANNONCE,
    eventDate: "2026-12-03",
    // Retrait de sa propre candidature annoncé dans la même déclaration (BFMTV), au profit de Raphaël Glucksmann.
    quote: "Aujourd'hui, force est de constater que le meilleur candidat pour incarner la social-démocratie, c'est [lui]",
    previousId: null,
    // LCP, « Présidentielle 2027 : Karim Bouamrane, le maire PS de Saint-Ouen, retire sa candidature et soutient Raphaël
    // Glucksmann »
    sourceUrl:
      "https://lcp.fr/actualites/presidentielle-2027-karim-bouamrane-le-maire-ps-de-saint-ouen-retire-sa-candidature-et",
    publishedAt: "2026-12-03T09:34:13+01:00",
    actors: [
      { role: EMETTEUR, person: "Karim Bouamrane", family: PoliticalFamily.GAUCHE },
      { role: BENEFICIAIRE, candidate: "raphael-glucksmann" },
    ],
  },
  {
    id: "presidentielle-2027-kasbarian-lisnard",
    election: "presidentielle-2027",
    type: AllianceType.SOUTIEN,
    status: AllianceStatus.ANNONCE,
    // Annonce dans Le Figaro le dimanche 6/12/2026, redite sur TF1 le 7/12 (LCP).
    eventDate: "2026-12-06",
    quote: "David Lisnard est en train de fédérer autour de lui, autour de ses propositions, des personnalités.",
    previousId: null,
    // LCP, « Présidentielle : le député et ancien ministre macroniste Guillaume Kasbarian rejoint les rangs de David
    // Lisnard » (il rejoindra Nouvelle Énergie)
    sourceUrl:
      "https://lcp.fr/actualites/presidentielle-le-depute-et-ancien-ministre-macroniste-guillaume-kasbarian-rejoint-les",
    publishedAt: "2026-12-07T09:16:06+01:00",
    actors: [
      { role: EMETTEUR, person: "Guillaume Kasbarian", family: null },
      { role: BENEFICIAIRE, candidate: "david-lisnard" },
    ],
  },
];
