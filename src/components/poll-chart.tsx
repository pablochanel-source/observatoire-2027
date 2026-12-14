"use client";

import { useState, type PointerEvent } from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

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
const Y_AXIS_WIDTH = 48;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

type AveragePoint = ChartSeries["average"][number] & { labelShift?: number };

/**
 * Décalage vertical (en pixels) de chaque nom en bout de courbe : les noms gardent l'ordre des moyennes et sont espacés
 * d'au moins LABEL_GAP pixels, en restant dans la zone du graphique.
 */
function labelShifts(
  series: ChartSeries[],
  yMax: number,
  plotHeight: number,
): Map<string, number> {
  const scale = plotHeight / yMax;
  const ends = series
    .flatMap((s) => {
      const last = s.average.at(-1);
      return last ? [{ key: s.key, top: (yMax - last.y) * scale }] : [];
    })
    .sort((a, b) => a.top - b.top);
  const placed = ends.map((e) => e.top);
  for (let i = 1; i < placed.length; i++)
    placed[i] = Math.max(placed[i], placed[i - 1] + LABEL_GAP);
  const overflow = (placed.at(-1) ?? 0) - plotHeight;
  if (overflow > 0) {
    placed[placed.length - 1] -= overflow;
    for (let i = placed.length - 2; i >= 0; i--)
      placed[i] = Math.min(placed[i], placed[i + 1] - LABEL_GAP);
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

function AverageEnd(props: {
  cx?: number;
  cy?: number;
  payload?: AveragePoint;
  fill?: string;
}) {
  const { cx, cy, payload, fill } = props;
  if (cx === undefined || cy === undefined || !payload?.label) return <g />;
  const shift = payload.labelShift ?? 0;
  return (
    <g>
      <path
        d={`M${cx},${cy} L${cx + 6},${cy + shift}`}
        stroke={fill}
        strokeWidth={1}
      />
      <text
        x={cx + 9}
        y={cy + shift}
        dy="0.35em"
        fill={fill}
        fontSize={13}
        fontWeight={600}
      >
        {payload.label}
      </text>
    </g>
  );
}

const dateFr = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  month: "short",
  year: "numeric",
});
const dayFr = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const percentFr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** Lecture au survol : le jour sous le curseur, avec la moyenne de chaque sujet et les sondages terminés ce jour-là. */
type Reading = {
  day: number;
  left: number;
  plotWidth: number;
  rows: { key: string; name: string; color: string; y: number; top: number }[];
  polls: {
    key: string;
    subjectKey: string;
    name: string;
    color: string;
    point: ChartPoint;
  }[];
};

