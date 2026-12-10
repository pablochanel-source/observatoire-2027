// Barres de parts en % (page de parrainages d'un candidat, décisions du 10/12/2026 et du 11/12/2026) : l'axe va de 0 au
// premier palier rond au-dessus de la plus grande part affichée, sans graduation visible ; chaque barre = sa part sur cet
// axe, 2 px minimum si non nulle.

/** Paliers de l'axe (en %). */
const AXIS_STEPS: readonly number[] = [5, 10, 20, 25, 50, 100];

/** Premier palier supérieur ou égal à la plus grande part (ratio de 0 à 1), en %. */
export function shareAxis(largestShare: number): number {
  const percent = largestShare * 100;
  return AXIS_STEPS.find((step) => percent <= step) ?? AXIS_STEPS[AXIS_STEPS.length - 1];
}

/** Axe de 0 à 100 % (barre grise « Sans nuance officielle »). */
export const FULL_AXIS = 100;

/** Piste et barre de la part (ratio de 0 à 1) sur un axe de 0 à `axisMax` %. */
export function ShareBar({ share, axisMax, color }: { share: number; axisMax: number; color: string }) {
  const width = share > 0 ? `max(2px, ${Math.min((share * 100) / axisMax, 1) * 100}%)` : "0%";
  return (
    <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
      <div className="h-full rounded-full" style={{ width, background: color }} />
    </div>
  );
}
