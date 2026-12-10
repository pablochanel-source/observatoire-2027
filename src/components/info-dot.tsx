"use client";

import { useEffect, useId, useRef, useState } from "react";

type Props = {
  /** Nom de la règle, lu par les lecteurs d'écran sur le bouton */
  label: string;
  /** La règle en une phrase simple */
  sentence: string;
  /** Lien vers le texte officiel ; absent pour une note de méthode sans texte de référence en ligne */
  source?: { label: string; url: string };
  /** Début du nom lu par les lecteurs d'écran (« Règle officielle » par défaut) */
  srPrefix?: string;
};

/**
 * Pastille « i » d'une règle officielle (CLAUDE.md §3) ou d'une note de méthode : s'ouvre au survol (souris), au toucher et au clavier
 * (Entrée ou Espace), se ferme avec Échap, un clic à l'extérieur, la sortie du survol ou du focus.
 * Le parent doit être en position relative : la bulle occupe sa largeur, juste sous lui.
 */
export function InfoDot({ label, sentence, source, srPrefix = "Règle officielle" }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Type du pointeur qui a déclenché le clic : à la souris, le survol a déjà ouvert la bulle, le clic ne la referme pas.
  const clickPointerRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onPointerDown={(event) => {
          clickPointerRef.current = event.pointerType;
        }}
        onClick={() => {
          const fromMouse = clickPointerRef.current === "mouse";
          clickPointerRef.current = null;
          setOpen((value) => fromMouse || !value);
        }}
        className="inline-flex size-6 flex-none items-center justify-center rounded-full border border-current font-display text-[13px] font-bold italic leading-none text-blue transition-transform duration-150 ease-out active:scale-[0.94]"
      >
        <span aria-hidden="true">i</span>
        <span className="sr-only">
          {srPrefix} : {label}
        </span>
      </button>
      {open ? (
        // pt-2 au lieu d'une marge : la souris passe du bouton à la bulle sans quitter la zone de survol.
        <span id={panelId} role="note" className="absolute inset-x-0 top-full z-10 block pt-2">
          <span className="block origin-top rounded-lg border border-line bg-bg p-3 text-left text-sm font-normal leading-snug text-ink shadow-lg transition-[opacity,transform] duration-150 ease-out starting:scale-[0.97] starting:opacity-0 motion-reduce:starting:scale-100">
            {sentence}
            {source ? (
              <>
                {" "}
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-blue underline">
                  {source.label}
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
              </>
            ) : null}
          </span>
        </span>
      ) : null}
    </span>
  );
}
