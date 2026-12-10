import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EndorsementCard } from "@/components/endorsement-card";
import { InfoDot } from "@/components/info-dot";
import { CandidateStatus, ElectionStatus } from "@/generated/prisma/client";
import { electionName, formatPublishedAt, getElectionBySlug } from "@/lib/election";
import { ENDORSEMENT_LAW_SOURCE, ENDORSEMENT_RULE_INFOS } from "@/lib/endorsement-rules";
import {
  ENDORSEMENT_SORT_FAMILY_VALUE,
  ENDORSEMENT_SORT_PARAM,
  getEndorsementSummary,
  parseEndorsementSort,
  type CandidateEndorsements,
  type EndorsementSort,
} from "@/lib/endorsements";
import { POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";

type Props = {
  params: Promise<{ election: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const FAMILY_NOTICE_ID = "family-notice";

const numberFr = new Intl.NumberFormat("fr-FR");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return { title: election ? `Parrainages · ${electionName(election)} · Observatoire Électoral` : undefined };
}

/**
 * Élection terminée : « Retenu par le Conseil constitutionnel » pour un candidat de la liste officielle (statut OFFICIEL),
 * avec lien vers la décision (Candidate.sourceUrl). Pendant une campagne : « Qualifié à ce stade » si les trois conditions
 * sont remplies (cahier §2, décision de Pablo du 10/12/2026).
 */
function statusLabel(electionStatus: ElectionStatus, row: CandidateEndorsements) {
  if (electionStatus === ElectionStatus.TERMINEE) {
    return row.candidate.status === CandidateStatus.OFFICIEL
      ? { label: "Retenu par le Conseil constitutionnel", href: row.candidate.sourceUrl }
      : null;
  }
  return row.quota.qualified ? { label: "Qualifié à ce stade", href: null } : null;
}

const SORT_OPTIONS: { sort: EndorsementSort; label: string; query: string }[] = [
  { sort: "PARRAINAGES", label: "Par parrainages", query: "" },
  { sort: "FAMILLE", label: "Par famille politique", query: `?${ENDORSEMENT_SORT_PARAM}=${ENDORSEMENT_SORT_FAMILY_VALUE}` },
];

/** Sélecteur de tri : liens (tri dans l'adresse, partageable), l'option active est annoncée par aria-current. */
function SortSelector({ basePath, current }: { basePath: string; current: EndorsementSort }) {
  return (
    <nav aria-label="Trier les candidats" className="mb-4">
      <ul className="inline-flex flex-wrap gap-1 rounded-xl bg-soft p-1">
        {SORT_OPTIONS.map((option) => {
          const active = option.sort === current;
          return (
            <li key={option.sort}>
              <Link
                href={`${basePath}${option.query}`}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={`block rounded-lg px-3 py-2 text-sm font-medium no-underline transition-colors duration-150 ${
                  active ? "bg-bg text-ink shadow-sm" : "text-mute hover:text-ink"
                }`}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default async function EndorsementsPage({ params, searchParams }: Props) {
  const { election: slug } = await params;
  const sort = parseEndorsementSort((await searchParams)[ENDORSEMENT_SORT_PARAM]);
  const election = await getElectionBySlug(slug);

  if (!election) {
    notFound();
  }

  const summary = await getEndorsementSummary(election.id, sort);
  const hasData = summary.publication !== null || summary.candidatesTotal > 0;

  return (
    <>
      <h1 className="mb-1 font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">Parrainages</h1>
      {summary.publication ? (
        <p className="mb-6 text-sm text-mute">
          Publication du Conseil constitutionnel du {formatPublishedAt(summary.publication.publishedAt)} :{" "}
          {numberFr.format(summary.publication.totalCount)} présentations publiées, dont{" "}
          {numberFr.format(summary.candidatesTotal)} pour les {summary.candidates.length} candidats ci-dessous. Source :{" "}
          <a href={summary.publication.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
            {new URL(summary.publication.sourceUrl).hostname}
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
        </p>
      ) : (
        <p className="mb-6 text-sm text-mute">Aucune publication du Conseil constitutionnel enregistrée pour cette élection.</p>
      )}

      <section aria-labelledby="rules-title" className="mb-8">
        <h2 id="rules-title" className="sr-only">
          Les trois règles des parrainages
        </h2>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3">
          {ENDORSEMENT_RULE_INFOS.map((rule) => (
            <li key={rule.id} className="relative flex items-center justify-between gap-2 rounded-xl bg-soft px-4 py-3">
              <span className="font-display text-[17px] font-bold leading-tight">{rule.title}</span>
              <InfoDot
                label={rule.title}
                sentence={rule.sentence}
                sourceLabel={ENDORSEMENT_LAW_SOURCE.label}
                sourceUrl={ENDORSEMENT_LAW_SOURCE.url}
              />
            </li>
          ))}
        </ul>
      </section>

      {hasData ? (
        <section aria-labelledby="candidates-title">
          <h2 id="candidates-title" className="mb-1 font-display text-[22px] font-bold">
            Candidats
          </h2>
          <p id={FAMILY_NOTICE_ID} className="mb-4 text-sm text-mute">
            Couleurs et familles politiques : {POLITICAL_FAMILY_NOTICE}.
          </p>
          <SortSelector basePath={`/${election.slug}/parrainages`} current={sort} />
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-4">
            {summary.candidates.map((row) => (
              <EndorsementCard
                key={row.candidate.id}
                row={row}
                status={statusLabel(election.status, row)}
                familyNoticeId={FAMILY_NOTICE_ID}
              />
            ))}
          </ul>
        </section>
      ) : (
        <p className="rounded-xl border border-line p-4 text-sm text-mute">
          Aucune présentation enregistrée dans l&apos;Observatoire pour cette élection.
        </p>
      )}
    </>
  );
}
