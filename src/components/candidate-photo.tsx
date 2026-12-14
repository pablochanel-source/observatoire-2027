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
  photoCredit: string | null;
  photoLicense: string | null;
  /** Page Wikimedia Commons du fichier */
  photoSourceUrl: string | null;
  /** Bloc affiché à droite de la photo (nom, parti, famille) */
  children: React.ReactNode;
};

/**
 * Photo ronde de 64 px avec son crédit (auteur, licence, lien Commons) dessous ; s'il n'y a pas de photo ou si elle ne
 * charge pas : initiales dans un cercle et aucun crédit (cahier §2 et §4).
 */
export function CandidatePhotoBlock({ fullName, photoUrl, photoCredit, photoLicense, photoSourceUrl, children }: Props) {
  const [failed, setFailed] = useState(false);
  const showPhoto = photoUrl !== null && !failed;

  return (
    <>
      <div className="flex items-center gap-3">
        {showPhoto ? (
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
        ) : (
          <span
            aria-hidden="true"
            className="flex size-16 flex-none items-center justify-center rounded-full bg-soft font-display text-xl font-bold text-mute"
          >
            {initials(fullName)}
          </span>
        )}
        {children}
      </div>

      {showPhoto && photoSourceUrl ? (
        <p className="-mt-1 text-xs text-mute">
          Photo : {photoCredit ?? "auteur non communiqué"}, {photoLicense ?? "licence non communiquée"} (
          <a href={photoSourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
            Wikimedia Commons
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
          )
        </p>
      ) : null}
    </>
  );
}
