import Image from "next/image";
import { ENDORSEMENT_RULES } from "@/lib/endorsement-rules";
import type { CandidateEndorsements } from "@/lib/endorsements";
import { FAMILY_STYLES, familyColor } from "@/lib/political-families";

const numberFr = new Intl.NumberFormat("fr-FR");

/** Initiales du prénom et du nom (« Nicolas DUPONT-AIGNAN » → « ND »). */
function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.charAt(0) ?? "";
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : "";
  return `${first}${last}`.toLocaleUpperCase("fr-FR");
}

function Gauge({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const ratio = Math.min(value / goal, 1);
  return (
    <div>
      <p className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-mute">{label}</span>
        <span>
          <strong className="font-display text-[17px] font-bold">{numberFr.format(value)}</strong>
          <span className="text-mute"> / {numberFr.format(goal)}</span>
        </span>
      </p>
      <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-soft">
        <div className="h-full rounded-full" style={{ width: `${ratio * 100}%`, background: color }} />
      </div>
    </div>
  );
}

type Props = {
  row: CandidateEndorsements;
  /** Étiquette de statut : lien vers la décision (élection terminée), texte seul (campagne) ou rien */
  status: { label: string; href: string | null } | null;
  /** id de l'élément qui porte la mention « Classement indicatif de l'Observatoire » */
  familyNoticeId: string;
};

export function EndorsementCard({ row, status, familyNoticeId }: Props) {
  const { candidate, quota } = row;
  const family = candidate.politicalFamily;
  const color = family ? familyColor(family) : "var(--mute)";

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-line border-l-4 p-4" style={{ borderLeftColor: color }}>
      <div className="flex items-center gap-3">
        {candidate.photoUrl ? (
          <Image
            src={candidate.photoUrl}
            alt={`Photo de ${candidate.fullName}`}
            width={64}
            height={64}
            sizes="64px"
            className="size-16 flex-none rounded-full bg-soft object-cover object-[50%_20%]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-16 flex-none items-center justify-center rounded-full font-display text-xl font-bold text-bg"
            style={{ background: color }}
          >
            {initials(candidate.fullName)}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="font-display text-[19px] font-bold leading-tight">{candidate.fullName}</h3>
          {candidate.party ? <p className="text-sm text-mute">{candidate.party}</p> : null}
          {family ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium" aria-describedby={familyNoticeId}>
              <span aria-hidden="true" className="inline-block size-2.5 rounded-full" style={{ background: color }} />
              <span style={{ color }}>{FAMILY_STYLES[family].label}</span>
            </p>
          ) : null}
        </div>
      </div>

      {candidate.photoUrl && candidate.photoSourceUrl ? (
        <p className="-mt-1 text-xs text-mute">
          Photo : {candidate.photoCredit ?? "auteur non communiqué"}, {candidate.photoLicense ?? "licence non communiquée"}{" "}
          (
          <a href={candidate.photoSourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
            Wikimedia Commons
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
          )
        </p>
      ) : null}

      {status ? (
        <p className="text-sm font-semibold">
          <span aria-hidden="true">✓ </span>
          {status.href ? (
            <a href={status.href} target="_blank" rel="noopener noreferrer" className="text-ink underline">
              {status.label}
              <span className="sr-only"> (décision, nouvel onglet)</span>
            </a>
          ) : (
            status.label
          )}
        </p>
      ) : null}

      <div className="flex flex-col gap-2.5">
        <Gauge
          label="Présentations retenues"
          value={quota.retained}
          goal={ENDORSEMENT_RULES.minEndorsements}
          color={color}
        />
        <Gauge
          label="Départements ou collectivités"
          value={quota.groups}
          goal={ENDORSEMENT_RULES.minGroups}
          color={color}
        />
        <p className="text-sm text-mute">
          {numberFr.format(quota.total)} présentations publiées ;{" "}
          {quota.cappedGroups === 0
            ? `aucun département au-delà de ${ENDORSEMENT_RULES.maxRetainedPerGroup}`
            : `${numberFr.format(quota.cappedGroups)} département${quota.cappedGroups > 1 ? "s" : ""} au-delà de ${ENDORSEMENT_RULES.maxRetainedPerGroup}, ${numberFr.format(quota.overCap)} présentation${quota.overCap > 1 ? "s" : ""} non retenue${quota.overCap > 1 ? "s" : ""}`}
          .
        </p>
      </div>
    </li>
  );
}
