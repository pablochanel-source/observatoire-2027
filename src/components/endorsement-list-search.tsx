"use client";

// Recherche dans la liste des élus de la page candidat (?q=, côté serveur), placée sur la ligne de la liste des
// départements de la carte (décision de Pablo du 11/12/2026). Le tri en cours est gardé, la pagination revient à 1.
import Form from "next/form";
import Link from "next/link";

type Props = {
  /** Adresse de la page candidat */
  action: string;
  q: string;
  /** Tri et ordre à garder (null : valeur par défaut, absente de l'adresse) */
  sort: string | null;
  order: string | null;
  /** Adresse sans recherche (bouton Effacer) */
  clearHref: string;
  maxLength: number;
  /** Élus retenus par la recherche (tous sans recherche), affiché à côté du champ */
  resultCount: number;
};

const numberFr = new Intl.NumberFormat("fr-FR");

export function EndorsementListSearch({ action, q, sort, order, clearHref, maxLength, resultCount }: Props) {
  return (
    <Form action={action} scroll={false} role="search" className="flex flex-1 flex-wrap items-end gap-2">
      <label className="flex min-w-[240px] flex-1 flex-col gap-1">
        <span className="text-mute">Rechercher dans la liste des élus (nom, commune, mandat, département)</span>
        <input
          type="search"
          name="q"
          defaultValue={q}
          maxLength={maxLength}
          className="rounded-md border border-line bg-bg px-3 py-2"
        />
      </label>
      {sort !== null ? <input type="hidden" name="tri" value={sort} /> : null}
      {order !== null ? <input type="hidden" name="ordre" value={order} /> : null}
      <button type="submit" className="rounded-full border border-ink px-4 py-2 font-medium">
        Rechercher
      </button>
      {q !== "" ? (
        <Link href={clearHref} scroll={false} className="rounded-full border border-line px-4 py-2 hover:border-ink">
          Effacer
        </Link>
      ) : null}
      <span className="self-center whitespace-nowrap tabular-nums text-mute">
        {numberFr.format(resultCount)} élu{resultCount > 1 ? "s" : ""}
      </span>
    </Form>
  );
}
