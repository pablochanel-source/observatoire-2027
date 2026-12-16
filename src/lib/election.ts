import { cache } from "react";
import prisma from "@/lib/db";
import {
  DatePrecision,
  ElectionStatus,
  ElectionType,
  type Election,
} from "@/generated/prisma/client";

/** Fuseau de référence pour le décompte des jours (élections françaises). */
const ELECTION_TIME_ZONE = "Europe/Paris";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const ELECTION_TYPE_LABELS: Record<ElectionType, string> = {
  [ElectionType.PRESIDENTIELLE]: "Présidentielle",
  [ElectionType.LEGISLATIVES]: "Législatives",
  [ElectionType.EUROPEENNES]: "Européennes",
  [ElectionType.MUNICIPALES]: "Municipales",
  [ElectionType.DEPARTEMENTALES]: "Départementales",
  [ElectionType.REGIONALES]: "Régionales",
};

/**
 * Élection affichée par défaut : celle EN_COURS, sinon la prochaine A_VENIR
 * (round1Date la plus proche), sinon la dernière TERMINEE.
 */
export async function getCurrentElection(): Promise<Election | null> {
  const enCours = await prisma.election.findFirst({
    where: { status: ElectionStatus.EN_COURS },
    orderBy: { round1Date: "asc" },
  });
  if (enCours) return enCours;

  const aVenir = await prisma.election.findFirst({
    where: { status: ElectionStatus.A_VENIR },
    orderBy: { round1Date: "asc" },
  });
  if (aVenir) return aVenir;

  return prisma.election.findFirst({
    where: { status: ElectionStatus.TERMINEE },
    orderBy: { round1Date: "desc" },
  });
}

/** Toutes les élections, la plus récente d'abord (choix de l'élection dans l'en-tête). */
export async function listElections(): Promise<Election[]> {
  return prisma.election.findMany({ orderBy: { round1Date: "desc" } });
}

/** Élection par slug, mémorisée pour la requête (layout et page partagent le résultat). */
export const getElectionBySlug = cache(
  async (slug: string): Promise<Election | null> =>
    prisma.election.findUnique({ where: { slug } }),
);

export function electionName(election: Pick<Election, "type" | "year">): string {
  return `${ELECTION_TYPE_LABELS[election.type]} ${election.year}`;
}

/** Date du jour (calendrier de Paris) à minuit UTC, comparable aux colonnes @db.Date. */
function todayAsUtcDate(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ELECTION_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return new Date(`${parts}T00:00:00Z`);
}

/** Nombre de jours entre aujourd'hui (Paris) et une date @db.Date ; négatif si passée. */
export function daysUntil(date: Date, now: Date = new Date()): number {
  return Math.round((date.getTime() - todayAsUtcDate(now).getTime()) / MS_PER_DAY);
}

/** Formate en français ; le premier jour du mois s'écrit « 1er ». */
function formatFr(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("fr-FR", options)
    .formatToParts(date)
    .map((part) => (part.type === "day" && part.value === "1" ? "1er" : part.value))
    .join("");
}

/** Formate une date @db.Date selon sa précision : jour complet, ou mois et année seulement. */
export function formatElectionDate(date: Date, precision: DatePrecision): string {
  const options: Intl.DateTimeFormatOptions =
    precision === DatePrecision.MOIS
      ? { timeZone: "UTC", month: "long", year: "numeric" }
      : { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" };
  return formatFr(date, options);
}

/** Formate un horodatage de publication (jour, calendrier de Paris). */
export function formatPublishedAt(date: Date): string {
  return formatFr(date, {
    timeZone: ELECTION_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
