"use client";

// Export Excel de la liste des élus d'un candidat avec choix du périmètre (décisions de Pablo du 11/12/2026) : toute la
// France, régions 2016 et groupes hors carte, ou départements (avec recherche dans la liste). Le fichier est généré côté
// serveur (/api/parrainages/export) ; ici, seule l'adresse est construite et le nombre d'élus exportés est affiché.
import { useId, useMemo, useState } from "react";

export type ExportZone = { code: string; label: string; count: number };

type Props = {
  /** Adresse de l'export avec la recherche et le tri en cours (exportHref) */
  baseHref: string;
  /** Élus retenus par la recherche, toute la France */
  total: number;
  /** Recherche en cours (« » si aucune), rappelée sur le bouton */
  q: string;
  /** Régions 2016 puis groupes hors carte */
  regions: readonly ExportZone[];
  /** Les 101 départements, libellé avec numéro (« 59 · Nord ») */
  departments: readonly ExportZone[];
};

type Mode = "france" | "regions" | "departements";

const numberFr = new Intl.NumberFormat("fr-FR");

/** Texte comparé par la recherche dans la liste des départements : sans accents ni majuscules. */
function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function toggle(set: ReadonlySet<string>, code: string): Set<string> {
  const next = new Set(set);
  if (next.has(code)) next.delete(code);
  else next.add(code);
  return next;
}

function ZoneCheckbox({ zone, checked, onChange }: { zone: ExportZone; checked: boolean; onChange: () => void }) {
  return (
    <li>
      <label className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1 hover:bg-soft">
        <span className="flex items-baseline gap-2">
          <input type="checkbox" name="zone" value={zone.code} checked={checked} onChange={onChange} className="translate-y-px" />
          {zone.label}
        </span>
        <span className="shrink-0 tabular-nums text-mute">{numberFr.format(zone.count)}</span>
      </label>
    </li>
  );
}

export function EndorsementExport({ baseHref, total, q, regions, departments }: Props) {
  const [mode, setMode] = useState<Mode>("france");
  const [selectedRegions, setSelectedRegions] = useState<ReadonlySet<string>>(new Set());
  const [selectedDepartments, setSelectedDepartments] = useState<ReadonlySet<string>>(new Set());
  const [filter, setFilter] = useState("");
  const name = useId();

  const visibleDepartments = useMemo(() => {
    const needle = normalize(filter);
    return needle === "" ? departments : departments.filter((d) => normalize(d.label).includes(needle));
  }, [departments, filter]);

  const zones = mode === "regions" ? regions : departments;
  const selected = mode === "regions" ? selectedRegions : selectedDepartments;
  // Codes dans l'ordre des listes : le serveur valide chaque code et refuse un code inconnu.
  const codes = zones.filter((z) => selected.has(z.code)).map((z) => z.code);
  const count = mode === "france" ? total : zones.filter((z) => selected.has(z.code)).reduce((sum, z) => sum + z.count, 0);
  const param = mode === "regions" ? "region" : "dep";
  const href = mode === "france" ? baseHref : `${baseHref}&${param}=${codes.map(encodeURIComponent).join(",")}`;
  const ready = mode === "france" || codes.length > 0;
  const summary = `${numberFr.format(count)} élu${count > 1 ? "s" : ""}${q !== "" ? ` pour « ${q} »` : ""}`;

  return (
    <fieldset className="mt-4 rounded-lg border border-line p-4 text-sm">
      <legend className="px-1 font-medium">Exporter en Excel</legend>
      <div role="radiogroup" aria-label="Périmètre de l'export" className="flex flex-wrap gap-x-5 gap-y-2">
        {(
          [
            ["france", "Toute la France"],
            ["regions", "Régions"],
            ["departements", "Départements"],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="flex items-center gap-2">
            <input type="radio" name={name} value={value} checked={mode === value} onChange={() => setMode(value)} />
            {label}
          </label>
        ))}
      </div>

      {mode === "regions" ? (
        <ul aria-label="Régions et groupes hors carte" className="mt-3 grid max-h-72 gap-x-4 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
          {regions.map((zone) => (
            <ZoneCheckbox
              key={zone.code}
              zone={zone}
              checked={selectedRegions.has(zone.code)}
              onChange={() => setSelectedRegions((set) => toggle(set, zone.code))}
            />
          ))}
        </ul>
      ) : null}

      {mode === "departements" ? (
        <div className="mt-3">
          <label className="flex max-w-sm flex-col gap-1">
            <span className="text-mute">Chercher un département (numéro ou nom)</span>
            <input
              type="search"
              name="filtre-departements"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-md border border-line bg-bg px-3 py-2"
            />
          </label>
          <ul aria-label="Départements" className="mt-2 grid max-h-72 gap-x-4 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {visibleDepartments.map((zone) => (
              <ZoneCheckbox
                key={zone.code}
                zone={zone}
                checked={selectedDepartments.has(zone.code)}
                onChange={() => setSelectedDepartments((set) => toggle(set, zone.code))}
              />
            ))}
          </ul>
          {visibleDepartments.length === 0 ? <p className="mt-2 text-mute">Aucun département pour « {filter} ».</p> : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {ready ? (
          // Lien simple (pas de préchargement) : le fichier est généré à la demande.
          <a
            href={href}
            download
            className="inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 font-medium hover:bg-soft"
          >
            <span aria-hidden="true">↓</span>
            Exporter en Excel
            <span className="text-mute">({summary})</span>
          </a>
        ) : (
          <button type="button" disabled className="rounded-full border border-line px-4 py-2 text-mute">
            {mode === "regions" ? "Cochez au moins une région" : "Cochez au moins un département"}
          </button>
        )}
        {mode !== "france" && codes.length > 0 ? (
          <button
            type="button"
            onClick={() => (mode === "regions" ? setSelectedRegions(new Set()) : setSelectedDepartments(new Set()))}
            className="text-blue underline underline-offset-2"
          >
            Tout décocher
          </button>
        ) : null}
      </div>
    </fieldset>
  );
}
