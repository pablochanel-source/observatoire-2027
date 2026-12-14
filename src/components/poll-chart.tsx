"use client";

import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";

export type ChartPoint = {
  /** Fin de terrain, millisecondes UTC */
  x: number;
  y: number;
  institute: string;
  /** Commanditaire(s) tels que publiés, ou null si la source ne les donne pas */
  sponsor: string | null;
  /** Libellé des dates de terrain (« 8 au 12 avril 2022 ») */
  fieldwork: string;
  /** Libellé de l'échantillon (« 1 009 (inscrits sur les listes électorales) ») */
  sample: string;
  /** Nombre d'hypothèses du sondage : au-delà de 1, la valeur est la moyenne des hypothèses (décision 4A) */
  hypotheses: number;
};

export type ChartSeries = {
  key: string;
  name: string;
  /** Valeur CSS de la couleur (familyColor ou gris neutre pour une personnalité) */
  color: string;
  points: ChartPoint[];
  /** Moyenne quotidienne ; le dernier point porte le nom (étiquette au bout de la courbe, décision 6A) */
  average: { x: number; y: number; label?: string }[];
};

/** Marges du graphique : servent aussi à écarter les noms en bout de courbe sans qu'ils se chevauchent. */
const MARGIN = { top: 12, right: 200, bottom: 8, left: 0 };
const X_AXIS_HEIGHT = 30;
const LABEL_GAP = 16;

type AveragePoint = ChartSeries["average"][number] & { labelShift?: number };

/**
 * Décalage vertical (en pixels) de chaque nom en bout de courbe : les noms gardent l'ordre des moyennes et sont espacés
 * d'au moins LABEL_GAP pixels, en restant dans la zone du graphique.
 */
function labelShifts(series: ChartSeries[], yMax: number, plotHeight: number): Map<string, number> {
  const scale = plotHeight / yMax;
  const ends = series
    .flatMap((s) => {
      const last = s.average.at(-1);
      return last ? [{ key: s.key, top: (yMax - last.y) * scale }] : [];
    })
    .sort((a, b) => a.top - b.top);
  const placed = ends.map((e) => e.top);
  for (let i = 1; i < placed.length; i++) placed[i] = Math.max(placed[i], placed[i - 1] + LABEL_GAP);
  const overflow = (placed.at(-1) ?? 0) - plotHeight;
  if (overflow > 0) {
    placed[placed.length - 1] -= overflow;
    for (let i = placed.length - 2; i >= 0; i--) placed[i] = Math.min(placed[i], placed[i + 1] - LABEL_GAP);
  }
  return new Map(ends.map((e, i) => [e.key, placed[i] - e.top]));
}

/** Graduations de l'axe du temps : le 1er de chaque trimestre (janvier, avril, juillet, octobre) compris dans l'intervalle. */
function quarterTicks([start, end]: [number, number]): number[] {
  const ticks: number[] = [];
  const first = new Date(start);
  let year = first.getUTCFullYear();
  let month = Math.ceil(first.getUTCMonth() / 3) * 3;
  for (;;) {
    if (month >= 12) {
      year += 1;
      month -= 12;
    }
    const time = Date.UTC(year, month, 1);
    if (time > end) return ticks;
    if (time >= start) ticks.push(time);
    month += 3;
  }
}

function AverageEnd(props: { cx?: number; cy?: number; payload?: AveragePoint; fill?: string }) {
  const { cx, cy, payload, fill } = props;
  if (cx === undefined || cy === undefined || !payload?.label) return <g />;
  const shift = payload.labelShift ?? 0;
  return (
    <g>
      <path d={`M${cx},${cy} L${cx + 6},${cy + shift}`} stroke={fill} strokeWidth={1} />
      <text x={cx + 9} y={cy + shift} dy="0.35em" fill={fill} fontSize={13} fontWeight={600}>
        {payload.label}
      </text>
    </g>
  );
}

const dateFr = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "short", year: "numeric" });
const dayFr = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const percentFr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

