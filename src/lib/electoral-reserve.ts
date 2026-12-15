import { DatePrecision } from "@/generated/prisma/client";

/**
 * Réserve électorale des sondages (loi n° 77-808 du 19 juillet 1977, art. 11 ; décision 7A de Pablo du 14/12/2026) :
 * la veille de chaque tour et le jour du vote, jusqu'à la fermeture du dernier bureau, aucun sondage ne peut être
 * publié, diffusé ni commenté. Plage appliquée : du samedi 0 h au dimanche 20 h, heure de Paris, calculée depuis les
 * dates de l'élection. Pendant la plage, la page Sondages reste visible mais figée : seuls les sondages publiés avant
 * le début de la plage comptent, la moyenne n'est pas mise à jour.
 */

export type ReserveWindow = {
  round: 1 | 2;
  /** Samedi 0 h, heure de Paris */
  start: Date;
  /** Dimanche 20 h, heure de Paris */
  end: Date;
};

const PARIS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** Heure de Paris d'un instant, relue comme si elle était UTC (sert à calculer le décalage horaire). */
function parisWallTime(instant: number): number {
  const part = Object.fromEntries(PARIS.formatToParts(new Date(instant)).map((p) => [p.type, p.value]));
  return Date.UTC(Number(part.year), Number(part.month) - 1, Number(part.day), Number(part.hour), Number(part.minute));
}

/** Instant où il est `hour` h à Paris le jour `day` (date à minuit UTC, colonne @db.Date) décalé de `dayOffset` jours. */
function parisTime(day: Date, dayOffset: number, hour: number): Date {
  const wall = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + dayOffset, hour);
  const offset = parisWallTime(wall) - wall;
  return new Date(wall - offset);
}

/**
 * Plages de réserve de l'élection (une par tour). Aucune plage si la date n'est connue qu'au mois près
 * (`datePrecision` MOIS) : on ne peut pas la calculer.
 */
export function reserveWindows(election: {
  round1Date: Date;
  round2Date: Date | null;
  datePrecision: DatePrecision;
}): ReserveWindow[] {
  if (election.datePrecision !== DatePrecision.JOUR) return [];
  const rounds: [1 | 2, Date | null][] = [
    [1, election.round1Date],
    [2, election.round2Date],
  ];
  return rounds.flatMap(([round, day]) =>
    day === null ? [] : [{ round, start: parisTime(day, -1, 0), end: parisTime(day, 0, 20) }],
  );
}

/** Plage en cours à l'instant `now`, ou null. */
export function activeReserve(
  election: { round1Date: Date; round2Date: Date | null; datePrecision: DatePrecision },
  now: Date,
): ReserveWindow | null {
  const time = now.getTime();
  return reserveWindows(election).find((w) => time >= w.start.getTime() && time < w.end.getTime()) ?? null;
}

/** Le 1er tour est voté (dimanche 20 h, heure de Paris, passé) ; false si la date n'est pas connue au jour près. */
export function firstRoundClosed(
  election: { round1Date: Date; round2Date: Date | null; datePrecision: DatePrecision },
  now: Date,
): boolean {
  const first = reserveWindows(election).find((w) => w.round === 1);
  return first !== undefined && now.getTime() >= first.end.getTime();
}
