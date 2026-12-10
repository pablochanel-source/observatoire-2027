// Barres de parts en % sur un axe gradué (page de parrainages d'un candidat, décision du 10/12/2026) : l'axe va de 0 au
// premier palier rond au-dessus de la plus grande part affichée ; chaque barre = sa part sur cet axe, 2 px minimum si non nulle.

/** Paliers de l'axe (en %) et graduations libellées de chacun (4 ou 5 intervalles). */
const AXIS_STEPS: readonly { max: number; ticks: readonly number[] }[] = [
  { max: 5, ticks: [0, 1, 2, 3, 4, 5] },
  { max: 10, ticks: [0, 2, 4, 6, 8, 10] },
  { max: 20, ticks: [0, 5, 10, 15, 20] },
  { max: 25, ticks: [0, 5, 10, 15, 20, 25] },
  { max: 50, ticks: [0, 10, 20, 30, 40, 50] },
  { max: 100, ticks: [0, 25, 50, 75, 100] },
];

export type ShareAxisScale = { max: number; ticks: readonly number[] };

/** Premier palier supérieur ou égal à la plus grande part (ratio de 0 à 1). */
export function shareAxis(largestShare: number): ShareAxisScale {
  const percent = largestShare * 100;
  return AXIS_STEPS.find((step) => percent <= step.max) ?? AXIS_STEPS[AXIS_STEPS.length - 1];
}

/** Axe de 0 à 100 % (barre grise « Sans nuance officielle »). */
export const FULL_AXIS: ShareAxisScale = AXIS_STEPS[AXIS_STEPS.length - 1];

const tickFr = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 0 });

/** Libellés des graduations, au-dessus du bloc de barres. */
export function ShareAxisLabels({ scale }: { scale: ShareAxisScale }) {
  return (
    <div aria-hidden="true" className="relative mb-2 h-4 text-[11px] leading-4 text-mute tabular-nums">
      {scale.ticks.map((tick, i) => (
        <span
          key={tick}
          className={`absolute top-0 whitespace-nowrap ${
            i === 0 ? "" : i === scale.ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
          }`}
          style={{ left: `${(tick / scale.max) * 100}%` }}
        >
          {tickFr.format(tick / 100)}
        </span>
      ))}
    </div>
  );
}

/** Piste avec repères verticaux discrets aux graduations, et barre de la part (ratio de 0 à 1). */
export function ShareBar({ share, scale, color }: { share: number; scale: ShareAxisScale; color: string }) {
  const width = share > 0 ? `max(2px, ${Math.min((share * 100) / scale.max, 1) * 100}%)` : "0%";
  return (
    <div aria-hidden="true" className="relative mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
      {scale.ticks.slice(1, -1).map((tick) => (
        <span key={tick} className="absolute inset-y-0 w-px bg-bg" style={{ left: `${(tick / scale.max) * 100}%` }} />
      ))}
      <div className="relative h-full rounded-full" style={{ width, background: color }} />
    </div>
  );
}