type TooltipProps = {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
};

function PollTooltip({ active, payload }: TooltipProps) {
  const item = payload?.[0];
  if (!active || !item) return null;
  const point = item.payload as Partial<ChartPoint> & { x: number; y: number; subject: string };
  const isPoll = typeof point.institute === "string";
  return (
    <div className="rounded-lg border border-line bg-bg px-3 py-2 text-sm shadow-sm">
      <p className="font-semibold">{point.subject}</p>
      {isPoll ? (
        <>
          <p>
            {point.institute} pour {point.sponsor ?? "commanditaire non communiqué"}
          </p>
          <p>Terrain : {point.fieldwork}</p>
          <p>Échantillon : {point.sample}</p>
          <p>
            {percentFr.format(point.y)} %
            {(point.hypotheses ?? 1) > 1 ? ` (moyenne de ses ${point.hypotheses} hypothèses)` : ""}
          </p>
          <p className="text-mute">Marges d&apos;erreur et notice : liste des sondages sous le graphique.</p>
        </>
      ) : (
        <p>
          Moyenne au {dayFr.format(new Date(point.x))} : {percentFr.format(point.y)} %
        </p>
      )}
    </div>
  );
}

/**
 * Graphique des sondages, 1er tour ou duel du 2nd tour (décisions de Pablo du 14/12/2026) : une courbe de moyenne par sujet, chaque sondage en point
 * plus pâle de la même couleur, nom au bout de la courbe. Les couleurs sont des valeurs CSS (thème clair ou sombre).
 */
type Props = {
  series: ChartSeries[];
  /** Intervalle de l'axe du temps (millisecondes UTC) */
  domain: [number, number];
  /** Hauteur en pixels */
  height: number;
  /** Écart entre deux graduations de l'axe des pourcentages ; l'axe part toujours de 0 */
  yStep: number;
  /** Haut de l'axe des pourcentages ; par défaut, la plus haute valeur arrondie à la graduation supérieure */
  yMax?: number;
};

export function PollChart({ series, domain, height, yStep, yMax: fixedMax }: Props) {
  const highest = Math.max(1, ...series.flatMap((s) => [...s.points.map((p) => p.y), ...s.average.map((a) => a.y)]));
  const yMax = fixedMax ?? Math.ceil(highest / yStep) * yStep;
  const yTicks = Array.from({ length: Math.floor(yMax / yStep) + 1 }, (_, i) => i * yStep);
  const shifts = labelShifts(series, yMax, height - MARGIN.top - MARGIN.bottom - X_AXIS_HEIGHT);
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={MARGIN}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis
            type="number"
            dataKey="x"
            domain={domain}
            scale="time"
            ticks={quarterTicks(domain)}
            height={X_AXIS_HEIGHT}
            tickFormatter={(value: number) => dateFr.format(new Date(value))}
            stroke="var(--mute)"
            tick={{ fill: "var(--mute)", fontSize: 12 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            unit=" %"
            domain={[0, yMax]}
            ticks={yTicks}
            stroke="var(--mute)"
            tick={{ fill: "var(--mute)", fontSize: 12 }}
            width={48}
          />
          <ZAxis range={[22, 22]} />
          <Tooltip content={<PollTooltip />} cursor={false} isAnimationActive={false} />
          {series.map((s) => (
            <Scatter
              key={`${s.key}-points`}
              name={s.name}
              data={s.points.map((p) => ({ ...p, subject: s.name }))}
              fill={s.color}
              fillOpacity={0.3}
              shape="circle"
              isAnimationActive={false}
            />
          ))}
          {series.map((s) => (
            <Scatter
              key={`${s.key}-average`}
              name={s.name}
              data={s.average.map((a): AveragePoint & { subject: string } => ({
                ...a,
                subject: s.name,
                labelShift: a.label ? shifts.get(s.key) : undefined,
              }))}
              fill={s.color}
              line={{ stroke: s.color, strokeWidth: 2.5 }}
              shape={<AverageEnd />}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
