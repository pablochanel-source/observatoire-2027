// Calcul de la moyenne des sondages (cahier-des-charges/etude-sondages.md §8, décisions de Pablo du 14/12/2026).
// Fonctions pures, sans accès à la base : testables et réutilisables côté serveur.
// - 4A : un sondage = un point par candidat ; s'il teste plusieurs hypothèses, le point est la moyenne de ses scores
//   dans les hypothèses où il figure.
// - 3A : moyenne sur 30 jours, un institut = une voix : pour chaque institut, seul son dernier sondage de la fenêtre
//   (date de fin de terrain) qui teste ce candidat compte.
// - 15/12/2026 (choix de Pablo) : fenêtre au choix, 30 (par défaut), 60, 90 ou 120 jours.

/** Durée par défaut de la fenêtre de la moyenne glissante (cahier des charges §2). */
export const AVERAGE_WINDOW_DAYS = 30;

/** Fenêtres proposées (?moyenne=60), en jours ; la première est celle par défaut. */
export const AVERAGE_WINDOWS = [30, 60, 90, 120] as const;
export type AverageWindow = (typeof AVERAGE_WINDOWS)[number];

/** Fenêtre demandée dans l'adresse (?moyenne=), 30 jours si absente ou inconnue. */
export function averageWindowOf(value: string | string[] | null | undefined): AverageWindow {
  return AVERAGE_WINDOWS.find((w) => String(w) === value) ?? AVERAGE_WINDOW_DAYS;
}

/**
 * Nombre minimal d'instituts différents dans la fenêtre pour afficher une moyenne ; en dessous, points seuls
 * (décision de Pablo du 14/12/2026, option A).
 */
export const AVERAGE_MIN_INSTITUTES = 3;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Une hypothèse d'un sondage, pour un tour donné. */
export type HypothesisInput = {
  pollGroup: string;
  institute: string;
  /** Fin de terrain, minuit UTC (colonne @db.Date) */
  fieldworkEnd: Date;
  /** Clé du sujet → score (%) : candidat (`c:<id>`) ou personnalité (`p:<nom>`) */
  scores: ReadonlyMap<string, number>;
  /** Sujets dont le score est publié « < 1 » (enregistré à 0, décision de Pablo du 16/12/2026) */
  belowOne: ReadonlySet<string>;
};

/** Un sondage réduit à un point par sujet (4A). */
export type PollPoint = {
  pollGroup: string;
  institute: string;
  fieldworkEnd: Date;
  /** Clé du sujet → moyenne de ses scores dans les hypothèses du sondage où il figure */
  values: ReadonlyMap<string, number>;
  /** Sujets publiés « < 1 » dans toutes les hypothèses du sondage où ils figurent : affichés « < 1 % » */
  belowOne: ReadonlySet<string>;
};

export type AveragePoint = {
  /** Jour de la moyenne (minuit UTC) */
  date: Date;
  value: number;
  /** Nombre d'instituts pris en compte */
  institutes: number;
};

/** Regroupe les hypothèses d'un même sondage (même pollGroup) en un point par sujet (décision 4A). */
export function toPollPoints(hypotheses: readonly HypothesisInput[]): PollPoint[] {
  const groups = new Map<
    string,
    { first: HypothesisInput; sums: Map<string, { total: number; count: number; belowOne: number }> }
  >();
  for (const h of hypotheses) {
    let group = groups.get(h.pollGroup);
    if (!group) {
      group = { first: h, sums: new Map() };
      groups.set(h.pollGroup, group);
    } else if (
      group.first.institute !== h.institute ||
      group.first.fieldworkEnd.getTime() !== h.fieldworkEnd.getTime()
    ) {
      throw new Error(`Sondage ${h.pollGroup} : institut ou date de fin de terrain différents selon l'hypothèse.`);
    }
    for (const [subject, value] of h.scores) {
      const sum = group.sums.get(subject) ?? { total: 0, count: 0, belowOne: 0 };
      sum.total += value;
      sum.count += 1;
      if (h.belowOne.has(subject)) sum.belowOne += 1;
      group.sums.set(subject, sum);
    }
  }
  return [...groups.values()].map(({ first, sums }) => ({
    pollGroup: first.pollGroup,
    institute: first.institute,
    fieldworkEnd: first.fieldworkEnd,
    values: new Map([...sums].map(([subject, s]) => [subject, s.total / s.count])),
    belowOne: new Set([...sums].filter(([, s]) => s.belowOne === s.count).map(([subject]) => subject)),
  }));
}

/**
 * Moyenne d'un sujet au jour `date` (3A) : sondages dont la fin de terrain est dans les `windowDays` jours qui finissent ce jour
 * (inclus) ; pour chaque institut, son sondage le plus récent qui teste le sujet ; si un institut a plusieurs sondages
 * finis ce même jour le plus récent, ils comptent ensemble pour une voix (moyenne de leurs valeurs).
 * Retourne null si moins de AVERAGE_MIN_INSTITUTES instituts.
 */
export function averageAt(
  points: readonly PollPoint[],
  subject: string,
  date: Date,
  windowDays: AverageWindow = AVERAGE_WINDOW_DAYS,
): AveragePoint | null {
  const end = date.getTime();
  const start = end - (windowDays - 1) * MS_PER_DAY;
  const latest = new Map<string, { time: number; values: number[] }>();
  for (const point of points) {
    const value = point.values.get(subject);
    const time = point.fieldworkEnd.getTime();
    if (value === undefined || time < start || time > end) continue;
    const current = latest.get(point.institute);
    if (!current || time > current.time) latest.set(point.institute, { time, values: [value] });
    else if (time === current.time) current.values.push(value);
  }
  if (latest.size < AVERAGE_MIN_INSTITUTES) return null;
  const votes = [...latest.values()].map((l) => l.values.reduce((a, b) => a + b, 0) / l.values.length);
  return { date, value: votes.reduce((a, b) => a + b, 0) / votes.length, institutes: votes.length };
}

/** Courbe quotidienne d'un sujet, du premier au dernier jour où il est testé ; jours sans moyenne omis. */
export function averageSeries(
  points: readonly PollPoint[],
  subject: string,
  windowDays: AverageWindow = AVERAGE_WINDOW_DAYS,
): AveragePoint[] {
  const times = points.filter((p) => p.values.has(subject)).map((p) => p.fieldworkEnd.getTime());
  if (times.length === 0) return [];
  const series: AveragePoint[] = [];
  for (let t = Math.min(...times); t <= Math.max(...times); t += MS_PER_DAY) {
    const point = averageAt(points, subject, new Date(t), windowDays);
    if (point) series.push(point);
  }
  return series;
}

/**
 * Marge d'erreur d'un score, en points, au niveau de confiance de 95 % (décision 5B du 14/12/2026) : formule utilisée
 * par les notices, 1,96 × √(p(1 − p) / n), avec n = base des intentions de vote ; null si la base n'est pas connue.
 */
export function marginOfError(scorePercent: number, base: number | null): number | null {
  if (base === null || base <= 0) return null;
  const p = scorePercent / 100;
  return 196 * Math.sqrt((p * (1 - p)) / base);
}
