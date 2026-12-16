"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { percentAxis } from "@/lib/percent-axis";

export type PollColumnsRow = {
  key: string;
  /** Fin de terrain, millisecondes UTC (tri) */
  time: number;
  /** Libellé sous le groupe de colonnes (« Ifop · 8 avr. ») */
  label: string;
  /** Mentions du sondage, dans la bulle de survol */
  title: string;
  /** Clé du sujet → score (moyenne des hypothèses) ; absent si le sondage ne le teste pas */
  values: Record<string, number>;
  /** Sujets publiés « < 1 » (valeur 0) : affichés « < 1 % » */
  belowOne: string[];
};

type BarSpec = { key: string; name: string; color: string };

const percentFr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

type TooltipProps = { active?: boolean; payload?: readonly { payload?: unknown }[] };

function makeTooltip(bars: readonly BarSpec[]) {
  return function ColumnsTooltip({ active, payload }: TooltipProps) {
    const row = payload?.[0]?.payload as PollColumnsRow | undefined;
    if (!active || !row) return null;
    return (
      <div className="rounded-lg border border-line bg-bg px-3 py-2 text-sm shadow-sm">
        <p className="mb-1 font-semibold">{row.title}</p>
        {bars.map((b) => (
          <p key={b.key}>
            {b.name} : {row.values[b.key] === undefined
              ? "non testé"
              : row.belowOne.includes(b.key)
                ? "< 1 %"
                : `${percentFr.format(row.values[b.key])} %`}
          </p>
        ))}
      </div>
    );
  };
}

/** Scores des candidats comparés dans les derniers sondages, en colonnes groupées par sondage. */
export function PollColumns({ rows, bars }: { rows: PollColumnsRow[]; bars: BarSpec[] }) {
  const ColumnsTooltip = makeTooltip(bars);
  const { yMax, yTicks } = percentAxis(Math.max(1, ...rows.flatMap((r) => Object.values(r.values))));
  return (
    <div className="h-[360px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 40, left: 0 }} barCategoryGap="20%">
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis
            dataKey="label"
            interval={0}
            angle={-35}
            textAnchor="end"
            height={60}
            stroke="var(--mute)"
            tick={{ fill: "var(--mute)", fontSize: 11 }}
          />
          <YAxis unit=" %" domain={[0, yMax]} ticks={yTicks} stroke="var(--mute)" tick={{ fill: "var(--mute)", fontSize: 12 }} width={48} />
          <Tooltip content={<ColumnsTooltip />} cursor={{ fill: "var(--soft)" }} isAnimationActive={false} />
          {bars.map((b) => (
            <Bar
              key={b.key}
              name={b.name}
              dataKey={(row: PollColumnsRow) => row.values[b.key] ?? null}
              fill={b.color}
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
