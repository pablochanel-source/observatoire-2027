// Alliances et ralliements de la présidentielle 2022 (AllianceEvent, AllianceActor), saisis à la main depuis des sources
// de presse ou officielles citées (cahier des charges §2 et §4, modèle validé par Pablo le 10/12/2026).
// - Aucune donnée sans source : chaque événement a son lien et la date de publication de la source.
// - Une ligne par statut sourcé : une confirmation ou un démenti ultérieur s'ajoute comme nouvel événement relié par
//   previousEventId, jamais en modifiant le statut d'une ligne existante.
// - Identifiants fixes : relançable, chaque passage réécrit les événements de cette liste (et leurs acteurs) sans
//   toucher aux autres événements de la base.
// Usage : npx tsx scripts/import-alliances-2022.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { AllianceRole, AllianceStatus, AllianceType, PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const ELECTION_SLUG = "presidentielle-2022";

type Actor = { role: AllianceRole } & ({ candidateSlug: string } | { partyName: string });

type EventInput = {
  /** Identifiant fixe, préfixé par l'élection */
  id: string;
  type: AllianceType;
  status: AllianceStatus;
  /** AAAA-MM-JJ */
  eventDate: string;
  summary: string;
  previousEventId: string | null;
  sourceUrl: string;
  /** Horodatage ISO de publication de la source */
  publishedAt: string;
  actors: Actor[];
};

// Public Sénat (avec AFP), « Second tour de la présidentielle : qui appelle à voter pour qui ? », publié le 10/04/2022
// à 22 h 33 UTC (11/04/2022, 0 h 33, heure de Paris), lu le 11/12/2026. Déclarations du soir du 1er tour (10/04/2022).
// Non saisis (aucun des cinq types ne convient, ou pas de consigne) : Jean-Luc Mélenchon (« pas une seule voix à Madame
// Le Pen », sans appel à voter Emmanuel Macron), Philippe Poutou (« pas une voix ne doit aller à l'extrême droite »),
// Jean Lassalle (vote gardé secret), Nathalie Arthaud (aucune consigne), motion du bureau politique des Républicains
// (« aucune voix ne peut se porter sur Marine Le Pen »).
const SECOND_ROUND_2022 = {
  sourceUrl:
    "https://www.publicsenat.fr/actualites/politique/second-tour-de-la-presidentielle-qui-appelle-a-voter-pour-qui-201854",
  publishedAt: "2022-04-10T22:33:00Z",
  eventDate: "2022-04-10",
};

function secondRoundSupport(id: string, from: string, to: string, summary: string): EventInput {
  return {
    id: `presidentielle-2022-${id}`,
    type: AllianceType.SOUTIEN,
    // Déclaration publique de l'émetteur lui-même : CONFIRME (décision n° 3 de la PR du module, à valider par Pablo).
    status: AllianceStatus.CONFIRME,
    eventDate: SECOND_ROUND_2022.eventDate,
    summary,
    previousEventId: null,
    sourceUrl: SECOND_ROUND_2022.sourceUrl,
    publishedAt: SECOND_ROUND_2022.publishedAt,
    actors: [
      { role: AllianceRole.EMETTEUR, candidateSlug: from },
      { role: AllianceRole.BENEFICIAIRE, candidateSlug: to },
    ],
  };
}

