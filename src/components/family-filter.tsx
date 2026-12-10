"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import type { PoliticalFamily } from "@/generated/prisma/enums";
import { FAMILY_FILTER_PARAM, FAMILY_ORDER, FAMILY_STYLES, familyFilterValue } from "@/lib/political-families";

type Props = {
  /** Adresse de la page sans paramètre */
  basePath: string;
  /** Familles sélectionnées, lues côté serveur dans l'adresse ; vide = « Tous » */
  selected: readonly PoliticalFamily[];
};

const BUTTON =
  "rounded-full border px-3 py-1.5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97]";
const ON = "border-ink bg-ink text-bg";
const OFF = "border-line text-ink hover:border-ink";

/**
 * Filtre par famille politique (sélection multiple) : boutons à bascule (aria-pressed), choix écrit dans l'adresse
 * (?famille=gauche,ecologiste) puis relu côté serveur. « Tous » retire le filtre.
 * Les boutons restent en place pendant la navigation : le focus clavier est conservé.
 */
export function FamilyFilter({ basePath, selected }: Props) {
  const router = useRouter();
  // Sélection affichée tout de suite au clic, remplacée par celle du serveur à la fin de la navigation.
  const [current, setCurrent] = useOptimistic(selected);
  const [, startTransition] = useTransition();

  function apply(next: readonly PoliticalFamily[]) {
    const value = familyFilterValue(next);
    startTransition(() => {
      setCurrent(next);
      router.push(value ? `${basePath}?${FAMILY_FILTER_PARAM}=${value}` : basePath, { scroll: false });
    });
  }

  function toggle(family: PoliticalFamily) {
    apply(current.includes(family) ? current.filter((f) => f !== family) : [...current, family]);
  }

  return (
    <div role="group" aria-label="Filtrer par famille politique" className="mb-4 flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={current.length === 0}
        onClick={() => apply([])}
        className={`${BUTTON} ${current.length === 0 ? ON : OFF}`}
      >
        Tous
      </button>
      {FAMILY_ORDER.map((family) => {
        const pressed = current.includes(family);
        return (
          <button
            key={family}
            type="button"
            aria-pressed={pressed}
            onClick={() => toggle(family)}
            className={`${BUTTON} ${pressed ? ON : OFF}`}
          >
            {FAMILY_STYLES[family].filterLabel}
          </button>
        );
      })}
    </div>
  );
}
