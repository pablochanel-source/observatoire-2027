import prisma from "@/lib/db";
import {
  AllianceRole,
  AllianceStatus,
  AllianceType,
  type PoliticalFamily,
  type Prisma,
} from "@/generated/prisma/client";

/** Libellés des types d'événement (cahier des charges §2). */
export const ALLIANCE_TYPE_LABELS: Readonly<Record<AllianceType, string>> = {
  [AllianceType.SOUTIEN]: "Soutien",
  [AllianceType.FUSION]: "Fusion",
  [AllianceType.ACCORD]: "Accord",
  [AllianceType.RETRAIT]: "Retrait de candidature",
  [AllianceType.DESISTEMENT]: "Désistement",
};

/** Valeur d'adresse de chaque type (?type=soutien), dans l'ordre des boutons du filtre. */
export const ALLIANCE_TYPE_SLUGS: Readonly<Record<AllianceType, string>> = {
  [AllianceType.SOUTIEN]: "soutien",
  [AllianceType.FUSION]: "fusion",
  [AllianceType.ACCORD]: "accord",
  [AllianceType.RETRAIT]: "retrait",
  [AllianceType.DESISTEMENT]: "desistement",
};

const ALLIANCE_TYPES = Object.keys(ALLIANCE_TYPE_SLUGS) as AllianceType[];

/** Verbe porté par la flèche, selon le type ; `alone` : sans bénéficiaire (retrait sans consigne, par exemple). */
const ALLIANCE_VERBS: Readonly<Record<AllianceType, { withTarget: string; alone: string }>> = {
  [AllianceType.SOUTIEN]: { withTarget: "soutient", alone: "apporte son soutien" },
  [AllianceType.FUSION]: { withTarget: "fusionne avec", alone: "fusionne" },
  [AllianceType.ACCORD]: { withTarget: "conclut un accord avec", alone: "conclut un accord" },
  [AllianceType.RETRAIT]: { withTarget: "se retire en faveur de", alone: "se retire" },
  [AllianceType.DESISTEMENT]: { withTarget: "se désiste en faveur de", alone: "se désiste" },
};

/**
 * Pastille « i » de la page Alliances (décision de Pablo du 14/12/2026, n° 12). Méthode de l'Observatoire, sans texte
 * officiel : le lien pointe vers la page « Sources et crédits » de l'élection (adresse construite par la page).
 */
export const ALLIANCE_METHOD_RULE = {
  label: "alliances affichées",
  sentence:
    "Seules les alliances actées et sourcées sont affichées : une annonce attend un acte concret (meeting commun, accord signé…), sauf une consigne de vote pour le second tour, comptée dès sa déclaration publique. Les couleurs sont un classement indicatif de l'Observatoire.",
  sourceLabel: "Sources et crédits",
} as const;

export type AllianceActorView = {
  role: AllianceRole;
  /** Nom du candidat, du parti ou de la personnalité (texte alternatif de la photo, phrase des lecteurs d'écran) */
  name: string;
  /** Texte sous la photo : parti du candidat, ou nom du parti ou de la personnalité (décision de Pablo du 14/12/2026) */
  caption: string;
  politicalFamily: PoliticalFamily | null;
  /** Candidat de l'élection : slug (lien vers sa fiche) et photo ; null pour un parti ou une personnalité */
  candidate: { slug: string; photoUrl: string | null } | null;
};

export type AllianceEventView = {
  id: string;
  type: AllianceType;
  eventDate: Date;
  quote: string | null;
  sourceUrl: string;
  publishedAt: Date;
  emitters: AllianceActorView[];
  beneficiaries: AllianceActorView[];
};

/**
 * Événements affichés (décisions de Pablo du 14/12/2026, n° 2 et 8) : dernière ligne de chaque chaîne (aucun événement
 * ne la suit) et seulement si elle est CONFIRME ; annonces et démentis restent en base sans être affichés.
 */
function shownWhere(electionId: string): Prisma.AllianceEventWhereInput {
  return { electionId, status: AllianceStatus.CONFIRME, nextEvents: { none: {} } };
}

export type AllianceFilter = { candidateSlug: string | null; type: AllianceType | null };

/** Alliances affichées, de la plus ancienne à la plus récente (décision n° 7), filtrées par candidat et par type. */
export async function getAllianceEvents(
  electionId: string,
  filter: AllianceFilter = { candidateSlug: null, type: null },
): Promise<AllianceEventView[]> {
  const rows = await prisma.allianceEvent.findMany({
    where: {
      ...shownWhere(electionId),
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.candidateSlug ? { actors: { some: { candidate: { slug: filter.candidateSlug } } } } : {}),
    },
    orderBy: [{ eventDate: "asc" }, { publishedAt: "asc" }, { id: "asc" }],
    include: {
      actors: {
        orderBy: { id: "asc" },
        include: {
          candidate: { select: { slug: true, fullName: true, party: true, politicalFamily: true, photoUrl: true } },
        },
      },
    },
  });

  return rows.map((row) => {
    const actors: AllianceActorView[] = row.actors.map((actor) => {
      const c = actor.candidate;
      if (c) {
        return {
          role: actor.role,
          name: c.fullName,
          caption: c.party ?? "Parti non communiqué",
          politicalFamily: c.politicalFamily,
          candidate: { slug: c.slug, photoUrl: c.photoUrl },
        };
      }
      // La contrainte CHECK de la migration garantit qu'un seul de candidateId, partyName, personName est rempli.
      const name = actor.partyName ?? actor.personName ?? "";
      return { role: actor.role, name, caption: name, politicalFamily: actor.politicalFamily, candidate: null };
    });
    return {
      id: row.id,
      type: row.type,
      eventDate: row.eventDate,
      quote: row.quote,
      sourceUrl: row.sourceUrl,
      publishedAt: row.publishedAt,
      emitters: actors.filter((a) => a.role === AllianceRole.EMETTEUR),
      beneficiaries: actors.filter((a) => a.role === AllianceRole.BENEFICIAIRE),
    };
  });
}

/** Choix des filtres : candidats acteurs et types présents parmi les alliances affichées. */
export async function getAllianceFilterChoices(
  electionId: string,
): Promise<{ candidates: { slug: string; fullName: string }[]; types: AllianceType[] }> {
  const [candidates, types] = await Promise.all([
    prisma.candidate.findMany({
      where: { electionId, allianceActors: { some: { event: shownWhere(electionId) } } },
      select: { slug: true, fullName: true },
      orderBy: { fullName: "asc" },
    }),
    prisma.allianceEvent.findMany({ where: shownWhere(electionId), select: { type: true }, distinct: ["type"] }),
  ]);
  const present = new Set(types.map((t) => t.type));
  return { candidates, types: ALLIANCE_TYPES.filter((type) => present.has(type)) };
}

/** Lit ?type= : un seul type connu, sinon aucun filtre. */
export function parseAllianceType(value: string | string[] | undefined): AllianceType | null {
  if (typeof value !== "string") return null;
  return ALLIANCE_TYPES.find((type) => ALLIANCE_TYPE_SLUGS[type] === value) ?? null;
}

/** Verbe porté par la flèche. */
export function allianceVerb(event: Pick<AllianceEventView, "type" | "beneficiaries">): string {
  const verbs = ALLIANCE_VERBS[event.type];
  return event.beneficiaries.length > 0 ? verbs.withTarget : verbs.alone;
}

/** Paramètres d'adresse des filtres de la frise. */
export const ALLIANCE_CANDIDATE_PARAM = "candidat";
export const ALLIANCE_TYPE_PARAM = "type";