// Ordre : un événement suivant (previousEventId) vient après celui qu'il complète.
const EVENTS: EventInput[] = [
  secondRoundSupport(
    "hidalgo-macron-t2",
    "anne-hidalgo",
    "emmanuel-macron",
    "Appelle à voter contre l'extrême droite de Marine Le Pen avec le bulletin Emmanuel Macron au second tour.",
  ),
  secondRoundSupport(
    "pecresse-macron-t2",
    "valerie-pecresse",
    "emmanuel-macron",
    "Annonce qu'elle votera « en conscience » Emmanuel Macron au second tour (vote personnel).",
  ),
  secondRoundSupport(
    "jadot-macron-t2",
    "yannick-jadot",
    "emmanuel-macron",
    "Appelle les électeurs écologistes à faire barrage à l'extrême droite avec un bulletin Emmanuel Macron au second tour.",
  ),
  secondRoundSupport(
    "roussel-macron-t2",
    "fabien-roussel",
    "emmanuel-macron",
    "Appelle à battre Marine Le Pen au second tour avec le seul bulletin disponible, celui d'Emmanuel Macron.",
  ),
  secondRoundSupport(
    "zemmour-le-pen-t2",
    "eric-zemmour",
    "marine-le-pen",
    "Appelle à voter pour Marine Le Pen au second tour, malgré leurs désaccords.",
  ),
  secondRoundSupport(
    "dupont-aignan-le-pen-t2",
    "nicolas-dupont-aignan",
    "marine-le-pen",
    "Appelle à faire barrage à Emmanuel Macron et annonce qu'il votera pour Marine Le Pen au second tour.",
  ),
];

/** Contrôles avant écriture : rien n'est écrit si une ligne est incomplète. */
function check(events: EventInput[], candidateIds: Map<string, string>): void {
  const seen = new Set<string>();
  for (const event of events) {
    if (seen.has(event.id)) throw new Error(`${event.id} : identifiant en double.`);
    if (event.previousEventId !== null && !seen.has(event.previousEventId)) {
      throw new Error(
        `${event.id} : l'événement précédent ${event.previousEventId} doit figurer plus haut dans la liste.`,
      );
    }
    seen.add(event.id);
    if (!/^https:\/\//.test(event.sourceUrl)) throw new Error(`${event.id} : source absente ou non https.`);
    if (Number.isNaN(Date.parse(event.publishedAt))) throw new Error(`${event.id} : date de publication invalide.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event.eventDate)) throw new Error(`${event.id} : date de l'événement invalide.`);
    if (!event.actors.some((actor) => actor.role === AllianceRole.EMETTEUR)) {
      throw new Error(`${event.id} : aucun acteur émetteur.`);
    }
    for (const actor of event.actors) {
      if ("candidateSlug" in actor && !candidateIds.has(actor.candidateSlug)) {
        throw new Error(`${event.id} : candidat inconnu dans ${ELECTION_SLUG} : ${actor.candidateSlug}.`);
      }
      if ("partyName" in actor && actor.partyName.trim() === "") throw new Error(`${event.id} : parti vide.`);
    }
  }
}

async function main() {
  const election = await prisma.election.findUniqueOrThrow({ where: { slug: ELECTION_SLUG } });
  const candidates = await prisma.candidate.findMany({
    where: { electionId: election.id },
    select: { id: true, slug: true },
  });
  const candidateIds = new Map(candidates.map((c) => [c.slug, c.id]));
  check(EVENTS, candidateIds);

  await prisma.$transaction(async (tx) => {
    for (const event of EVENTS) {
      const data = {
        electionId: election.id,
        type: event.type,
        status: event.status,
        eventDate: new Date(`${event.eventDate}T00:00:00Z`),
        summary: event.summary,
        previousEventId: event.previousEventId,
        sourceUrl: event.sourceUrl,
        publishedAt: new Date(event.publishedAt),
      };
      await tx.allianceEvent.upsert({ where: { id: event.id }, update: data, create: { id: event.id, ...data } });
      await tx.allianceActor.deleteMany({ where: { eventId: event.id } });
      await tx.allianceActor.createMany({
        data: event.actors.map((actor) => ({
          eventId: event.id,
          role: actor.role,
          candidateId: "candidateSlug" in actor ? candidateIds.get(actor.candidateSlug) : null,
          partyName: "partyName" in actor ? actor.partyName.trim() : null,
        })),
      });
    }
  });
  console.log(`Alliances ${ELECTION_SLUG} : ${EVENTS.length} événements écrits.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
