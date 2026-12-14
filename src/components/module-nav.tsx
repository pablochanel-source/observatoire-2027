"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

type Module = {
  label: string;
  /** Segment sous /[election]/ ; null = module pas encore construit (aucun lien). */
  segment: string | null;
};

// Modules du cahier des charges §2, libellés de la maquette v2.
const MODULES: Module[] = [
  { label: "Accueil", segment: "" },
  { label: "Sondages", segment: "sondages" },
  { label: "Parrainages", segment: "parrainages" },
  { label: "Alliances", segment: "alliances" },
  { label: "Ma commune", segment: null },
  { label: "Agenda", segment: null },
  { label: "Temps de parole", segment: null },
  { label: "Débats", segment: null },
  { label: "Candidats", segment: null },
];

export function ModuleNav({ electionSlug }: { electionSlug: string }) {
  // Segment de la page affichée sous /[election]/ ; null sur la page d'accueil de l'élection.
  const current = useSelectedLayoutSegment() ?? "";
  return (
    <nav aria-label="Modules" className="-mb-[3px] mt-2.5 flex gap-0.5 overflow-x-auto">
      {MODULES.map((module) =>
        module.segment === null ? (
          <span
            key={module.label}
            aria-disabled="true"
            title="Module en préparation"
            className="flex-none cursor-default border-b-[3px] border-transparent px-2.5 py-2.5 text-[15px] text-mute"
          >
            {module.label}
          </span>
        ) : (
          <Link
            key={module.label}
            href={`/${electionSlug}${module.segment ? `/${module.segment}` : ""}`}
            aria-current={module.segment === current ? "page" : undefined}
            className={`flex-none border-b-[3px] px-2.5 py-2.5 text-[15px] font-medium text-ink no-underline ${
              module.segment === current ? "border-red" : "border-transparent"
            }`}
          >
            {module.label}
          </Link>
        ),
      )}
    </nav>
  );
}
