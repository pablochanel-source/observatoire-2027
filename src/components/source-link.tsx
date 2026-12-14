import Link from "next/link";

type Props = {
  /** Adresse de la ligne visée sur la page « Sources et crédits » (sourcesHref) */
  href: string;
  /** Ce dont on donne la source, lu par les lecteurs d'écran (« Source : … ») */
  label: string;
};

/**
 * Petite icône « source », sans texte visible (décision de Pablo du 14/12/2026) : renvoie à la ligne de la page
 * « Sources et crédits » qui donne le lien et la date de publication.
 */
export function SourceLink({ href, label }: Props) {
  return (
    <Link
      href={href}
      title="Source"
      className="inline-flex size-6 flex-none items-center justify-center rounded-full text-mute transition-colors hover:text-blue"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M4 1.75h5.5L12.5 4.75v9.5h-8.5z" strokeLinejoin="round" />
        <path d="M9.5 1.75v3h3M6.5 8h4M6.5 10.75h4" strokeLinecap="round" />
      </svg>
      <span className="sr-only">Source : {label}</span>
    </Link>
  );
}
