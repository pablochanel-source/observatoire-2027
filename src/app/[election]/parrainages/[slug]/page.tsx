import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EndorsementCard } from "@/components/endorsement-card";
import { EndorsementMap, type MapGroup } from "@/components/endorsement-map";
import { EndorsementRulesList } from "@/components/endorsement-rules-list";
import { FULL_AXIS, ShareBar, formatShare, shareAxis } from "@/components/share-axis";
import { DEPARTMENT_CONTOURS } from "@/lib/department-contours";
import { DEPARTMENT_CODES, GROUPS_WITHOUT_CODE, OVERSEAS_DEPARTMENT_CODES, departmentLabel, departmentRank } from "@/lib/departments";
import { electionName, formatPublishedAt, getElectionBySlug } from "@/lib/election";
import { ENDORSEMENT_RULES } from "@/lib/endorsement-rules";
import { COMMUNE_POSITIONS_SOURCE, OPENFREEMAP_SOURCE } from "@/lib/map-sources";
import {
  ENDORSEMENTS_PAGE_SIZE,
  endorsementStatus,
  getCandidateEndorsementPage,
} from "@/lib/endorsements";
import { NO_NUANCE_LABEL, NO_NUANCE_PARTS } from "@/lib/endorser-nuances";
import { POLITICAL_FAMILY_NOTICE, familyColor } from "@/lib/political-families";

