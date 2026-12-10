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
import { POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";

type Props = {
  params: Promise<{ election: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const FAMILY_NOTICE_ID = "family-notice";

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

  const { publication, row, byRole, page, pageCount, items } = data;
  const total = row.quota.total;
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

        <section aria-labelledby="by-role-title" className="rounded-xl border border-line p-4">
          <h2 id="by-role-title" className="mb-3 font-display text-[19px] font-bold">
            Par mandat
          </h2>
          {byRole.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {byRole.map(({ role, count }) => (
                <li key={role}>
                  <p className="flex items-baseline justify-between gap-3 text-sm">
                    <span>{role}</span>
                    <strong className="shrink-0 tabular-nums">{numberFr.format(count)}</strong>
                  </p>
                  <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(count / total) * 100}%`, background: "var(--faint)" }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mute">Aucune présentation enregistrée pour ce candidat.</p>
          )}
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
