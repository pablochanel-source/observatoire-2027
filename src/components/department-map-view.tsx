"use client";

import { useState } from "react";

export type MapShape = {
  code: string;
  d: string;
  fill: string;
  /** Nom, présentations et présentations retenues après plafond, en une phrase */
  info: string;
  overCap: boolean;
};

export type MapInset = { label: string; viewBox: string; shape: MapShape };

/** Contour par-dessus tous les tracés : liseré couleur du fond puis trait, lisible sur toutes les classes de couleur. */
function Outline({ d, color, width }: { d: string; color: string; width: number }) {
  return (
    <g aria-hidden="true" className="pointer-events-none" fill="none" strokeLinejoin="round">
      <path d={d} stroke="var(--bg)" strokeWidth={width + 2.5} vectorEffect="non-scaling-stroke" />
      <path d={d} stroke={color} strokeWidth={width} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

function Shapes({ shapes, active, onActive }: { shapes: MapShape[]; active: string | null; onActive: (code: string | null) => void }) {
  const current = shapes.find((s) => s.code === active);
  return (
    <>
      {shapes.map((s) => (
        <path
          key={s.code}
          d={s.d}
          fill={s.fill}
          stroke="var(--bg)"
          strokeWidth={0.6}
          vectorEffect="non-scaling-stroke"
          role="img"
          aria-label={s.info}
          tabIndex={0}
          className="cursor-default focus-visible:outline-none"
          onPointerEnter={() => onActive(s.code)}
          onPointerLeave={() => onActive(null)}
          onFocus={() => onActive(s.code)}
          onBlur={() => onActive(null)}
        />
      ))}
      {shapes
        .filter((s) => s.overCap)
        .map((s) => (
          <Outline key={s.code} d={s.d} color="var(--ink)" width={2} />
        ))}
      {current ? <Outline d={current.d} color="var(--blue)" width={2.5} /> : null}
    </>
  );
}

/**
 * Carte des parrainages (survol à la souris, Tab au clavier) : le département actif est redessiné par-dessus les autres
 * et son libellé s'affiche au-dessus de la carte. Les lecteurs d'écran lisent le même libellé sur chaque tracé.
 */
export function DepartmentMapView({
  hint,
  label,
  metroViewBox,
  metro,
  insets,
}: {
  hint: string;
  label: string;
  metroViewBox: string;
  metro: MapShape[];
  insets: MapInset[];
}) {
  const [active, setActive] = useState<string | null>(null);
  const info = [...metro, ...insets.map((i) => i.shape)].find((s) => s.code === active)?.info ?? null;

  return (
    <div>
      <p aria-hidden="true" className={`mb-2 min-h-5 text-sm ${info ? "font-medium text-ink" : "text-mute"}`}>
        {info ?? hint}
      </p>
      <svg viewBox={metroViewBox} className="h-auto w-full" role="group" aria-label={label}>
        <Shapes shapes={metro} active={active} onActive={setActive} />
      </svg>
      <ul className="mt-3 grid grid-cols-5 gap-3" aria-label="Départements d'outre-mer">
        {insets.map((inset) => (
          <li key={inset.shape.code} className="flex flex-col items-center gap-1">
            <svg viewBox={inset.viewBox} className="h-16 w-full max-w-20 overflow-visible" role="group" aria-label={inset.label}>
              <Shapes shapes={[inset.shape]} active={active} onActive={setActive} />
            </svg>
            <span aria-hidden="true" className="text-center text-xs text-mute">
              {inset.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
