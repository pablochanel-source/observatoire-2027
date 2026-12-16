"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

export type ElectionChoice = { slug: string; label: string };

/**
 * Choix de l'élection dans l'en-tête (demande de Pablo du 16/12/2026 : il restait bloqué sur 2022) : chaque lien garde le
 * module affiché (Sondages, Parrainages…) et revient à sa première page, sans les réglages propres à l'autre élection.
 */
export function ElectionSwitcher({ elections, current }: { elections: ElectionChoice[]; current: string }) {
  const segment = useSelectedLayoutSegment();
  return (
    <nav aria-label="Élection" className="flex items-center gap-1 text-[15px]">
      {elections.map((e) =>
        e.slug === current ? (
          <span key={e.slug} aria-current="page" className="border-b-2 border-red px-1.5 py-0.5 font-semibold">
            {e.label}
          </span>
        ) : (
          <Link
            key={e.slug}
            href={`/${e.slug}${segment ? `/${segment}` : ""}`}
            className="px-1.5 py-0.5 text-mute no-underline hover:text-ink"
          >
            {e.label}
          </Link>
        ),
      )}
    </nav>
  );
}
