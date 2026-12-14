"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { initials } from "@/components/candidate-photo";

type Props = {
  /** Nom du candidat, du parti ou de la personnalité : texte alternatif de la photo et infobulle */
  name: string;
  /** Texte sous la photo : parti du candidat, ou nom du parti ou de la personnalité */
  caption: string;
  /** Couleur de la famille politique (valeur CSS) ; null : anneau neutre */
  color: string | null;
  photoUrl: string | null;
  /** Fiche du candidat (photo cliquable) ; null pour un parti ou une personnalité */
  href: string | null;
  /** id de l'élément qui porte la mention « Classement indicatif de l'Observatoire » (anneau de couleur) */
  familyNoticeId: string;
};

/**
 * Acteur d'une alliance (décisions de Pablo du 14/12/2026) : photo ronde de 72 px cerclée de la couleur de sa famille,
 * cliquable vers la fiche du candidat, parti dessous ; le crédit de la photo est sur la page « Sources et crédits ».
 * Sans photo, ou si elle ne charge pas : initiales.
 */
export function AllianceActor({ name, caption, color, photoUrl, href, familyNoticeId }: Props) {
  const [failed, setFailed] = useState(false);
  const ring = { boxShadow: `0 0 0 3px ${color ?? "var(--line)"}` };
  const picture =
    photoUrl !== null && !failed ? (
      <Image
        src={photoUrl}
        alt={href ? "" : name}
        width={72}
        height={72}
        // Miniature Wikimedia servie telle quelle (voir candidate-photo.tsx : l'optimiseur de Next déclenche des 429).
        unoptimized
        onError={() => setFailed(true)}
        className="size-[72px] rounded-full bg-soft object-cover object-[50%_20%]"
        style={ring}
      />
    ) : (
      <span
        aria-hidden={href ? true : undefined}
        role={href ? undefined : "img"}
        aria-label={href ? undefined : name}
        className="flex size-[72px] items-center justify-center rounded-full bg-soft font-display text-xl font-bold text-mute"
        style={ring}
      >
        {initials(name)}
      </span>
    );

  return (
    <figure className="flex w-[140px] flex-none flex-col items-center text-center">
      {href ? (
        <Link
          href={href}
          title={name}
          className="rounded-full transition-transform duration-150 ease-out hover:scale-[1.04] active:scale-[0.97]"
        >
          {picture}
          <span className="sr-only">Fiche de {name}</span>
        </Link>
      ) : (
        <span title={name}>{picture}</span>
      )}
      <figcaption
        className="mt-2.5 text-[13px] font-semibold leading-tight text-mute"
        aria-describedby={color ? familyNoticeId : undefined}
      >
        {caption}
      </figcaption>
    </figure>
  );
}
