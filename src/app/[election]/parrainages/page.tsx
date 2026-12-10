import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EndorsementCard } from "@/components/endorsement-card";
import { FamilyFilter } from "@/components/family-filter";
import { EndorsementRulesList } from "@/components/endorsement-rules-list";
import { InfoDot } from "@/components/info-dot";
import { electionName, formatPublishedAt, getElectionBySlug } from "@/lib/election";
import {
  MOBILISATION_METHOD,
  MOBILISATION_MIN_ELIGIBLE,
  MOBILISATION_NO_NUANCE_LABEL,
} from "@/lib/endorser-mobilisation";
import { endorsementStatus, getEndorsementSummary, getEndorserMobilisation } from "@/lib/endorsements";
import {
  FAMILY_FILTER_PARAM,
  POLITICAL_FAMILY_NOTICE,
  parseFamilyFilter,
} from "@/lib/political-families";

type Props = {
  params: Promise<{ election: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const FAMILY_NOTICE_ID = "family-notice";

const numberFr = new Intl.NumberFormat("fr-FR");
const percentFr = new Intl.NumberFormat("fr-FR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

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

  const [summary, mobilisation] = await Promise.all([getEndorsementSummary(election.id), getEndorserMobilisation(election.id)]);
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
          {numberFr.format(summary.candidatesTotal)} pour les {summary.candidates.length} candidats. Source :{" "}
          <a href={summary.publication.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
            {new URL(summary.publication.sourceUrl).hostname}
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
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

      {mobilisation ? (
        <section aria-labelledby="mobilisation-title" className="mt-10">
          <div className="relative mb-1 flex items-center gap-2">
            <h2 id="mobilisation-title" className="font-display text-[22px] font-bold">
              Mobilisation des élus par parti
            </h2>
            <InfoDot label="méthode et limites" sentence={MOBILISATION_METHOD} srPrefix="Méthode" />
          </div>
          <p className="mb-4 max-w-[70ch] text-sm text-mute">
            Part des élus habilités de chaque parti qui ont parrainé un candidat, tous candidats confondus. Taux non
            affiché sous {MOBILISATION_MIN_ELIGIBLE} élus habilités.
          </p>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-mute">
                  <th scope="col" className="px-4 py-2 font-medium">
                    Parti
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Élus habilités
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Parrains
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Taux
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {mobilisation.parties.map((row) => (
                  <tr key={row.party} className="border-b border-line last:border-b-0">
                    <th scope="row" className="px-4 py-2 text-left font-medium">
                      {row.party}
                    </th>
                    <td className="px-4 py-2 text-right">{numberFr.format(row.eligible)}</td>
                    <td className="px-4 py-2 text-right">{numberFr.format(row.endorsers)}</td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {row.rate === null ? "—" : percentFr.format(row.rate)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-soft text-mute">
                  <th scope="row" className="px-4 py-2 text-left font-medium">
                    {MOBILISATION_NO_NUANCE_LABEL}
                    <span className="block text-xs font-normal">maires des communes de moins de 3 500 hab.</span>
                  </th>
                  <td className="px-4 py-2 text-right">{numberFr.format(mobilisation.noNuance.eligible)}</td>
                  <td className="px-4 py-2 text-right">{numberFr.format(mobilisation.noNuance.endorsers)}</td>
                  <td className="px-4 py-2 text-right font-semibold">{percentFr.format(mobilisation.noNuance.rate)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul className="mt-3 space-y-1 text-sm text-mute">
            <li>
              Comptés à part : {numberFr.format(mobilisation.regionalNotFound.eligible)} conseillers régionaux ou membres
              d&apos;une assemblée unique non retrouvés sans ambiguïté dans les candidatures du 1er tour (
              {numberFr.format(mobilisation.regionalNotFound.endorsers)} parrains).
            </li>
            <li>
              {numberFr.format(summary.candidatesTotal - mobilisation.endorsersMatched)} parrainages non rattachés à un élu
              habilité de ce décompte (mandat non couvert, élu non retrouvé ou ambigu).
            </li>
            <li>
              Sources (ministère de l&apos;Intérieur, data.gouv.fr) :
              <ul className="mt-1 space-y-1">
                {mobilisation.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="break-all text-blue underline">
                      {new URL(source.url).pathname.split("/").at(-1)}
                      <span className="sr-only"> (nouvel onglet)</span>
                    </a>
                    , mis à jour le {formatPublishedAt(source.publishedAt)}
                  </li>
                ))}
              </ul>
            </li>
          </ul>
        </section>
      ) : null}
    </>
  );
}
