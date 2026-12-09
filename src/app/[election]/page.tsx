import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VoterLinks } from "@/components/voter-links";
import { DatePrecision, ElectionStatus, ElectionType } from "@/generated/prisma/client";
import {
  daysUntil,
  electionName,
  formatElectionDate,
  formatPublishedAt,
  getElectionBySlug,
} from "@/lib/election";

// Le décompte des jours change chaque jour : rendu à chaque requête.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ election: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return { title: election ? `${electionName(election)} · Observatoire Électoral` : undefined };
}

function countdownLabel(days: number): string {
  if (days > 0) return `J−${days}`;
  if (days === 0) return "Aujourd'hui";
  return "Passé";
}

export default async function ElectionDashboard({ params }: Props) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);

  if (!election) {
    notFound();
  }

  const isMonthOnly = election.datePrecision === DatePrecision.MOIS;
  const round1 = formatElectionDate(election.round1Date, election.datePrecision);
  const round2 = election.round2Date
    ? formatElectionDate(election.round2Date, election.datePrecision)
    : "Non communiqué";

  return (
    <>
      <h1 className="mb-1 font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">
        {electionName(election)}
      </h1>
      <p className="mb-6 text-sm text-mute">
        Source officielle :{" "}
        <a href={election.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
          {new URL(election.sourceUrl).hostname}
        </a>
        , publiée le {formatPublishedAt(election.publishedAt)}
      </p>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
        <section className="rounded-xl border border-line p-4">
          <h2 className="text-sm text-mute">Premier tour</h2>
          <p className="my-1.5 font-display text-[clamp(30px,4vw,40px)] font-extrabold leading-none">
            {isMonthOnly ? round1 : countdownLabel(daysUntil(election.round1Date))}
          </p>
          <p className="text-sm text-mute">{isMonthOnly ? "Dates à confirmer" : round1}</p>
        </section>
        <section className="rounded-xl border border-line p-4">
          <h2 className="text-sm text-mute">Second tour</h2>
          <p className="my-1.5 font-display text-[clamp(22px,3vw,28px)] font-bold leading-tight">{round2}</p>
          {isMonthOnly ? <p className="text-sm text-mute">Dates à confirmer</p> : null}
        </section>
      </div>

      {election.status !== ElectionStatus.TERMINEE ? (
        <>
          <h2 className="mb-3 mt-10 font-display text-[22px] font-bold">Voter</h2>
          <p className="mb-4 text-sm text-mute">
            Liens officiels uniquement, ouverts dans un nouvel onglet.
            {election.type === ElectionType.PRESIDENTIELLE
              ? " Le vote par Internet n'existe pas pour l'élection présidentielle."
              : null}
          </p>
          <VoterLinks />
        </>
      ) : null}
    </>
  );
}
