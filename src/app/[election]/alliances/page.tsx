import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AllianceTimeline } from "@/components/alliance-timeline";
import { InfoDot } from "@/components/info-dot";
import type { AllianceType } from "@/generated/prisma/client";
import { electionName, getElectionBySlug } from "@/lib/election";
import {
  ALLIANCE_CANDIDATE_PARAM,
  ALLIANCE_METHOD_RULE,
  ALLIANCE_TYPE_LABELS,
  ALLIANCE_TYPE_PARAM,
  ALLIANCE_TYPE_SLUGS,
  getAllianceEvents,
  getAllianceFilterChoices,
  parseAllianceType,
} from "@/lib/alliances";
import { POLITICAL_FAMILY_NOTICE } from "@/lib/political-families";
import { sourcesHref } from "@/lib/sources";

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

/** Rangée de filtres à choix unique : liens simples, l'autre filtre est gardé. */
function FilterRow({
  label,
  items,
}: {
  label: string;
  items: { key: string; text: string; href: string; on: boolean }[];
}) {
  return (
    <nav aria-label={label} className="mb-3 flex flex-wrap gap-2">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.on ? "page" : undefined}
          scroll={false}
          className={`${CHIP} ${item.on ? ON : OFF}`}
        >
          {item.text}
        </Link>
      ))}
    </nav>
  );
}

export default async function AlliancesPage({ params, searchParams }: Props) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  if (!election) {
    notFound();
  }

  const query = await searchParams;
  const choices = await getAllianceFilterChoices(election.id);
  // Un seul candidat et un seul type ; valeur inconnue ou multiple = aucun filtre.
  const requested = query[ALLIANCE_CANDIDATE_PARAM];
  const candidate =
    typeof requested === "string" ? (choices.candidates.find((c) => c.slug === requested) ?? null) : null;
  const type = parseAllianceType(query[ALLIANCE_TYPE_PARAM]);
  const events = await getAllianceEvents(election.id, { candidateSlug: candidate?.slug ?? null, type });
  const basePath = `/${election.slug}/alliances`;
  const href = (candidateSlug: string | null, t: AllianceType | null) => {
    const search = new URLSearchParams();
    if (candidateSlug) search.set(ALLIANCE_CANDIDATE_PARAM, candidateSlug);
    if (t) search.set(ALLIANCE_TYPE_PARAM, ALLIANCE_TYPE_SLUGS[t]);
    const value = search.toString();
    return value ? `${basePath}?${value}` : basePath;
  };
  const filtered = candidate !== null || type !== null;

  return (
    <>
      <div className="relative mb-6 flex items-center gap-3">
        <h1 className="font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">
          Alliances et ralliements
        </h1>
        <InfoDot
          label={ALLIANCE_METHOD_RULE.label}
          sentence={ALLIANCE_METHOD_RULE.sentence}
          source={{ label: ALLIANCE_METHOD_RULE.sourceLabel, url: sourcesHref(election.slug) }}
          kind="method"
        />
      </div>

      {events.length > 0 || filtered ? (
        <section aria-labelledby="timeline-title">
          <h2 id="timeline-title" className="sr-only">
            Frise chronologique
          </h2>
          <p id={FAMILY_NOTICE_ID} className="mb-4 text-sm text-mute">
            Couleurs : {POLITICAL_FAMILY_NOTICE}.
          </p>
          {choices.candidates.length > 0 ? (
            <FilterRow
              label="Filtrer par candidat"
              items={[
                { key: "tous", text: "Tous les candidats", href: href(null, type), on: candidate === null },
                ...choices.candidates.map((c) => ({
                  key: c.slug,
                  text: c.fullName,
                  href: href(c.slug, type),
                  on: candidate?.slug === c.slug,
                })),
              ]}
            />
          ) : null}
          {choices.types.length > 0 ? (
            <FilterRow
              label="Filtrer par type"
              items={[
                { key: "tous", text: "Tous les types", href: href(candidate?.slug ?? null, null), on: type === null },
                ...choices.types.map((t) => ({
                  key: t,
                  text: ALLIANCE_TYPE_LABELS[t],
                  href: href(candidate?.slug ?? null, t),
                  on: type === t,
                })),
              ]}
            />
          ) : null}
          <p role="status" className="mb-6 text-sm text-mute">
            {events.length} alliance{events.length > 1 ? "s" : ""}
            {candidate ? ` concernant ${candidate.fullName}` : ""}
          </p>
          <AllianceTimeline events={events} electionSlug={election.slug} familyNoticeId={FAMILY_NOTICE_ID} />
        </section>
      ) : (
        <p className="rounded-xl border border-line p-4 text-sm text-mute">
          Aucune alliance actée et sourcée enregistrée dans l&apos;Observatoire pour cette élection.
        </p>
      )}
    </>
  );
}
