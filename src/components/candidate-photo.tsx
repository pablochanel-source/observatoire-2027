"use client";

import Image from "next/image";
import { useState } from "react";

/** Initiales du premier et du dernier mot (« Nicolas DUPONT-AIGNAN » → « ND », « Les Républicains » → « LR »). */
export function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.charAt(0) ?? "";
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : "";
  return `${first}${last}`.toLocaleUpperCase("fr-FR");
}

type Props = {
  fullName: string;
  /** Miniature officielle Wikimedia (Candidate.photoUrl), null si pas de photo */
  photoUrl: string | null;
  /** Bloc affiché à droite de la photo (nom, parti, famille) */
  children: React.ReactNode;
  /** « small » : 40 px (cartes de la page Sondages) ; par défaut 64 px */
  size?: "small";
};

/**
 * Photo ronde de 64 px ; s'il n'y a pas de photo ou si elle ne charge pas : initiales dans un cercle. Le crédit (auteur,
 * licence, lien Commons) est sur la page « Sources et crédits » (décision de Pablo du 14/12/2026).
 */
export function CandidatePhotoBlock({ fullName, photoUrl, children, size }: Props) {
  const [failed, setFailed] = useState(false);
  const showPhoto = photoUrl !== null && !failed;

  return (
    <div className="flex items-center gap-3">
      {showPhoto ? (
        <Image
          src={photoUrl}
          alt={`Photo de ${fullName}`}
          width={size === "small" ? 40 : 64}
          height={size === "small" ? 40 : 64}
          // Servie telle quelle par Wikimedia : la miniature standard a déjà la bonne largeur, et l'optimiseur de Next
          // téléchargerait toutes les photos en rafale depuis le serveur, ce que Wikimedia refuse (HTTP 429).
          unoptimized
          onError={() => setFailed(true)}
          className={`${size === "small" ? "size-10" : "size-16"} flex-none rounded-full bg-soft object-cover object-[50%_20%]`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`flex ${size === "small" ? "size-10 text-sm" : "size-16 text-xl"} flex-none items-center justify-center rounded-full bg-soft font-display font-bold text-mute`}
        >
          {initials(fullName)}
        </span>
      )}
      {children}
    </div>
  );
}
