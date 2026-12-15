/** Graduations possibles de l'axe des pourcentages : la plus fine qui donne au plus 8 intervalles. */
const AXIS_STEPS = [1, 2, 5, 10] as const;

/**
 * Axe des pourcentages, toujours depuis 0, ajusté à la plus haute valeur affichée. Partagé par les graphiques de la page
 * Sondages et les graphiques en image de l'export Excel.
 */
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
