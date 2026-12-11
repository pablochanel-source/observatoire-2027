"use client";

// Carte interactive des parrainages d'un candidat (décisions de Pablo du 11/12/2026) : carte MapLibre (chargée sans rendu
// serveur), boutons de recentrage (France métropolitaine, DROM), liste des départements au clavier, groupes hors carte en
// liste cliquable, panneau du groupe sélectionné chargé à la demande (/api/parrainages/groupe).
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { MapFocus } from "@/components/endorsement-map-canvas";
import { EndorsementMapPanel, type PanelState } from "@/components/endorsement-map-panel";
import type { CandidateGroupEndorsements, GroupCommune } from "@/lib/endorsements";

const EndorsementMapCanvas = dynamic(() => import("@/components/endorsement-map-canvas"), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-mute">Chargement de la carte…</p>,
});

export type MapGroup = { code: string; label: string; count: number };

type Props = {
  electionSlug: string;
  candidateSlug: string;
  candidateName: string;
  /** Les 101 départements (carte et liste au clavier) */
  departments: readonly MapGroup[];
  /** DROM : boutons de recentrage */
  overseas: readonly MapGroup[];
  /** Collectivités sans contour et groupes sans code */
  offMap: readonly MapGroup[];
  cap: number;
  /** Sources de la carte hors fond (HTML), ajoutées au contrôle d'attribution */
  attribution: string;
  /** Recherche dans la liste des élus (rendue côté serveur), sur la ligne de la liste des départements */
  search: ReactNode;
};

const numberFr = new Intl.NumberFormat("fr-FR");
const NO_COMMUNES: readonly GroupCommune[] = [];

export function EndorsementMap({
  electionSlug,
  candidateSlug,
  candidateName,
  departments,
  overseas,
  offMap,
  cap,
  attribution,
  search,
}: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelState>({ status: "idle" });
  const [focus, setFocus] = useState<MapFocus>({ zone: "metro", key: 0 });
  const request = useRef<AbortController | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const labels = useMemo(() => new Map([...departments, ...offMap].map((g) => [g.code, g.label])), [departments, offMap]);
  const counts = useMemo(() => Object.fromEntries([...departments, ...offMap].map((g) => [g.code, g.count])), [departments, offMap]);

  const select = useCallback(
    (code: string) => {
      const label = labels.get(code) ?? code;
      setSelected(code);
      setPanel({ status: "loading", label });
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const query = new URLSearchParams({ election: electionSlug, candidat: candidateSlug, groupe: code });
      fetch(`/api/parrainages/groupe?${query}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = (await response.json()) as CandidateGroupEndorsements;
          setPanel({ status: "ready", data });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setPanel({ status: "error", label, message: error instanceof Error ? error.message : String(error) });
        });
    },
    [electionSlug, candidateSlug, labels],
  );

  useEffect(() => () => request.current?.abort(), []);

  const communes = panel.status === "ready" && panel.data.group === selected ? panel.data.communes : NO_COMMUNES;
  const recenter = (zone: string) => setFocus((previous) => ({ zone, key: previous.key + 1 }));
  const openOffMap = (code: string) => {
    select(code);
    panelRef.current?.focus();
  };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-mute">Recentrer :</span>
        {[{ code: "metro", label: "France métropolitaine", count: 0 }, ...overseas].map((zone) => (
          <button
            key={zone.code}
            type="button"
            onClick={() => recenter(zone.code)}
            className="rounded-full border border-line px-3 py-1 hover:border-ink"
          >
            {zone.label}
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-end gap-3 text-sm">
        {/* Élément rendu côté serveur : enfant unique de son conteneur, hors d'une liste d'enfants */}
        <div className="flex min-w-[320px] flex-1">{search}</div>
        <label className="flex items-center gap-2 py-1.5">
          <span className="text-mute">Département</span>
          <select
            id="map-department"
            name="departement"
            value={selected !== null && departments.some((d) => d.code === selected) ? selected : ""}
            onChange={(event) => {
              if (event.target.value !== "") select(event.target.value);
            }}
            className="rounded-md border border-line bg-bg px-2 py-1"
          >
            <option value="">Choisir…</option>
            {departments.map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} · {d.label} ({numberFr.format(d.count)})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="h-[560px] overflow-hidden rounded-lg border border-line bg-soft">
          <EndorsementMapCanvas
            label={`Carte des présentations de ${candidateName} par département`}
            counts={counts}
            selected={selected}
            communes={communes}
            focus={focus}
            onSelect={select}
            attribution={attribution}
          />
        </div>
        <div
          ref={panelRef}
          tabIndex={-1}
          aria-live="polite"
          className="max-h-[560px] overflow-y-auto rounded-lg border border-line p-4 focus-visible:outline-none"
        >
          <EndorsementMapPanel state={panel} cap={cap} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 text-sm lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div>
          <h3 className="mb-2 font-medium">Hors carte</h3>
          <ul className="flex flex-col gap-1">
            {offMap.map((group) => (
              <li key={group.code}>
                <button
                  type="button"
                  onClick={() => openOffMap(group.code)}
                  aria-pressed={selected === group.code}
                  className="flex w-full items-baseline justify-between gap-3 rounded-md px-2 py-1 text-left hover:bg-soft aria-pressed:bg-soft"
                >
                  <span className="underline decoration-line underline-offset-2">{group.label}</span>
                  <span className="shrink-0 tabular-nums">
                    <strong>{numberFr.format(group.count)}</strong>
                    {group.count > cap ? <span className="text-mute"> · {numberFr.format(cap)} retenues</span> : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
