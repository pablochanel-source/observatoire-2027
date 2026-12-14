"use client";

import Image from "next/image";
import { useState } from "react";
import { initials } from "@/components/candidate-photo";

type Props = {
  name: string;
  /** Couleur de la famille politique (valeur CSS) ; null : parti ou candidat sans famille, anneau neutre */
  color: string | null;
  photoUrl: string | null;
  photoCredit: string | null;
  photoLicense: string | null;
  /** Page Wikimedia Commons du fichier */
  photoSourceUrl: string | null;
  /** id de l'élément qui porte la mention « Classement indicatif de l'Observatoire » (anneau de couleur) */
  familyNoticeId: string;
};

/**
 * Acteur d'une alliance : photo ronde de 72 px cerclée de la couleur de sa famille, nom dessous, crédit de la photo
 * (auteur, licence, lien Commons). Sans photo, ou si elle ne charge pas : initiales et aucun crédit (même règle que
 * src/components/candidate-photo.tsx).
 */
export function AllianceActor({
  name,
  color,
  photoUrl,
  photoCredit,
  photoLicense,
  photoSourceUrl,
  familyNoticeId,
}: Props) {
  const [failed, setFailed] = useState(false);
  const showPhoto = photoUrl !== null && !failed;
  const ring = { boxShadow: `0 0 0 3px ${color ?? "var(--line)"}` };

  return (
    <figure className="flex w-[150px] flex-none flex-col items-center text-center">
      {showPhoto ? (
        <Image
          src={photoUrl}
          alt={`Photo de ${name}`}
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
          aria-hidden="true"
          className="flex size-[72px] items-center justify-center rounded-full bg-soft font-display text-xl font-bold text-mute"
          style={ring}
        >
          {initials(name)}
        </span>
      )}
      <figcaption className="mt-2.5">
        <span
          className="block font-display text-[15px] font-bold leading-tight"
          aria-describedby={color ? familyNoticeId : undefined}
        >
          {name}
        </span>
        {showPhoto && photoSourceUrl ? (
          <span className="mt-1 block text-[11px] leading-snug text-mute">
            Photo : {photoCredit ?? "auteur non communiqué"}, {photoLicense ?? "licence non communiquée"} (
            <a href={photoSourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
              Commons
              <span className="sr-only"> (nouvel onglet)</span>
            </a>
            )
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
