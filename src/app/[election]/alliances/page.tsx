import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AllianceTimeline } from "@/components/alliance-timeline";
import { electionName, getElectionBySlug } from "@/lib/election";
import { ALLIANCE_CANDIDATE_PARAM, getAllianceCandidates, getAllianceEvents } from "@/lib/alliances";
import { POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";

type Props = {
  params: Promise<{ election: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const FAMILY_NOTICE_ID = "family-notice";

const CHIP =
  "rounded-full border px-3 py-1.5 text-sm font-medium no-underline transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97]";
const ON = "border-ink bg-ink text-bg";
const OFF = "border-line text-ink hover:border-ink";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return {
    title: election ? `Alliances et ralliements · ${electionName(election)} · Observatoire Électoral` : undefined,
  };
}

export default async function AlliancesPage({ params, searchParams }: Props) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  if (!election) {
    notFound();
  }

  const candidates = await getAllianceCandidates(election.id);
  const requested = (await searchParams)[ALLIANCE_CANDIDATE_PARAM];
  // Filtre par candidat : un seul slug ; valeur inconnue ou multiple = aucun filtre.
  const selected = typeof requested === "string" ? (candidates.find((c) => c.slug === requested) ?? null) : null;
  const events = await getAllianceEvents(election.id, selected?.slug);
  const basePath = `/${election.slug}/alliances`;

  return (
    <>
      <h1 className="mb-1 font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">
        Alliances et ralliements
      </h1>
      <p className="mb-6 max-w-[70ch] text-sm text-mute">
        Soutiens, fusions, accords, retraits de candidature et désistements entre partis ou candidats. Chaque événement
        est enregistré avec sa source ; une confirmation ou un démenti s&apos;ajoute comme un nouvel événement, sans
        effacer le précédent.
      </p>

      {events.length > 0 || selected !== null ? (
        <section aria-labelledby="timeline-title">
          <h2 id="timeline-title" className="mb-1 font-display text-[22px] font-bold">
            Frise chronologique
          </h2>
          <p id={FAMILY_NOTICE_ID} className="mb-4 text-sm text-mute">
            Couleurs des candidats : {POLITICAL_FAMILY_NOTICE}.
          </p>
          {candidates.length > 0 ? (
            <nav aria-label="Filtrer par candidat" className="mb-4 flex flex-wrap gap-2">
              <Link
                href={basePath}
                aria-current={selected === null ? "page" : undefined}
                className={`${CHIP} ${selected === null ? ON : OFF}`}
              >
                Tous
              </Link>
              {candidates.map((candidate) => {
                const on = selected?.slug === candidate.slug;
                return (
                  <Link
                    key={candidate.slug}
                    href={`${basePath}?${ALLIANCE_CANDIDATE_PARAM}=${candidate.slug}`}
                    aria-current={on ? "page" : undefined}
                    className={`${CHIP} ${on ? ON : OFF}`}
                    scroll={false}
                  >
                    {candidate.fullName}
                  </Link>
                );
              })}
            </nav>
          ) : null}
          <p role="status" className="mb-6 text-sm text-mute">
            {events.length} événement{events.length > 1 ? "s" : ""}
            {selected ? ` concernant ${selected.fullName}` : ""}
          </p>
          <AllianceTimeline events={events} familyNoticeId={FAMILY_NOTICE_ID} />
        </section>
      ) : (
        <p className="rounded-xl border border-line p-4 text-sm text-mute">
          Aucun événement sourcé enregistré dans l&apos;Observatoire pour cette élection.
        </p>
      )}
    </>
  );
}