type Props = {
  params: Promise<{ election: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const FAMILY_NOTICE_ID = "family-notice";

/** Groupes toujours listés hors carte, même à 0 (choix 6 du 11/12/2026) : collectivités sans contour, puis groupes sans code. */
const OFF_MAP_GROUPS: readonly string[] = ["975", "977", "978", "986", "987", "988", ...GROUPS_WITHOUT_CODE.map(([group]) => group)];

function sourceDate(isoDate: string): string {
  return formatPublishedAt(new Date(`${isoDate}T12:00:00Z`));
}

const numberFr = new Intl.NumberFormat("fr-FR");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: electionSlug, slug } = await params;
  const election = await getElectionBySlug(electionSlug);
  if (!election) return {};
  const data = await getCandidateEndorsementPage(election.id, slug, undefined);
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

  const data = await getCandidateEndorsementPage(election.id, slug, (await searchParams).page);
  if (!data) {
    notFound();
  }

  const { publication, row, byParty, noNuance, nuanceSources, countsByGroup, page, pageCount, items } = data;
  const total = row.quota.total;
  const share = (count: number) => formatShare(count, total);
  // Barres de parti : axe de 0 au premier palier rond au-dessus de la plus grande part ; barre grise : axe de 0 à 100 % ;
  // aucune graduation affichée (décisions du 10/12/2026 et du 11/12/2026, src/components/share-axis.tsx).
  const ratio = (count: number) => (total > 0 ? count / total : 0);
  const partyAxis = shareAxis(Math.max(0, ...byParty.map((p) => ratio(p.count))));
  const basePath = `/${election.slug}/parrainages/${row.candidate.slug}`;
  const firstLine = (page - 1) * ENDORSEMENTS_PAGE_SIZE + 1;
  const lastLine = firstLine + items.length - 1;
  const pageHref = (n: number) => (n === 1 ? basePath : `${basePath}?page=${n}`);
  const cap = ENDORSEMENT_RULES.maxRetainedPerGroup;
  const groupOf = (code: string): MapGroup => ({ code, label: departmentLabel(code), count: countsByGroup.get(code) ?? 0 });
  const mapped = new Set(DEPARTMENT_CODES);
  // Tout groupe sans contour est listé hors carte : aucune présentation ne disparaît de la carte.
  const offMap = [...new Set([...OFF_MAP_GROUPS, ...[...countsByGroup.keys()].filter((group) => !mapped.has(group))])]
    .sort((a, b) => departmentRank(a) - departmentRank(b))
    .map(groupOf);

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
        <p className="mb-6 text-sm text-mute">Aucune publication du Conseil constitutionnel enregistrée pour cette élection.</p>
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
        </div>

        <section aria-labelledby="by-party-title" className="rounded-xl border border-line p-4">
          <h2 id="by-party-title" className="mb-1 font-display text-[19px] font-bold">
            Par parti des parrains
          </h2>
          <p className="mb-3 text-sm text-mute">
            Nuance attribuée par le ministère de l&apos;Intérieur lors de l&apos;élection d&apos;origine de chaque élu (2017 à
            2021). Regroupement par parti et couleurs : {POLITICAL_FAMILY_NOTICE}.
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
                  <li key={part} className="flex items-baseline justify-between gap-3">
                    <span>{NO_NUANCE_PARTS[part]}</span>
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
                    , fichier <span className="break-all">{new URL(source.url).pathname.split("/").at(-1)}</span> mis à jour le{" "}
                    {formatPublishedAt(source.publishedAt)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>

      <section aria-labelledby="map-title" className="mb-8 rounded-xl border border-line p-4">
        <h2 id="map-title" className="mb-1 font-display text-[19px] font-bold">
          Par département
        </h2>
        <p className="mb-3 text-sm text-mute">
          Présentations publiées pour {row.candidate.fullName} dans chaque département ; au-delà de {cap}, elles ne comptent
          pas pour les {ENDORSEMENT_RULES.minEndorsements}. Cliquez sur un département pour voir ses communes et ses parrains.
        </p>
        <EndorsementMap
          electionSlug={election.slug}
          candidateSlug={row.candidate.slug}
          candidateName={row.candidate.fullName}
          departments={DEPARTMENT_CODES.map(groupOf)}
          overseas={OVERSEAS_DEPARTMENT_CODES.map(groupOf)}
          offMap={offMap}
          cap={cap}
          footer={
            <div className="flex flex-col gap-2 text-xs text-mute">
              <p>
                Épingle : une par commune ayant au moins un parrain, avec le nombre d&apos;élus s&apos;il y en a plusieurs ;
                couleur de la famille du parti ({POLITICAL_FAMILY_NOTICE}), gris si sans nuance officielle, nuance
                « Divers » ou partis de familles différentes. Élus sans commune (parlementaires, conseillers départementaux
                et régionaux…) : dans le panneau, sans épingle.
              </p>
              <p>
                Fond de carte :{" "}
                <a href={OPENFREEMAP_SOURCE.url} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                  {OPENFREEMAP_SOURCE.label}
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
                , style {OPENFREEMAP_SOURCE.styleLabels.light} en thème clair et {OPENFREEMAP_SOURCE.styleLabels.dark} en thème
                sombre ;{" "}
                <a href={OPENFREEMAP_SOURCE.dataUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                  {OPENFREEMAP_SOURCE.dataLabel}
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>{" "}
                <a href={OPENFREEMAP_SOURCE.osmUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                  {OPENFREEMAP_SOURCE.osmLabel}
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
                . Contours
                des départements :{" "}
                <a href={DEPARTMENT_CONTOURS.url} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                  {DEPARTMENT_CONTOURS.label}
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
                , édition du {sourceDate(DEPARTMENT_CONTOURS.edition)}, {DEPARTMENT_CONTOURS.license}, simplifiés. Position
                des communes :{" "}
                <a href={COMMUNE_POSITIONS_SOURCE.url} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                  {COMMUNE_POSITIONS_SOURCE.label}
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
                , édition du {sourceDate(COMMUNE_POSITIONS_SOURCE.edition)}, {COMMUNE_POSITIONS_SOURCE.license}.
              </p>
            </div>
          }
        />
      </section>

      <section aria-labelledby="list-title">
        <h2 id="list-title" className="mb-1 font-display text-[22px] font-bold">
          Liste des élus
        </h2>
        {items.length > 0 ? (
          <>
            <p className="mb-3 text-sm text-mute">
              {numberFr.format(firstLine)} à {numberFr.format(lastLine)} sur {numberFr.format(total)}, par département puis
              par nom.
            </p>
            <table className="w-full border-collapse text-sm">
              <thead className="max-md:sr-only">
                <tr className="border-b border-line text-left text-[13px] text-mute">
                  <th scope="col" className="py-2 pr-3 font-semibold">Nom et prénom</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">Mandat</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">Nuance</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">Circonscription ou commune</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">Département</th>
                  <th scope="col" className="py-2 font-semibold">Publié le</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id} className="border-b border-line align-top max-md:grid max-md:gap-0.5 max-md:py-3">
                    <td className="font-semibold md:py-2 md:pr-3">{e.officialName}</td>
                    <td className="md:py-2 md:pr-3">{e.role}</td>
                    <td className="md:py-2 md:pr-3">
                      <span className="text-mute md:hidden">Nuance : </span>
                      {e.nuance ? `${e.nuance.party}, ${e.nuance.election}` : NO_NUANCE_LABEL}
                    </td>
                    <td className="md:py-2 md:pr-3">
                      <span className="text-mute md:hidden">Circonscription : </span>
                      {e.constituency ?? (
                        <>
                          <span aria-hidden="true">—</span>
                          <span className="sr-only">non applicable</span>
                        </>
                      )}
                    </td>
                    <td className="md:py-2 md:pr-3">
                      <span className="text-mute md:hidden">Département : </span>
                      {e.departmentLabel}
                    </td>
                    <td className="text-mute md:py-2 md:whitespace-nowrap">
                      <span className="md:hidden">Publié le </span>
                      {formatPublishedAt(e.publishedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {pageCount > 1 ? (
              <nav aria-label="Pages de la liste" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} className="rounded-full border border-line px-4 py-2 hover:border-ink">
                    <span aria-hidden="true">← </span>Précédente
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-mute">
                  Page {page} sur {pageCount}
                </span>
                {page < pageCount ? (
                  <Link href={pageHref(page + 1)} className="rounded-full border border-line px-4 py-2 hover:border-ink">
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
