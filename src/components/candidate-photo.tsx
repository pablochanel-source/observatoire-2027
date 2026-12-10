"use client";

import Image from "next/image";
import { useState } from "react";

/** Initiales du prénom et du nom (« Nicolas DUPONT-AIGNAN » → « ND »). */
function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.charAt(0) ?? "";
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : "";
  return `${first}${last}`.toLocaleUpperCase("fr-FR");
}

type Props = {
  fullName: string;
  /** Miniature officielle Wikimedia (Candidate.photoUrl), null si pas de photo */
  photoUrl: string | null;
  /** Couleur du cercle des initiales */
  color: string;
};

/** Photo ronde de 64 px ; initiales dans un cercle s'il n'y a pas de photo ou si elle ne charge pas (cahier §4). */
export function CandidatePhoto({ fullName, photoUrl, color }: Props) {
  const [failed, setFailed] = useState(false);

  if (photoUrl && !failed) {
    return (
      <Image
        src={photoUrl}
        alt={`Photo de ${fullName}`}
        width={64}
        height={64}
        // Servie telle quelle par Wikimedia : la miniature standard a déjà la bonne largeur, et l'optimiseur de Next
        // téléchargerait toutes les photos en rafale depuis le serveur, ce que Wikimedia refuse (HTTP 429).
        unoptimized
        onError={() => setFailed(true)}
        className="size-16 flex-none rounded-full bg-soft object-cover object-[50%_20%]"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-16 flex-none items-center justify-center rounded-full font-display text-xl font-bold text-bg"
      style={{ background: color }}
    >
      {initials(fullName)}
    </span>
  );
}
