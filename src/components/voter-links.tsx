// Liens officiels du cahier des charges §5 : liens externes uniquement, nouvel onglet,
// aucun formulaire ni collecte de données.
const VOTER_LINKS = [
  {
    label: "Vérifier mon inscription et trouver mon bureau de vote",
    href: "https://situation.elections.interieur.gouv.fr/",
  },
  {
    label: "Faire une procuration en ligne",
    href: "https://www.maprocuration.gouv.fr/",
  },
  {
    label: "Comprendre la procuration",
    href: "https://www.service-public.gouv.fr/particuliers/vosdroits/F1604",
  },
] as const;

export function VoterLinks() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
      {VOTER_LINKS.map((link) => (
        <li key={link.href}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="block h-full rounded-xl border border-line p-4 text-ink no-underline hover:border-ink"
          >
            <span className="block font-display text-[17px] font-bold leading-tight">
              {link.label} <span aria-hidden="true">↗</span>
              <span className="sr-only"> (nouvel onglet)</span>
            </span>
            <span className="mt-1 block text-sm text-mute">{new URL(link.href).hostname}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
