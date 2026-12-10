import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EndorsementCard } from "@/components/endorsement-card";
import { EndorsementRulesList } from "@/components/endorsement-rules-list";
import { electionName, formatPublishedAt, getElectionBySlug } from "@/lib/election";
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

const numberFr = new Intl.NumberFormat("fr-FR");
const percentFr = new Intl.NumberFormat("fr-FR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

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

  const { publication, row, byParty, noNuance, nuanceSources, page, pageCount, items } = data;
  const total = row.quota.total;
  // Part non nulle qui s'arrondirait à 0,0 % : « < 0,1 % » (décision c du 10/12/2026).
  const share = (count: number) => {
    const ratio = total > 0 ? count / total : 0;
    return ratio > 0 && ratio < 0.0005 ? `< ${percentFr.format(0.001)}` : percentFr.format(ratio);
  };
  // Barres de parti relatives au plus grand parti du candidat ; barre grise relative au total (décision du 10/12/2026).
  // Une barre non nulle garde 2 px visibles.
  const largestParty = Math.max(0, ...byParty.map((row) => row.count));
  const width = (count: number, scale: number) => (count > 0 && scale > 0 ? `max(2px, ${(count / scale) * 100}%)` : "0%");
  const basePath = `/${election.slug}/parrainages/${row.candidate.slug}`;
  const firstLine = (page - 1) * ENDORSEMENTS_PAGE_SIZE + 1;
  const lastLine = firstLine + items.length - 1;
  const pageHref = (n: number) => (n === 1 ? basePath : `${basePath}?page=${n}`);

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
                  <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
                    <div className="h-full rounded-full" style={{ width: width(count, largestParty), background: familyColor(family) }} />
                  </div>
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
              <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
                <div className="h-full rounded-full" style={{ width: width(noNuance.count, total), background: "var(--faint)" }} />
              </div>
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
