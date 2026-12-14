import prisma from "@/lib/db";
import { AllianceRole, AllianceStatus, AllianceType, type PoliticalFamily } from "@/generated/prisma/client";

/** Libellés des types d'événement (cahier des charges §2). */
export const ALLIANCE_TYPE_LABELS: Readonly<Record<AllianceType, string>> = {
  [AllianceType.SOUTIEN]: "Soutien",
  [AllianceType.FUSION]: "Fusion",
  [AllianceType.ACCORD]: "Accord",
  [AllianceType.RETRAIT]: "Retrait de candidature",
  [AllianceType.DESISTEMENT]: "Désistement",
};

/** Libellés des statuts : une ligne par statut sourcé (cahier §4). */
export const ALLIANCE_STATUS_LABELS: Readonly<Record<AllianceStatus, string>> = {
  [AllianceStatus.ANNONCE]: "Annoncé",
  [AllianceStatus.CONFIRME]: "Confirmé",
  [AllianceStatus.DEMENTI]: "Démenti",
};

/**
 * Verbe reliant les émetteurs aux bénéficiaires, selon le type ; `alone` : phrase sans bénéficiaire
 * (retrait sans consigne, par exemple).
 */
const ALLIANCE_VERBS: Readonly<Record<AllianceType, { withTarget: string; alone: string }>> = {
  [AllianceType.SOUTIEN]: { withTarget: "soutient", alone: "apporte son soutien" },
  [AllianceType.FUSION]: { withTarget: "fusionne avec", alone: "fusionne" },
  [AllianceType.ACCORD]: { withTarget: "conclut un accord avec", alone: "conclut un accord" },
  [AllianceType.RETRAIT]: { withTarget: "se retire en faveur de", alone: "se retire" },
  [AllianceType.DESISTEMENT]: { withTarget: "se désiste en faveur de", alone: "se désiste" },
};

export type AllianceActorView = {
  role: AllianceRole;
  /** Nom affiché : nom officiel du candidat ou nom du parti saisi */
  name: string;
  /** Candidat de l'élection, avec sa photo (miniature Wikimedia et crédit) ; null pour un parti */
  candidate: {
    slug: string;
    politicalFamily: PoliticalFamily | null;
    photoUrl: string | null;
    photoCredit: string | null;
    photoLicense: string | null;
    photoSourceUrl: string | null;
  } | null;
};

export type AllianceEventView = {
  id: string;
  type: AllianceType;
  status: AllianceStatus;
  eventDate: Date;
  summary: string | null;
  sourceUrl: string;
  publishedAt: Date;
  emitters: AllianceActorView[];
  beneficiaries: AllianceActorView[];
  /** Événement complété par celui-ci (confirmation, démenti) */
  previous: { id: string; status: AllianceStatus; eventDate: Date } | null;
  /** Événements qui complètent celui-ci */
  next: { id: string; status: AllianceStatus; eventDate: Date }[];
};

const historyLink = { select: { id: true, status: true, eventDate: true } } as const;

/**
 * Événements d'une élection, du plus récent au plus ancien (à date égale : publication la plus récente d'abord) ;
 * `candidateSlug` : seulement ceux où ce candidat est acteur.
 */
export async function getAllianceEvents(electionId: string, candidateSlug?: string): Promise<AllianceEventView[]> {
  const rows = await prisma.allianceEvent.findMany({
    where: {
      electionId,
      ...(candidateSlug ? { actors: { some: { candidate: { slug: candidateSlug } } } } : {}),
    },
    orderBy: [{ eventDate: "desc" }, { publishedAt: "desc" }, { id: "asc" }],
    include: {
      actors: {
        orderBy: { id: "asc" },
        include: {
          candidate: {
            select: {
              slug: true,
              fullName: true,
              politicalFamily: true,
              photoUrl: true,
              photoCredit: true,
              photoLicense: true,
              photoSourceUrl: true,
            },
          },
        },
      },
      previousEvent: historyLink,
      nextEvents: { ...historyLink, orderBy: { eventDate: "asc" } },
    },
  });

  return rows.map((row) => {
    const actors: AllianceActorView[] = row.actors.map((actor) => ({
      role: actor.role,
      // La contrainte CHECK de la migration garantit qu'un seul des deux est rempli.
      name: actor.candidate?.fullName ?? actor.partyName ?? "",
      candidate: actor.candidate,
    }));
    return {
      id: row.id,
      type: row.type,
      status: row.status,
      eventDate: row.eventDate,
      summary: row.summary,
      sourceUrl: row.sourceUrl,
      publishedAt: row.publishedAt,
      emitters: actors.filter((a) => a.role === AllianceRole.EMETTEUR),
      beneficiaries: actors.filter((a) => a.role === AllianceRole.BENEFICIAIRE),
      previous: row.previousEvent,
      next: row.nextEvents,
    };
  });
}

/** Candidats de l'élection acteurs d'au moins un événement (filtre de la frise), par nom. */
export async function getAllianceCandidates(electionId: string): Promise<{ slug: string; fullName: string }[]> {
  return prisma.candidate.findMany({
    where: { electionId, allianceActors: { some: {} } },
    select: { slug: true, fullName: true },
    orderBy: { fullName: "asc" },
  });
}

/** Verbe de la phrase « émetteurs + verbe + bénéficiaires ». */
export function allianceVerb(event: Pick<AllianceEventView, "type" | "beneficiaries">): string {
  const verbs = ALLIANCE_VERBS[event.type];
  return event.beneficiaries.length > 0 ? verbs.withTarget : verbs.alone;
}

/** Paramètre d'adresse du filtre par candidat de la frise (?candidat=slug). */
export const ALLIANCE_CANDIDATE_PARAM = "candidat";
