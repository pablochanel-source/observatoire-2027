import { AllianceActor } from "@/components/alliance-actor";
import { SourceLink } from "@/components/source-link";
import { DatePrecision } from "@/generated/prisma/client";
import { ALLIANCE_TYPE_LABELS, allianceVerb, type AllianceActorView, type AllianceEventView } from "@/lib/alliances";
import { formatElectionDate } from "@/lib/election";
import { familyColor } from "@/lib/political-families";
import { SOURCE_ANCHORS, sourcesHref } from "@/lib/sources";

/** Date d'un événement (@db.Date), jour complet. */
export function eventDateLabel(date: Date): string {
  return formatElectionDate(date, DatePrecision.JOUR);
}

/** Phrase complète « émetteurs + verbe + bénéficiaires » (lecteurs d'écran, page des sources). */
export function allianceSentence(event: Pick<AllianceEventView, "type" | "emitters" | "beneficiaries">): string {
  const names = (actors: AllianceActorView[]) => actors.map((a) => a.name).join(", ");
  const target = event.beneficiaries.length > 0 ? ` ${names(event.beneficiaries)}` : "";
  return `${names(event.emitters)} ${allianceVerb(event)}${target}`;
}

function ActorColumn({
  actors,
  electionSlug,
  familyNoticeId,
}: {
  actors: AllianceActorView[];
  electionSlug: string;
  familyNoticeId: string;
}) {
  return (
    <div className="flex flex-col items-center gap-4">
      {actors.map((actor) => (
        <AllianceActor
          key={`${actor.role}-${actor.name}`}
          name={actor.name}
          caption={actor.caption}
          color={actor.politicalFamily ? familyColor(actor.politicalFamily) : null}
          photoUrl={actor.candidate?.photoUrl ?? null}
          // Fiche du candidat : aujourd'hui sa page de parrainages (décision de Pablo du 14/12/2026, n° 13).
          href={actor.candidate ? `/${electionSlug}/parrainages/${actor.candidate.slug}` : null}
          familyNoticeId={familyNoticeId}
        />
      ))}
    </div>
  );
}

type DiagramProps = { event: AllianceEventView; electionSlug: string; familyNoticeId: string };

/**
 * Schéma d'une alliance : photos des émetteurs, flèche portant le verbe (« soutient »), photos des bénéficiaires ; sans
 * bénéficiaire (retrait sans consigne), le verbe suit la photo, sans flèche. La phrase complète est lue par les lecteurs
 * d'écran.
 */
export function AllianceDiagram({ event, electionSlug, familyNoticeId }: DiagramProps) {
  const hasTarget = event.beneficiaries.length > 0;
  return (
    <div>
      <p className="sr-only">{allianceSentence(event)}</p>
      <div className="flex items-start justify-center gap-2">
        <ActorColumn actors={event.emitters} electionSlug={electionSlug} familyNoticeId={familyNoticeId} />
        <div
          aria-hidden="true"
          className={`flex flex-col items-center ${hasTarget ? "min-w-[90px] max-w-[260px] flex-1 pt-3.5" : "self-center"}`}
        >
          <span className="mb-1 text-center text-[13px] font-semibold uppercase tracking-wide text-ink">
            {allianceVerb(event)}
          </span>
          {hasTarget ? (
            <svg viewBox="0 0 100 16" preserveAspectRatio="none" className="h-4 w-full overflow-visible text-ink">
              <line
                x1="0"
                y1="8"
                x2="92"
                y2="8"
                stroke="currentColor"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
              <path d="M88 1 L100 8 L88 15 Z" fill="currentColor" />
            </svg>
          ) : null}
        </div>
        {hasTarget ? (
          <ActorColumn actors={event.beneficiaries} electionSlug={electionSlug} familyNoticeId={familyNoticeId} />
        ) : null}
      </div>
    </div>
  );
}

/** Citation exacte du politique (décision de Pablo du 14/12/2026, n° 15). */
export function AllianceQuote({ quote }: { quote: string | null }) {
  return quote ? <blockquote className="mt-3 text-center text-sm italic text-ink">« {quote} »</blockquote> : null;
}

/** Icône vers la ligne de la page « Sources et crédits » qui donne la source de l'alliance. */
export function AllianceSourceLink({ event, electionSlug }: { event: AllianceEventView; electionSlug: string }) {
  return (
    <SourceLink href={sourcesHref(electionSlug, SOURCE_ANCHORS.alliance(event.id))} label={allianceSentence(event)} />
  );
}

type Props = {
  events: AllianceEventView[];
  electionSlug: string;
  /** id de l'élément qui porte la mention « Classement indicatif de l'Observatoire » */
  familyNoticeId: string;
};

/**
 * Frise chronologique (cahier §2 ; décisions de Pablo du 14/12/2026) : alliances actées seulement, une carte par
 * alliance, groupées par jour, de la plus ancienne à la plus récente.
 */
export function AllianceTimeline({ events, electionSlug, familyNoticeId }: Props) {
  const byDate = new Map<string, AllianceEventView[]>();
  for (const event of events) {
    const key = event.eventDate.toISOString().slice(0, 10);
    byDate.set(key, [...(byDate.get(key) ?? []), event]);
  }

  return (
    <ol className="border-l-2 border-line pl-5">
      {[...byDate.entries()].map(([key, dayEvents]) => (
        <li key={key} className="relative mb-8 last:mb-0">
          <span
            aria-hidden="true"
            className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-bg bg-ink"
          />
          <h3 className="mb-3 font-display text-[17px] font-bold first-letter:uppercase">
            <time dateTime={key}>{eventDateLabel(dayEvents[0].eventDate)}</time>
          </h3>
          <ul className="grid gap-3 md:grid-cols-2">
            {dayEvents.map((event) => (
              <li key={event.id} className="rounded-xl border border-line p-4">
                <p className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-soft px-2 py-0.5 text-xs font-semibold">
                    {ALLIANCE_TYPE_LABELS[event.type]}
                  </span>
                  <AllianceSourceLink event={event} electionSlug={electionSlug} />
                </p>
                <AllianceDiagram event={event} electionSlug={electionSlug} familyNoticeId={familyNoticeId} />
                <AllianceQuote quote={event.quote} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
