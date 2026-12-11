// Thème du site (consigne de Pablo du 11/12/2026) : clair, sombre ou automatique (préférence du système), choix mémorisé dans
// le navigateur. Un choix clair ou sombre pose data-theme sur <html>, qui fixe color-scheme (globals.css) : toutes les couleurs
// light-dark() suivent. Automatique = pas d'attribut, color-scheme: light dark.

export type ThemeChoice = "light" | "dark" | "auto";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "observatoire-theme";
export const THEME_ATTRIBUTE = "data-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Script exécuté dans <head> avant le premier affichage (pas de flash) : reprend le choix mémorisé.
 * Sans accès au stockage du navigateur, l'erreur reste visible dans la console et le thème reste automatique.
 */
export const THEME_INIT_SCRIPT = `(function(){var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)},t);})();`;

function isForced(value: string | null): value is ResolvedTheme {
  return value === "light" || value === "dark";
}

/** Choix mémorisé dans le navigateur. */
export function storedThemeChoice(): ThemeChoice {
  const value = localStorage.getItem(THEME_STORAGE_KEY);
  return isForced(value) ? value : "auto";
}

/** Enregistre le choix et l'applique à la page. */
export function applyThemeChoice(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === "auto") {
    localStorage.removeItem(THEME_STORAGE_KEY);
    root.removeAttribute(THEME_ATTRIBUTE);
  } else {
    localStorage.setItem(THEME_STORAGE_KEY, choice);
    root.setAttribute(THEME_ATTRIBUTE, choice);
  }
}

/** Thème affiché : choix forcé, sinon préférence du système. */
export function resolvedTheme(): ResolvedTheme {
  const forced = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  if (isForced(forced)) return forced;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

/** Appelle `onChange` quand le thème affiché peut avoir changé (choix sur la page ou préférence du système). */
export function watchResolvedTheme(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [THEME_ATTRIBUTE] });
  return () => {
    media.removeEventListener("change", onChange);
    observer.disconnect();
  };
}
