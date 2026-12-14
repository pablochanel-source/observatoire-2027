import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EndorsementCard } from "@/components/endorsement-card";
import { FamilyFilter } from "@/components/family-filter";
import { SourceLink } from "@/components/source-link";
import { EndorsementRulesList } from "@/components/endorsement-rules-list";
import { electionName, formatPublishedAt, getElectionBySlug } from "@/lib/election";
import { endorsementStatus, getEndorsementSummary } from "@/lib/endorsements";
import {
  FAMILY_FILTER_PARAM,
  POLITICAL_FAMILY_NOTICE,
  parseFamilyFilter,
} from "@/lib/political-families";
import { SOURCE_ANCHORS, sourcesHref } from "@/lib/sources";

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

export default async function EndorsementsPage({ params, searchParams }: Props) {
  const { election: slug } = await params;
  const familyFilter = parseFamilyFilter((await searchParams)[FAMILY_FILTER_PARAM]);
  const election = await getElectionBySlug(slug);

  if (!election) {
    notFound();
  }

  const summary = await getEndorsementSummary(election.id);
  // Filtre appliqué à la liste seulement : les totaux d'en-tête restent ceux de la publication complète.
  const shown =
    familyFilter.length === 0
      ? summary.candidates
      : summary.candidates.filter(
          (row) => row.candidate.politicalFamily !== null && familyFilter.includes(row.candidate.politicalFamily),
        );
  const hasData = summary.publication !== null || summary.candidatesTotal > 0;

  return (
    <>
      <h1 className="mb-1 font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">Parrainages</h1>
      {summary.publication ? (
        <p className="mb-6 text-sm text-mute">
          Publication du Conseil constitutionnel du {formatPublishedAt(summary.publication.publishedAt)} :{" "}
          {numberFr.format(summary.publication.totalCount)} présentations publiées, dont{" "}
          {numberFr.format(summary.candidatesTotal)} pour les {summary.candidates.length} candidats.{" "}
          <span className="inline-flex align-middle">
            <SourceLink
              href={sourcesHref(election.slug, SOURCE_ANCHORS.publication)}
              label="publication des parrainages par le Conseil constitutionnel"
            />
          </span>
        </p>
      ) : (
        <p className="mb-6 text-sm text-mute">Aucune publication du Conseil constitutionnel enregistrée pour cette élection.</p>
      )}

      <EndorsementRulesList />

      {hasData ? (
        <section aria-labelledby="candidates-title">
          <h2 id="candidates-title" className="mb-1 font-display text-[22px] font-bold">
            Candidats
          </h2>
          <p id={FAMILY_NOTICE_ID} className="mb-4 text-sm text-mute">
            Couleurs et familles politiques : {POLITICAL_FAMILY_NOTICE}.
          </p>
          <FamilyFilter basePath={`/${election.slug}/parrainages`} selected={familyFilter} />
          {/* Zone toujours présente pour que les lecteurs d'écran annoncent le nombre affiché quand le filtre change. */}
          <p role="status" className="mb-4 text-sm text-mute empty:hidden">
            {familyFilter.length > 0
              ? `${shown.length} candidat${shown.length > 1 ? "s" : ""} affiché${shown.length > 1 ? "s" : ""} sur ${summary.candidates.length}`
              : null}
          </p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-4">
            {shown.map((row) => (
              <EndorsementCard
                key={row.candidate.id}
                row={row}
                status={endorsementStatus(election.status, row)}
                familyNoticeId={FAMILY_NOTICE_ID}
                detailsHref={`/${election.slug}/parrainages/${row.candidate.slug}`}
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
