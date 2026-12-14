// Import des alliances et ralliements (AllianceEvent, AllianceActor) depuis scripts/data/alliances.ts, où chaque entrée
// est un événement sourcé (cahier des charges §2 et §4 ; décisions de Pablo du 10/12/2026 et du 14/12/2026).
// - Contrôles avant écriture : rien n'est écrit si une entrée est incomplète (source, dates, acteurs, chaîne).
// - Identifiants fixes : relançable, chaque passage réécrit les entrées du fichier (et leurs acteurs) sans toucher aux
//   autres événements de la base.
// Usage : npx tsx scripts/import-alliances.ts
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { AllianceRole, PrismaClient } from "../src/generated/prisma/client";
import { ALLIANCES, type AllianceActorEntry, type AllianceEntry } from "./data/alliances";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente de l'environnement.");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

/** Contrôles avant écriture ; `candidateIds` : élection → (slug → id). */
function check(entries: AllianceEntry[], candidateIds: Map<string, Map<string, string>>): void {
  const seen = new Map<string, AllianceEntry>();
  for (const entry of entries) {
    const fail = (message: string) => {
      throw new Error(`${entry.id} : ${message}`);
    };
    if (seen.has(entry.id)) fail("identifiant en double.");
    if (!entry.id.startsWith(`${entry.election}-`)) fail(`l'identifiant doit commencer par « ${entry.election}- ».`);
    const candidates = candidateIds.get(entry.election);
    if (!candidates) fail(`élection inconnue : ${entry.election}.`);
    if (entry.previousId !== null) {
      const previous = seen.get(entry.previousId);
      if (!previous) fail(`l'entrée précédente ${entry.previousId} doit figurer plus haut dans la liste.`);
      if (previous?.election !== entry.election) fail("l'entrée précédente est d'une autre élection.");
    }
    if (!/^https:\/\//.test(entry.sourceUrl)) fail("source absente ou non https.");
    if (!/(Z|[+-]\d{2}:\d{2})$/.test(entry.publishedAt) || Number.isNaN(Date.parse(entry.publishedAt))) {
      fail("date de publication invalide ou sans fuseau.");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.eventDate)) fail("date de l'événement invalide.");
    if (entry.quote !== null && entry.quote.trim() === "")
      fail("citation vide (mettre null si la source n'en donne pas).");
    if (!entry.actors.some((actor) => actor.role === AllianceRole.EMETTEUR)) fail("aucun acteur émetteur.");
    for (const actor of entry.actors) {
      if ("candidate" in actor && !candidates?.has(actor.candidate)) fail(`candidat inconnu : ${actor.candidate}.`);
      if ("party" in actor && actor.party.trim() === "") fail("parti vide.");
      if ("person" in actor && actor.person.trim() === "") fail("personnalité vide.");
    }
    seen.set(entry.id, entry);
  }
}

function candidateIdOf(candidates: Map<string, string>, slug: string): string {
  const id = candidates.get(slug);
  if (!id) throw new Error(`Candidat inconnu : ${slug}.`);
  return id;
}

function actorData(actor: AllianceActorEntry, candidates: Map<string, string>) {
  return {
    role: actor.role,
    candidateId: "candidate" in actor ? candidateIdOf(candidates, actor.candidate) : null,
    partyName: "party" in actor ? actor.party.trim() : null,
    personName: "person" in actor ? actor.person.trim() : null,
    politicalFamily: "candidate" in actor ? null : actor.family,
  };
}

async function main() {
  const slugs = [...new Set(ALLIANCES.map((entry) => entry.election))];
  const elections = await prisma.election.findMany({
    where: { slug: { in: slugs } },
    select: { id: true, slug: true, candidates: { select: { id: true, slug: true } } },
  });
  const electionIds = new Map(elections.map((e) => [e.slug, e.id]));
  const candidateIds = new Map(elections.map((e) => [e.slug, new Map(e.candidates.map((c) => [c.slug, c.id]))]));
  check(ALLIANCES, candidateIds);

  await prisma.$transaction(async (tx) => {
    for (const entry of ALLIANCES) {
      // Présence vérifiée par check() ; relue ici pour le typage.
      const electionId = electionIds.get(entry.election);
      const candidates = candidateIds.get(entry.election);
      if (!electionId || !candidates) throw new Error(`${entry.id} : élection inconnue.`);
      const data = {
        electionId,
        type: entry.type,
        status: entry.status,
        eventDate: new Date(`${entry.eventDate}T00:00:00Z`),
        quote: entry.quote,
        previousEventId: entry.previousId,
        sourceUrl: entry.sourceUrl,
        publishedAt: new Date(entry.publishedAt),
      };
      await tx.allianceEvent.upsert({ where: { id: entry.id }, update: data, create: { id: entry.id, ...data } });
      await tx.allianceActor.deleteMany({ where: { eventId: entry.id } });
      await tx.allianceActor.createMany({
        data: entry.actors.map((actor) => ({
          eventId: entry.id,
          ...actorData(actor, candidates),
        })),
      });
    }
  });
  for (const slug of slugs) {
    console.log(`Alliances ${slug} : ${ALLIANCES.filter((e) => e.election === slug).length} événements écrits.`);
  }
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
