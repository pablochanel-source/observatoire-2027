"use client";

// Panneau latéral de la carte des parrainages d'un candidat (décisions de Pablo du 11/12/2026) : parrains du département
// sélectionné (nom, mandat, parti) par commune, élus sans commune, barres par parti du département.
import { FULL_AXIS, ShareBar, formatShare, shareAxis } from "@/components/share-axis";
import type { CandidateGroupEndorsements, GroupEndorser } from "@/lib/endorsements";
import { InfoDot } from "@/components/info-dot";
import { NO_NUANCE_LABEL, NO_NUANCE_PARTS, SMALL_COMMUNE_RULE } from "@/lib/endorser-nuances";
import { POLITICAL_FAMILY_NOTICE, familyColor } from "@/lib/political-families";

export type PanelState =
  | { status: "idle" }
  | { status: "loading"; label: string }
  | { status: "error"; label: string; message: string }
  | { status: "ready"; data: CandidateGroupEndorsements };

const numberFr = new Intl.NumberFormat("fr-FR");

function EndorserLine({ endorser }: { endorser: GroupEndorser }) {
  return (
    <li>
      <strong className="font-semibold">{endorser.name}</strong>
      <span className="text-mute">
        {" "}
        · {endorser.role} · {endorser.partyLabel}
      </span>
    </li>
  );
}

export function EndorsementMapPanel({ state, cap }: { state: PanelState; cap: number }) {
  if (state.status === "idle") {
    return (
      <p className="text-sm text-mute">Cliquez sur un département.</p>
    );
  }
  if (state.status === "loading") {
    return <p className="text-sm text-mute">Chargement des parrains : {state.label}…</p>;
  }
  if (state.status === "error") {
    return (
      <p role="alert" className="text-sm">
        {state.label} : chargement impossible ({state.message}).
      </p>
    );
  }

  const { data } = state;
  const ratio = (count: number) => (data.total > 0 ? count / data.total : 0);
  const partyAxis = shareAxis(Math.max(0, ...data.byParty.map((p) => ratio(p.count))));
  const located = data.communes.filter((c) => c.latitude !== null && c.longitude !== null).length;

  return (
    <div className="text-sm">
      <h3 className="font-display text-[19px] font-bold">{data.label}</h3>
      <p className="mb-4 text-mute">
        <strong className="text-ink tabular-nums">{numberFr.format(data.total)}</strong> présentation
        {data.total > 1 ? "s" : ""}
        {data.total > cap ? ` · ${numberFr.format(data.retained)} retenues après plafond de ${cap}` : ""}
      </p>

      {data.total > 0 ? (
        <>
          <h4 className="mb-2 font-medium">Par parti des parrains</h4>
          <ul className="flex flex-col gap-2">
            {data.byParty.map(({ party, family, count }) => (
              <li key={party}>
                <p className="flex items-baseline justify-between gap-3">
                  <span>{party}</span>
                  <span className="shrink-0 tabular-nums">
                    <strong>{numberFr.format(count)}</strong>{" "}
                    <span className="text-mute">· {formatShare(count, data.total)}</span>
                  </span>
                </p>
                <ShareBar share={ratio(count)} axisMax={partyAxis} color={familyColor(family)} />
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-line pt-3">
            <p className="flex items-baseline justify-between gap-3">
              <span>{NO_NUANCE_LABEL}</span>
              <span className="shrink-0 tabular-nums">
                <strong>{numberFr.format(data.noNuance.count)}</strong>{" "}
                <span className="text-mute">· {formatShare(data.noNuance.count, data.total)}</span>
              </span>
            </p>
            <ShareBar share={ratio(data.noNuance.count)} axisMax={FULL_AXIS} color="var(--faint)" />
            <ul className="mt-1.5 flex flex-col gap-0.5 border-l-2 border-line pl-3 text-[13px] text-mute">
              {data.noNuance.parts.map(({ part, count }) => (
                <li key={part} className="relative flex items-baseline justify-between gap-3">
                  <span>
                    {NO_NUANCE_PARTS[part]}
                    {part === "SMALL_COMMUNE" ? (
                      <>
                        {" "}
                        <InfoDot {...SMALL_COMMUNE_RULE} />
                      </>
                    ) : null}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {numberFr.format(count)} · {formatShare(count, data.total)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-2 text-[13px] text-mute">Regroupement par parti et couleurs : {POLITICAL_FAMILY_NOTICE}.</p>

          <h4 className="mt-5 mb-1 font-medium">
            Communes ({numberFr.format(data.communes.length)}, dont {numberFr.format(located)} sur la carte)
          </h4>
          {data.communes.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {data.communes.map((commune) => (
                <li key={commune.inseeCode}>
                  <p className="font-medium">
                    {commune.name}
                    {commune.latitude === null ? (
                      <span className="font-normal text-mute"> · position non disponible, sans épingle</span>
                    ) : null}
                  </p>
                  <ul className="flex flex-col gap-0.5 pl-3">
                    {commune.endorsers.map((endorser) => (
                      <EndorserLine key={endorser.id} endorser={endorser} />
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-mute">Aucune.</p>
          )}

          <h4 className="mt-5 mb-1 font-medium">Élus sans commune ({numberFr.format(data.withoutCommune.length)})</h4>
          {data.withoutCommune.length > 0 ? (
            <ul className="flex flex-col gap-0.5">
              {data.withoutCommune.map((endorser) => (
                <EndorserLine key={endorser.id} endorser={endorser} />
              ))}
            </ul>
          ) : (
            <p className="text-mute">Aucun.</p>
          )}
        </>
      ) : (
        <p className="text-mute">Aucune présentation de ce candidat dans ce groupe.</p>
      )}
    </div>
  );
}
