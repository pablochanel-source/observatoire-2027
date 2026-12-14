import { AllianceStatus, DatePrecision } from "@/generated/prisma/client";
import { AllianceActor } from "@/components/alliance-actor";
import { formatElectionDate, formatPublishedAt } from "@/lib/election";
import {
  ALLIANCE_STATUS_LABELS,
  ALLIANCE_TYPE_LABELS,
  allianceVerb,
  type AllianceActorView,
  type AllianceEventView,
} from "@/lib/alliances";
import { familyColor } from "@/lib/political-families";

/** Date d'un événement (@db.Date), jour complet. */
export function eventDateLabel(date: Date): string {
  return formatElectionDate(date, DatePrecision.JOUR);
}

/** Ancre d'un événement dans la frise (lien depuis l'historique et la page candidat). */
export function allianceAnchor(id: string): string {
  return `evenement-${id}`;
}

const STATUS_CLASSES: Readonly<Record<AllianceStatus, string>> = {
  [AllianceStatus.ANNONCE]: "border-line text-mute",
  [AllianceStatus.CONFIRME]: "border-ink text-ink",
  [AllianceStatus.DEMENTI]: "border-red text-red",
};

export function AllianceStatusBadge({ status }: { status: AllianceStatus }) {
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold ${STATUS_CLASSES[status]}`}>
      {ALLIANCE_STATUS_LABELS[status]}
    </span>
  );
}

function ActorColumn({ actors, familyNoticeId }: { actors: AllianceActorView[]; familyNoticeId: string }) {
  return (
    <div className="flex flex-col items-center gap-4">
      {actors.map((actor) => (
        <AllianceActor
          key={`${actor.role}-${actor.name}`}
          name={actor.name}
          color={actor.candidate?.politicalFamily ? familyColor(actor.candidate.politicalFamily) : null}
          photoUrl={actor.candidate?.photoUrl ?? null}
          photoCredit={actor.candidate?.photoCredit ?? null}
          photoLicense={actor.candidate?.photoLicense ?? null}
          photoSourceUrl={actor.candidate?.photoSourceUrl ?? null}
          familyNoticeId={familyNoticeId}
        />
      ))}
    </div>
  );
}

/**
 * Schéma d'un événement : photos des émetteurs, flèche portant le verbe (« soutient »), photos des bénéficiaires.
 * Sans bénéficiaire (retrait sans consigne), le verbe suit la photo sans flèche. Démenti : flèche en pointillés, atténuée.
 * La phrase complète est donnée aux lecteurs d'écran ; le schéma lui-même est décoratif pour eux, sauf les crédits.
 */
export function AllianceDiagram({ event, familyNoticeId }: { event: AllianceEventView; familyNoticeId: string }) {
  const denied = event.status === AllianceStatus.DEMENTI;
  const sentence = `${event.emitters.map((a) => a.name).join(", ")} ${allianceVerb(event)}${
    event.beneficiaries.length > 0 ? ` ${event.beneficiaries.map((a) => a.name).join(", ")}` : ""
  }`;
  return (
    <div className={denied ? "opacity-60" : undefined}>
      <p className="sr-only">{sentence}</p>
      <div className="flex items-start justify-center gap-2">
        <ActorColumn actors={event.emitters} familyNoticeId={familyNoticeId} />
        <div
          aria-hidden="true"
          className={`flex flex-col items-center pt-3.5 ${
            event.beneficiaries.length > 0 ? "min-w-[90px] max-w-[260px] flex-1" : "self-center pt-0"
          }`}
        >
          <span className="mb-1 text-center text-[13px] font-semibold uppercase tracking-wide text-ink">
            {allianceVerb(event)}
          </span>
          {event.beneficiaries.length > 0 ? (
            <svg viewBox="0 0 100 16" preserveAspectRatio="none" className="h-4 w-full overflow-visible text-ink">
              <line
                x1="0"
                y1="8"
                x2="92"
                y2="8"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray={denied ? "6 5" : undefined}
                vectorEffect="non-scaling-stroke"
              />
              <path d="M88 1 L100 8 L88 15 Z" fill="currentColor" />
            </svg>
          ) : null}
        </div>
        {event.beneficiaries.length > 0 ? (
          <ActorColumn actors={event.beneficiaries} familyNoticeId={familyNoticeId} />
        ) : null}
      </div>
    </div>
  );
}

/** Lien vers la source, avec sa date de publication. */
export function AllianceSource({ event }: { event: Pick<AllianceEventView, "sourceUrl" | "publishedAt"> }) {
  return (
    <p className="text-[13px] text-mute">
      Source :{" "}
      <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue underline">
        {new URL(event.sourceUrl).hostname}
        <span className="sr-only"> (nouvel onglet)</span>
      </a>
      , publiée le {formatPublishedAt(event.publishedAt)}
    </p>
  );
}

type Props = {
  events: AllianceEventView[];
  /** id de l'élément qui porte la mention « Classement indicatif de l'Observatoire » */
  familyNoticeId: string;
};

/**
 * Frise chronologique (cahier §2) : événements groupés par date, du plus récent au plus ancien ; chaque ligne est un
 * statut sourcé, reliée à la ligne qu'elle complète (confirmation, démenti) par un lien d'ancre.
 */
export function AllianceTimeline({ events, familyNoticeId }: Props) {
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
              <li
                key={event.id}
                id={allianceAnchor(event.id)}
                className="scroll-mt-4 rounded-xl border border-line p-4 target:border-blue"
              >
                <p className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-soft px-2 py-0.5 text-xs font-semibold">
                    {ALLIANCE_TYPE_LABELS[event.type]}
                  </span>
                  <AllianceStatusBadge status={event.status} />
                </p>
                <AllianceDiagram event={event} familyNoticeId={familyNoticeId} />
                {event.summary ? <p className="mt-3 text-center text-sm text-mute">{event.summary}</p> : null}
                {event.previous ? (
                  <p className="mt-2 text-[13px]">
                    Fait suite à{" "}
                    <a href={`#${allianceAnchor(event.previous.id)}`} className="text-blue underline">
                      l&apos;événement du {eventDateLabel(event.previous.eventDate)} (
                      {ALLIANCE_STATUS_LABELS[event.previous.status].toLocaleLowerCase("fr-FR")})
                    </a>
                  </p>
                ) : null}
                {event.next.map((next) => (
                  <p key={next.id} className="mt-2 text-[13px]">
                    Mise à jour :{" "}
                    <a href={`#${allianceAnchor(next.id)}`} className="text-blue underline">
                      {ALLIANCE_STATUS_LABELS[next.status].toLocaleLowerCase("fr-FR")} le{" "}
                      {eventDateLabel(next.eventDate)}
                    </a>
                  </p>
                ))}
                <div className="mt-2">
                  <AllianceSource event={event} />
                </div>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
