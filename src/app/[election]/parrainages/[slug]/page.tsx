import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AllianceDiagram, AllianceSource, AllianceStatusBadge, eventDateLabel } from "@/components/alliance-timeline";
import { EndorsementCard } from "@/components/endorsement-card";
import { EndorsementMap, type MapGroup } from "@/components/endorsement-map";
import { EndorsementRulesList } from "@/components/endorsement-rules-list";
import { InfoDot } from "@/components/info-dot";
import { FULL_AXIS, ShareBar, formatShare, shareAxis } from "@/components/share-axis";
import { EndorsementExport, type ExportZone } from "@/components/endorsement-export";
import { EndorsementListSearch } from "@/components/endorsement-list-search";
import {
  DEPARTMENT_CODES,
  OFF_MAP_GROUPS,
  OVERSEAS_DEPARTMENT_CODES,
  departmentLabel,
  departmentLabelWithCode,
  departmentRank,
} from "@/lib/departments";
import { REGIONS_2022 } from "@/lib/regions";
import { ALLIANCE_CANDIDATE_PARAM, ALLIANCE_TYPE_LABELS, getAllianceEvents } from "@/lib/alliances";
import { electionName, formatPublishedAt, getElectionBySlug } from "@/lib/election";
import { DEPARTMENT_CONTOURS } from "@/lib/department-contours";
import { ENDORSEMENT_RULES } from "@/lib/endorsement-rules";
import { COMMUNE_POSITIONS_SOURCE, OPEN_LICENCE } from "@/lib/map-sources";
import {
  DEFAULT_LIST_ORDER,
  DEFAULT_LIST_SORT,
  ENDORSEMENTS_PAGE_SIZE,
  SEARCH_MAX_LENGTH,
  endorsementStatus,
  exportHref,
  getCandidateEndorsementPage,
  listHref,
  type ListSortKey,
} from "@/lib/endorsements";
import { NO_NUANCE_LABEL, NO_NUANCE_PARTS, SMALL_COMMUNE_RULE } from "@/lib/endorser-nuances";
import { POLITICAL_FAMILY_NOTICE, familyColor } from "@/lib/political-families";

