import prisma from "@/lib/db";
import { getAllianceEvents, type AllianceEventView } from "@/lib/alliances";

/**
 * Page « Sources et crédits » d'une élection (décision de Pablo du 14/12/2026) : toutes les sources et tous les crédits
 * photos y sont regroupés ; les autres pages n'affichent qu'une icône qui pointe vers la bonne ligne. Exceptions gardées :
 * attribution du fond de carte sur la carte (OpenStreetMap l'exige visible) et lien officiel des pastilles « i ».
 */
export const SOURCE_ANCHORS = {
  election: "election",
  candidates: "candidats",
  publication: "parrainages",
  nuances: "nuances",
  map: "carte",
  polls: "sondages",
  alliance: (eventId: string) => `alliance-${eventId}`,
  photo: (candidateSlug: string) => `photo-${candidateSlug}`,
} as const;

/** Adresse de la page « Sources et crédits », avec l'ancre de la ligne visée. */
export function sourcesHref(electionSlug: string, anchor?: string): string {
  return `/${electionSlug}/sources${anchor ? `#${anchor}` : ""}`;
}

export type SourcesPageData = {
  /** Liste officielle des candidats : une ligne par source distincte */
  candidateLists: { sourceUrl: string; publishedAt: Date }[];
  publications: { sourceUrl: string; publishedAt: Date; totalCount: number }[];
  /** Fichiers officiels des nuances des élus parrainants */
  nuances: { election: string; sourceUrl: string; publishedAt: Date }[];
  alliances: AllianceEventView[];
  photos: {
    slug: string;
    fullName: string;
    photoCredit: string | null;
    photoLicense: string | null;
    photoSourceUrl: string;
  }[];
};

export async function getSourcesPageData(electionId: string): Promise<SourcesPageData> {
  const [candidateLists, publications, nuances, alliances, photos] = await Promise.all([
    prisma.candidate.findMany({
      where: { electionId },
      distinct: ["sourceUrl"],
      select: { sourceUrl: true, publishedAt: true },
      orderBy: { sourceUrl: "asc" },
    }),
    prisma.endorsementPublication.findMany({
      where: { electionId },
      select: { sourceUrl: true, publishedAt: true, totalCount: true },
      orderBy: { publishedAt: "desc" },
    }),
    prisma.endorsement.findMany({
      where: { electionId, nuanceSourceUrl: { not: null } },
      distinct: ["nuanceSourceUrl"],
      select: { nuanceElection: true, nuanceSourceUrl: true, nuancePublishedAt: true },
    }),
    getAllianceEvents(electionId),
    prisma.candidate.findMany({
      where: { electionId, photoUrl: { not: null }, photoSourceUrl: { not: null } },
      select: { slug: true, fullName: true, photoCredit: true, photoLicense: true, photoSourceUrl: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  return {
    candidateLists,
    publications,
    nuances: nuances
      .flatMap((n) =>
        n.nuanceSourceUrl !== null && n.nuanceElection !== null && n.nuancePublishedAt !== null
          ? [{ election: n.nuanceElection, sourceUrl: n.nuanceSourceUrl, publishedAt: n.nuancePublishedAt }]
          : [],
      )
      .sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime() || a.election.localeCompare(b.election, "fr")),
    alliances,
    photos: photos.flatMap((p) => (p.photoSourceUrl !== null ? [{ ...p, photoSourceUrl: p.photoSourceUrl }] : [])),
  };
}
