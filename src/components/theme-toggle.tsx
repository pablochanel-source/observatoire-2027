"use client";

// Bouton de thème de l'en-tête (consigne de Pablo du 11/12/2026) : un clic passe d'automatique à clair, de clair à sombre,
// de sombre à automatique. Le choix est lu et écrit dans le navigateur (src/lib/theme.ts).
import { useSyncExternalStore } from "react";
import { applyThemeChoice, storedThemeChoice, THEME_STORAGE_KEY, type ThemeChoice } from "@/lib/theme";

const NEXT: Record<ThemeChoice, ThemeChoice> = { auto: "light", light: "dark", dark: "auto" };
const LABEL: Record<ThemeChoice, string> = { auto: "automatique", light: "clair", dark: "sombre" };

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Choix fait dans un autre onglet.
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      applyThemeChoice(storedThemeChoice());
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Rendu serveur : le choix est inconnu, le bouton affiche « automatique » puis se met à jour à l'hydratation. */
const serverChoice = (): ThemeChoice => "auto";

function Icon({ choice }: { choice: ThemeChoice }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (choice === "light") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }
  if (choice === "dark") {
    return (
      <svg {...common}>
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    );
  }
  // Automatique : soleil et lune réunis (demi-disque plein).
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </svg>
  );
}

export function ThemeToggle() {
  const choice = useSyncExternalStore(subscribe, storedThemeChoice, serverChoice);
  const next = NEXT[choice];

  return (
    <button
      type="button"
      onClick={() => {
        applyThemeChoice(next);
        for (const listener of listeners) listener();
      }}
      aria-label={`Thème : ${LABEL[choice]}. Passer au thème ${LABEL[next]}`}
      title={`Thème : ${LABEL[choice]}`}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink hover:border-ink"
    >
      <Icon choice={choice} />
    </button>
  );
}