function ReadingBox({
  reading,
  top,
  plotHeight,
}: {
  reading: Reading;
  top: number;
  plotHeight: number;
}) {
  const onRight = reading.left < reading.plotWidth * 0.6;
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-px bg-mute"
        style={{ left: Y_AXIS_WIDTH + reading.left, top, height: plotHeight }}
      />
      {reading.rows.map((r) => (
        <span
          key={r.key}
          aria-hidden="true"
          className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg"
          style={{
            left: Y_AXIS_WIDTH + reading.left,
            top: r.top,
            background: r.color,
          }}
        />
      ))}
      <div
        role="status"
        className="pointer-events-none absolute z-10 w-max max-w-[320px] rounded-lg border border-line bg-bg px-3 py-2 text-sm shadow-sm"
        style={
          onRight
            ? { left: Y_AXIS_WIDTH + reading.left + 12, top }
            : {
                right: `calc(100% - ${Y_AXIS_WIDTH + reading.left - 12}px)`,
                top,
              }
        }
      >
        <p className="mb-1 font-semibold">
          {dayFr.format(new Date(reading.day))}
        </p>
        {reading.rows.length > 0 ? (
          <p className="text-xs text-mute">Moyenne sur 30 jours</p>
        ) : null}
        {reading.rows.map((r) => (
          <p key={r.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-2.5 rounded-full"
              style={{ background: r.color }}
            />
            <span>{r.name}</span>
            <span className="ml-auto pl-3 font-semibold tabular-nums">
              {percentFr.format(r.y)} %
            </span>
          </p>
        ))}
        {reading.polls.length > 0 ? (
          <>
            <p className="mt-2 text-xs text-mute">
              Sondages terminés ce jour-là ({reading.polls[0].name})
            </p>
            {reading.polls.map((p) => (
              <p key={p.key} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 inline-block size-2.5 flex-none rounded-full opacity-40"
                  style={{ background: p.color }}
                />
                <span>
                  {p.point.institute}
                  {p.point.sponsor ? ` pour ${p.point.sponsor}` : ""}
                  {p.point.hypotheses > 1
                    ? ` (moyenne de ${p.point.hypotheses} hypothèses)`
                    : ""}
                  <span className="block text-xs text-mute">
                    Terrain : {p.point.fieldwork} · échantillon :{" "}
                    {p.point.sample}
                  </span>
                </span>
                <span className="ml-auto whitespace-nowrap pl-3 font-semibold tabular-nums">
                  {percentFr.format(p.point.y)} %
                </span>
              </p>
            ))}
          </>
        ) : null}
      </div>
    </>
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
  /** Écart entre deux graduations quand yMax est imposé ; sinon l'axe, qui part toujours de 0, s'ajuste (percentAxis) */
  yStep: number;
  /** Haut de l'axe des pourcentages ; par défaut, la plus haute valeur arrondie à la graduation supérieure */
  yMax?: number;
  /**
   * Pastilles pour masquer ou afficher chaque sujet (décision de Pablo du 14/12/2026) ; dès qu'un sujet est masqué, l'axe
   * des pourcentages, qui part toujours de 0, se resserre sur les sujets affichés.
   */
  toggleable?: boolean;
};

/** Graduations possibles de l'axe des pourcentages : la plus fine qui donne au plus 8 intervalles. */
const AXIS_STEPS = [1, 2, 5, 10] as const;

/** Axe des pourcentages, toujours depuis 0, ajusté à la plus haute valeur affichée. */
export function percentAxis(highest: number): {
  yMax: number;
  yTicks: number[];
} {
  const step = AXIS_STEPS.find((s) => Math.ceil(highest / s) <= 8) ?? 10;
  const yMax = Math.max(1, Math.ceil(highest / step)) * step;
  return {
    yMax,
    yTicks: Array.from({ length: yMax / step + 1 }, (_, i) => i * step),
  };
}

export function PollChart({
  series,
  domain,
  height,
  yStep,
  yMax: fixedMax,
  toggleable = false,
}: Props) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [reading, setReading] = useState<Reading | null>(null);
  const shown = series.filter((s) => !hidden.has(s.key));
  const zoomed = shown.length < series.length;
  const highest = Math.max(
    1,
    ...shown.flatMap((s) => [
      ...s.points.map((p) => p.y),
      ...s.average.map((a) => a.y),
    ]),
  );
  const fixedAxis =
    fixedMax === undefined
      ? null
      : {
          yMax: fixedMax,
          yTicks: Array.from(
            { length: Math.floor(fixedMax / yStep) + 1 },
            (_, i) => i * yStep,
          ),
        };
  const { yMax, yTicks } = fixedAxis ?? percentAxis(highest);
  const plotHeight = height - MARGIN.top - MARGIN.bottom - X_AXIS_HEIGHT;
  const shifts = labelShifts(shown, yMax, plotHeight);
  const toggle = (key: string) => {
    setReading(null);
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next.size === series.length ? current : next;
    });
  };

  // Le jour sous le curseur, arrondi au jour le plus proche, puis les valeurs de chaque série ce jour-là
  const read = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const plotWidth = box.width - MARGIN.left - Y_AXIS_WIDTH - MARGIN.right;
    const left = event.clientX - box.left - MARGIN.left - Y_AXIS_WIDTH;
    const y = event.clientY - box.top - MARGIN.top;
    if (
      plotWidth <= 0 ||
      left < 0 ||
      left > plotWidth ||
      y < 0 ||
      y > plotHeight
    ) {
      setReading(null);
      return;
    }
    const time = domain[0] + (left / plotWidth) * (domain[1] - domain[0]);
    const day = Math.round(time / MS_PER_DAY) * MS_PER_DAY;
    const dayLeft = ((day - domain[0]) / (domain[1] - domain[0])) * plotWidth;
    const rows = shown
      .flatMap((s) => {
        const a = s.average.find((p) => p.x === day);
        return a
          ? [
              {
                key: s.key,
                name: s.name,
                color: s.color,
                y: a.y,
                top: MARGIN.top + (1 - a.y / yMax) * plotHeight,
              },
            ]
          : [];
      })
      .sort((a, b) => b.y - a.y);
    // Sondages du jour : seulement ceux du sujet dont un sondage est le plus proche du curseur, pour rester lisible
    const dayPolls = shown.flatMap((s) =>
      s.points
        .map((point, i) => ({
          key: `${s.key}-${i}`,
          subjectKey: s.key,
          name: s.name,
          color: s.color,
          point,
        }))
        .filter((p) => Math.round(p.point.x / MS_PER_DAY) * MS_PER_DAY === day),
    );
    const cursorValue = (1 - y / plotHeight) * yMax;
    const nearest = dayPolls.reduce<(typeof dayPolls)[number] | null>(
      (best, p) =>
        best === null ||
        Math.abs(p.point.y - cursorValue) < Math.abs(best.point.y - cursorValue)
          ? p
          : best,
      null,
    );
    const polls =
      nearest === null
        ? []
        : dayPolls.filter((p) => p.subjectKey === nearest.subjectKey);
    setReading(
      rows.length + polls.length > 0
        ? {
            day,
            left: Math.min(Math.max(dayLeft, 0), plotWidth),
            plotWidth,
            rows,
            polls,
          }
        : null,
    );
  };

  return (
    <div>
      {toggleable ? (
        <div
          role="group"
          aria-label="Candidats affichés"
          className="mb-3 flex flex-wrap items-center gap-2"
        >
          {series.map((s) => {
            const on = !hidden.has(s.key);
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] ${
                  on
                    ? "border-line font-medium"
                    : "border-dashed border-line text-mute line-through"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-block size-2.5 rounded-full"
                  style={{ background: on ? s.color : "var(--line)" }}
                />
                {s.name}
              </button>
            );
          })}
          {zoomed ? (
            <button
              type="button"
              onClick={() => setHidden(new Set())}
              className="text-[13px] text-blue underline"
            >
              Tout afficher
            </button>
          ) : null}
        </div>
      ) : null}
      <div
        className="relative w-full"
        style={{ height }}
        onPointerMove={read}
        onPointerDown={read}
        onPointerLeave={() => setReading(null)}
      >
        {reading ? (
          <ReadingBox
            reading={reading}
            top={MARGIN.top}
            plotHeight={plotHeight}
          />
        ) : null}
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
              width={Y_AXIS_WIDTH}
            />
            <ZAxis range={[22, 22]} />
            {shown.map((s) => (
              <Scatter
                key={`${s.key}-points`}
                name={s.name}
                data={s.points}
                fill={s.color}
                fillOpacity={0.3}
                shape="circle"
                isAnimationActive={false}
              />
            ))}
            {shown.map((s) => (
              <Scatter
                key={`${s.key}-average`}
                name={s.name}
                data={s.average.map(
                  (a): AveragePoint => ({
                    ...a,
                    labelShift: a.label ? shifts.get(s.key) : undefined,
                  }),
                )}
                fill={s.color}
                line={{ stroke: s.color, strokeWidth: 2.5 }}
                shape={<AverageEnd />}
                isAnimationActive={false}
              />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