type Props = {
  params: Promise<{ election: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const FAMILY_NOTICE_ID = "family-notice";

const numberFr = new Intl.NumberFormat("fr-FR");

/**
 * Sources IGN de la carte (Licence ouverte 2.0 : producteur et date de mise à jour), ajoutées au contrôle d'attribution
 * de MapLibre après celle du fond OpenFreeMap (décision de Pablo du 11/12/2026). Une seule mention : MapLibre range les
 * mentions de la plus courte à la plus longue. Texte HTML fixe, sans donnée saisie.
 */
function mapAttribution(): string {
  const link = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const edition = (isoDate: string) => formatPublishedAt(new Date(`${isoDate}T12:00:00Z`));
  return [
    `Contours des départements : ${link(DEPARTMENT_CONTOURS.url, DEPARTMENT_CONTOURS.label)}, édition du ${edition(DEPARTMENT_CONTOURS.edition)}, simplifiés`,
    `position des communes : ${link(COMMUNE_POSITIONS_SOURCE.url, COMMUNE_POSITIONS_SOURCE.label)}, édition du ${edition(COMMUNE_POSITIONS_SOURCE.edition)}`,
    link(OPEN_LICENCE.url, OPEN_LICENCE.label),
  ].join(" ; ");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: electionSlug, slug } = await params;
  const election = await getElectionBySlug(electionSlug);
  if (!election) return {};
  const data = await getCandidateEndorsementPage(election.id, slug, {});
  return {
    title: data
      ? `Parrainages de ${data.row.candidate.fullName} · ${electionName(election)} · Observatoire Électoral`
      : undefined,
  };
}

export default async function CandidateEndorsementsPage({ params, searchParams }: Props) {
  const { election: electionSlug, slug } = await params;
  const election = await getElectionBySlug(electionSlug);
  if (!election) {
    notFound();
  }

  const data = await getCandidateEndorsementPage(election.id, slug, await searchParams);
  if (!data) {
    notFound();
  }

  const alliances = await getAllianceEvents(election.id, data.row.candidate.slug);
  const alliancesHref = `/${election.slug}/alliances?${ALLIANCE_CANDIDATE_PARAM}=${data.row.candidate.slug}`;

  const {
    publication,
    row,
    byParty,
    noNuance,
    nuanceSources,
    countsByGroup,
    page,
    pageCount,
    query,
    resultCount,
    resultCountsByGroup,
    items,
  } = data;
  const total = row.quota.total;
  const share = (count: number) => formatShare(count, total);
  // Barres de parti : axe de 0 au premier palier rond au-dessus de la plus grande part ; barre grise : axe de 0 à 100 % ;
  // aucune graduation affichée (décisions du 10/12/2026 et du 11/12/2026, src/components/share-axis.tsx).
  const ratio = (count: number) => (total > 0 ? count / total : 0);
  const partyAxis = shareAxis(Math.max(0, ...byParty.map((p) => ratio(p.count))));
  const basePath = `/${election.slug}/parrainages/${row.candidate.slug}`;
  const firstLine = (page - 1) * ENDORSEMENTS_PAGE_SIZE + 1;
  const lastLine = firstLine + items.length - 1;
  const pageHref = (n: number) => listHref(basePath, { ...query, page: n });
  // En-tête triable : un clic trie par la colonne (croissant), un second inverse l'ordre ; recherche gardée, page 1.
  const sortHref = (key: ListSortKey) =>
    listHref(basePath, {
      ...query,
      sort: key,
      order: query.sort === key && query.order === "asc" ? "desc" : "asc",
      page: 1,
    });
  const ariaSort = (key: ListSortKey) =>
    query.sort === key ? (query.order === "asc" ? ("ascending" as const) : ("descending" as const)) : undefined;
  const cap = ENDORSEMENT_RULES.maxRetainedPerGroup;
  const groupOf = (code: string): MapGroup => ({
    code,
    label: departmentLabel(code),
    count: countsByGroup.get(code) ?? 0,
  });
  const mapped = new Set(DEPARTMENT_CODES);
  // Tout groupe sans contour est listé hors carte : aucune présentation ne disparaît de la carte.
  const offMap = [...new Set([...OFF_MAP_GROUPS, ...[...countsByGroup.keys()].filter((group) => !mapped.has(group))])]
    .sort((a, b) => departmentRank(a) - departmentRank(b))
    .map(groupOf);
  // Export : nombre d'élus retenus par la recherche dans chaque zone (régions 2016 puis groupes hors carte, départements).
  const found = (code: string) => resultCountsByGroup.get(code) ?? 0;
  const exportRegions: ExportZone[] = [
    ...REGIONS_2022.map((r) => ({
      code: r.code,
      label: r.label,
      count: r.departments.reduce((sum, d) => sum + found(d), 0),
    })),
    ...offMap.map((g) => ({ code: g.code, label: g.label, count: found(g.code) })),
  ];
  const exportDepartments: ExportZone[] = DEPARTMENT_CODES.map((code) => ({
    code,
    label: departmentLabelWithCode(code),
    count: found(code),
  }));

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href={`/${election.slug}/parrainages`} className="text-blue underline underline-offset-2">
          <span aria-hidden="true">← </span>Tous les candidats
        </Link>
      </p>
      <h1 className="mb-1 font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">
        Parrainages de {row.candidate.fullName}
      </h1>
      {publication ? (
        <p className="mb-6 text-sm text-mute">
          Publication du Conseil constitutionnel du {formatPublishedAt(publication.publishedAt)}. Source :{" "}
          <a href={publication.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
            {new URL(publication.sourceUrl).hostname}
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
        </p>
      ) : (
        <p className="mb-6 text-sm text-mute">
          Aucune publication du Conseil constitutionnel enregistrée pour cette élection.
        </p>
      )}

      <EndorsementRulesList />

      <div className="mb-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
        <div>
          <ul>
            <EndorsementCard
              row={row}
              status={endorsementStatus(election.status, row)}
              familyNoticeId={FAMILY_NOTICE_ID}
              detailsHref={null}
            />
          </ul>
          <p id={FAMILY_NOTICE_ID} className="mt-2 text-sm text-mute">
            Couleurs et familles politiques : {POLITICAL_FAMILY_NOTICE}.
          </p>
          {alliances.length > 0 ? (
            <section aria-labelledby="alliances-title" className="mt-4 rounded-xl border border-line p-4">
              <h2 id="alliances-title" className="mb-3 font-display text-[19px] font-bold">
                Alliances et ralliements
              </h2>
              <ul className="flex flex-col gap-3">
                {alliances.map((event) => (
                  <li key={event.id} className="text-sm">
                    <p className="mb-3 flex flex-wrap items-center gap-2 text-[13px] text-mute">
                      <span className="first-letter:uppercase">{eventDateLabel(event.eventDate)}</span>
                      <span>· {ALLIANCE_TYPE_LABELS[event.type]}</span>
                      <AllianceStatusBadge status={event.status} />
                    </p>
                    <AllianceDiagram event={event} familyNoticeId={FAMILY_NOTICE_ID} />
                    <AllianceSource event={event} />
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm">
                <Link href={alliancesHref} className="text-blue underline underline-offset-2">
                  Voir dans la frise des alliances<span aria-hidden="true"> →</span>
                </Link>
              </p>
            </section>
          ) : null}
        </div>

        <section aria-labelledby="by-party-title" className="rounded-xl border border-line p-4">
          <h2 id="by-party-title" className="mb-1 font-display text-[19px] font-bold">
            Par parti des parrains
          </h2>
          <p className="mb-3 text-sm text-mute">
            Nuance attribuée par le ministère de l&apos;Intérieur lors de l&apos;élection d&apos;origine de chaque élu
            (2017 à 2021). Regroupement par parti et couleurs : {POLITICAL_FAMILY_NOTICE}.
          </p>
          {total > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {byParty.map(({ party, family, count }) => (
                <li key={party}>
                  <p className="flex items-baseline justify-between gap-3 text-sm">
                    <span>{party}</span>
                    <span className="shrink-0 tabular-nums">
                      <strong>{numberFr.format(count)}</strong> <span className="text-mute">· {share(count)}</span>
                    </span>
                  </p>
                  <ShareBar share={ratio(count)} axisMax={partyAxis} color={familyColor(family)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mute">Aucune présentation enregistrée pour ce candidat.</p>
          )}
          {total > 0 ? (
            <div className="mt-5 border-t border-line pt-4">
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span>{NO_NUANCE_LABEL}</span>
                <span className="shrink-0 tabular-nums">
                  <strong>{numberFr.format(noNuance.count)}</strong>{" "}
                  <span className="text-mute">· {share(noNuance.count)}</span>
                </span>
              </p>
              <ShareBar share={ratio(noNuance.count)} axisMax={FULL_AXIS} color="var(--faint)" />
              <ul className="mt-1.5 flex flex-col gap-0.5 border-l-2 border-line pl-3 text-[13px] text-mute">
                {noNuance.parts.map(({ part, count }) => (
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
                      {numberFr.format(count)} · {share(count)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {nuanceSources.length > 0 ? (
            <div className="mt-4 text-[13px] text-mute">
              <p>Sources (candidatures officielles, ministère de l&apos;Intérieur, data.gouv.fr) :</p>
              <ul className="mt-1 flex flex-col gap-0.5">
                {nuanceSources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                      {source.election}
                      <span className="sr-only"> (nouvel onglet)</span>
                    </a>
                    , fichier <span className="break-all">{new URL(source.url).pathname.split("/").at(-1)}</span> mis à
                    jour le {formatPublishedAt(source.publishedAt)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>

      <section aria-labelledby="map-title" className="mb-8 rounded-xl border border-line p-4">
        <h2 id="map-title" className="mb-3 font-display text-[19px] font-bold">
          Par département
        </h2>
        <EndorsementMap
          electionSlug={election.slug}
          candidateSlug={row.candidate.slug}
          candidateName={row.candidate.fullName}
          departments={DEPARTMENT_CODES.map(groupOf)}
          overseas={OVERSEAS_DEPARTMENT_CODES.map(groupOf)}
          offMap={offMap}
          cap={cap}
          attribution={mapAttribution()}
          search={
            <EndorsementListSearch
              action={basePath}
              q={query.q}
              sort={query.sort !== DEFAULT_LIST_SORT ? query.sort : null}
              order={query.order !== DEFAULT_LIST_ORDER ? query.order : null}
              clearHref={listHref(basePath, { ...query, q: "", page: 1 })}
              maxLength={SEARCH_MAX_LENGTH}
              resultCount={resultCount}
            />
          }
        />
        {total > 0 ? (
          <EndorsementExport
            baseHref={exportHref(election.slug, row.candidate.slug, query)}
            total={resultCount}
            q={query.q}
            regions={exportRegions}
            departments={exportDepartments}
          />
        ) : null}
      </section>

      <section aria-labelledby="list-title">
        <h2 id="list-title" className="mb-1 font-display text-[22px] font-bold">
          Liste des élus
        </h2>
        {total > 0 ? (
          <>
            <p role="status" className="mb-3 text-sm text-mute">
              {query.q !== "" ? (
                <>
                  {numberFr.format(resultCount)} résultat{resultCount > 1 ? "s" : ""} pour « {query.q} » sur{" "}
                  {numberFr.format(total)} élus
                  {resultCount > 0 ? (
                    <>
                      {" "}
                      ; {numberFr.format(firstLine)} à {numberFr.format(lastLine)}
                    </>
                  ) : null}
                  .
                </>
              ) : (
                <>
                  {numberFr.format(firstLine)} à {numberFr.format(lastLine)} sur {numberFr.format(total)}.
                </>
              )}
            </p>
            {items.length > 0 ? (
              <table className="w-full border-collapse text-sm">
                <thead className="max-md:sr-only">
                  <tr className="border-b border-line text-left text-[13px] text-mute">
                    {(
                      [
                        ["nom", "Nom et prénom"],
                        ["mandat", "Mandat"],
                        ["parti", "Parti"],
                        ["departement", "Département"],
                      ] as const
                    ).map(([key, label]) => (
                      <th key={key} scope="col" aria-sort={ariaSort(key)} className="py-2 pr-3 font-semibold">
                        <Link
                          href={sortHref(key)}
                          scroll={false}
                          className="inline-flex items-center gap-1 hover:text-ink"
                        >
                          {label}
                          <span aria-hidden="true" className={query.sort === key ? "text-ink" : "opacity-40"}>
                            {query.sort === key && query.order === "desc" ? "↓" : "↑"}
                          </span>
                          {/* L'état du tri est annoncé par aria-sort sur l'en-tête */}
                          <span className="sr-only">{query.sort === key ? "(inverser le tri)" : "(trier)"}</span>
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((e) => (
                    <tr key={e.id} className="border-b border-line align-top max-md:grid max-md:gap-0.5 max-md:py-3">
                      <td className="font-semibold md:py-2 md:pr-3">{e.officialName}</td>
                      <td className="md:py-2 md:pr-3">{e.role}</td>
                      <td className="md:py-2 md:pr-3">
                        <span className="text-mute md:hidden">Parti : </span>
                        {e.nuanceLabel}
                      </td>
                      <td className="md:py-2 md:pr-3 md:whitespace-nowrap">
                        <span className="text-mute md:hidden">Département : </span>
                        {e.departmentLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}

            {pageCount > 1 ? (
              <nav
                aria-label="Pages de la liste"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                {page > 1 ? (
                  <Link
                    href={pageHref(page - 1)}
                    className="rounded-full border border-line px-4 py-2 hover:border-ink"
                  >
                    <span aria-hidden="true">← </span>Précédente
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-mute">
                  Page {page} sur {pageCount}
                </span>
                {page < pageCount ? (
                  <Link
                    href={pageHref(page + 1)}
                    className="rounded-full border border-line px-4 py-2 hover:border-ink"
                  >
                    Suivante<span aria-hidden="true"> →</span>
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </>
        ) : (
          <p className="rounded-xl border border-line p-4 text-sm text-mute">
            Aucune présentation enregistrée dans l&apos;Observatoire pour ce candidat.
          </p>
        )}
      </section>
    </>
  );
}
