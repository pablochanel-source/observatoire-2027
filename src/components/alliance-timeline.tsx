import { AllianceStatus, DatePrecision } from "@/generated/prisma/client";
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

/** Nom d'un acteur, précédé de la couleur de famille pour un candidat (classement indicatif, mention portée par la page). */
function ActorName({ actor, familyNoticeId }: { actor: AllianceActorView; familyNoticeId: string }) {
  const family = actor.candidate?.politicalFamily ?? null;
  return (
    <span
      className="inline-flex items-center gap-1.5 font-semibold"
      aria-describedby={family ? familyNoticeId : undefined}
    >
      {family ? (
        <span
          aria-hidden="true"
          className="inline-block size-2.5 flex-none rounded-full"
          style={{ background: familyColor(family) }}
        />
      ) : null}
      {actor.name}
    </span>
  );
}

function ActorList({ actors, familyNoticeId }: { actors: AllianceActorView[]; familyNoticeId: string }) {
  return (
    <>
      {actors.map((actor, index) => (
        <span key={`${actor.role}-${actor.name}`}>
          {index > 0 ? (index === actors.length - 1 ? " et " : ", ") : null}
          <ActorName actor={actor} familyNoticeId={familyNoticeId} />
        </span>
      ))}
    </>
  );
}

/** Phrase « émetteurs + verbe + bénéficiaires ». */
export function AllianceSentence({ event, familyNoticeId }: { event: AllianceEventView; familyNoticeId: string }) {
  return (
    <p className="leading-relaxed">
      <ActorList actors={event.emitters} familyNoticeId={familyNoticeId} /> {allianceVerb(event)}
      {event.beneficiaries.length > 0 ? (
        <>
          {" "}
          <ActorList actors={event.beneficiaries} familyNoticeId={familyNoticeId} />
        </>
      ) : null}
    </p>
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
          <ul className="flex flex-col gap-3">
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
                <div className={event.status === AllianceStatus.DEMENTI ? "text-mute" : undefined}>
                  <AllianceSentence event={event} familyNoticeId={familyNoticeId} />
                </div>
                {event.summary ? <p className="mt-1 text-sm text-mute">{event.summary}</p> : null}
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
