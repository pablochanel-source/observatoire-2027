import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allianceSentence, eventDateLabel } from "@/components/alliance-timeline";
import { ALLIANCE_TYPE_LABELS } from "@/lib/alliances";
import { DEPARTMENT_CONTOURS } from "@/lib/department-contours";
import { electionName, formatPublishedAt, getElectionBySlug } from "@/lib/election";
import { COMMUNE_POSITIONS_SOURCE, OPEN_LICENCE } from "@/lib/map-sources";
import { getPollSources, POLL_NOTICES_URL } from "@/lib/polls";
import { SOURCE_ANCHORS, getSourcesPageData } from "@/lib/sources";

type Props = { params: Promise<{ election: string }> };

const numberFr = new Intl.NumberFormat("fr-FR");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  return { title: election ? `Sources et crédits · ${electionName(election)} · Observatoire Électoral` : undefined };
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="break-words text-blue underline">
      {children}
      <span className="sr-only"> (nouvel onglet)</span>
    </a>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mb-8 scroll-mt-4">
      <h2 id={`${id}-title`} className="mb-3 font-display text-[22px] font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

const LINE = "scroll-mt-4 rounded-lg border border-transparent px-3 py-2 text-sm target:border-blue target:bg-soft";

/**
 * Page « Sources et crédits » (décision de Pablo du 14/12/2026) : toutes les sources et tous les crédits photos de
 * l'élection ; chaque ligne a une ancre, visée par les icônes « source » des autres pages (src/lib/sources.ts).
 */
export default async function SourcesPage({ params }: Props) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);
  if (!election) {
    notFound();
  }
  const [data, pollSources] = await Promise.all([getSourcesPageData(election.id), getPollSources(election.id)]);
  const edition = (isoDate: string) => formatPublishedAt(new Date(`${isoDate}T12:00:00Z`));

  return (
    <>
      <h1 className="mb-6 font-display text-[clamp(28px,4vw,42px)] font-extrabold leading-tight">Sources et crédits</h1>

      <Section id={SOURCE_ANCHORS.election} title="Élection">
        <p className={LINE}>
          Dates du scrutin : <External href={election.sourceUrl}>{new URL(election.sourceUrl).hostname}</External>,
          publiée le {formatPublishedAt(election.publishedAt)}.
        </p>
      </Section>

      {data.candidateLists.length > 0 ? (
        <Section id={SOURCE_ANCHORS.candidates} title="Candidats">
          <ul>
            {data.candidateLists.map((list) => (
              <li key={list.sourceUrl} className={LINE}>
                Liste des candidats : <External href={list.sourceUrl}>{new URL(list.sourceUrl).hostname}</External>,
                publiée le {formatPublishedAt(list.publishedAt)}.
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {data.publications.length > 0 || data.nuances.length > 0 ? (
        <Section id={SOURCE_ANCHORS.publication} title="Parrainages">
          <ul>
            {data.publications.map((p) => (
              <li key={p.sourceUrl + p.publishedAt.toISOString()} className={LINE}>
                Publication du Conseil constitutionnel du {formatPublishedAt(p.publishedAt)} (
                {numberFr.format(p.totalCount)} présentations) :{" "}
                <External href={p.sourceUrl}>{new URL(p.sourceUrl).hostname}</External>.
              </li>
            ))}
          </ul>
          {data.nuances.length > 0 ? (
            <div id={SOURCE_ANCHORS.nuances} className="mt-2 scroll-mt-4">
              <h3 className="mb-1 px-3 text-sm font-semibold">
                Nuance politique des élus parrainants (candidatures officielles, ministère de l&apos;Intérieur,
                data.gouv.fr)
              </h3>
              <ul>
                {data.nuances.map((n) => (
                  <li key={n.sourceUrl} className={LINE}>
                    <External href={n.sourceUrl}>{n.election}</External>, fichier{" "}
                    <span className="break-all">{new URL(n.sourceUrl).pathname.split("/").at(-1)}</span> mis à jour le{" "}
                    {formatPublishedAt(n.publishedAt)}.
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div id={SOURCE_ANCHORS.map} className="mt-2 scroll-mt-4">
            <h3 className="mb-1 px-3 text-sm font-semibold">Carte des parrainages</h3>
            <ul>
              <li className={LINE}>
                Fond de carte : OpenFreeMap, © OpenMapTiles, données © OpenStreetMap (mention aussi affichée sur la
                carte).
              </li>
              <li className={LINE}>
                Contours des départements :{" "}
                <External href={DEPARTMENT_CONTOURS.url}>{DEPARTMENT_CONTOURS.label}</External>, édition du{" "}
                {edition(DEPARTMENT_CONTOURS.edition)}, simplifiés ;{" "}
                <External href={OPEN_LICENCE.url}>{OPEN_LICENCE.label}</External>.
              </li>
              <li className={LINE}>
                Position des communes :{" "}
                <External href={COMMUNE_POSITIONS_SOURCE.url}>{COMMUNE_POSITIONS_SOURCE.label}</External>, édition du{" "}
                {edition(COMMUNE_POSITIONS_SOURCE.edition)} ;{" "}
                <External href={OPEN_LICENCE.url}>{OPEN_LICENCE.label}</External>.
              </li>
            </ul>
          </div>
        </Section>
      ) : null}

      {pollSources.fromNotices + pollSources.datasets.length + pollSources.reports.length > 0 ? (
        <Section id={SOURCE_ANCHORS.polls} title="Sondages">
          <ul>
            {pollSources.fromNotices > 0 ? (
              <li className={LINE}>
                {numberFr.format(pollSources.fromNotices)} sondage{pollSources.fromNotices > 1 ? "s" : ""} : scores lus
                dans la notice de chaque sondage, publiée par la{" "}
                <External href={POLL_NOTICES_URL}>Commission des sondages</External> ; chaque sondage renvoie à sa notice.
              </li>
            ) : null}
            {pollSources.datasets.map((p) => (
              <li key={p.sourceUrl} className={LINE}>
                {numberFr.format(p.polls)} sondages : <External href={p.sourceUrl}>{new URL(p.sourceUrl).hostname}</External>,
                version du {formatPublishedAt(p.publishedAt)} ; chaque sondage renvoie aussi à sa notice de la Commission
                des sondages.
              </li>
            ))}
            {pollSources.reports.map((p) => (
              <li key={p.sourceUrl} className={LINE}>
                Sondage {p.institute} publié le {formatPublishedAt(p.publishedAt)} : scores lus dans le{" "}
                <External href={p.sourceUrl}>rapport de l&apos;institut</External>, la notice de la Commission des sondages
                ne les donnant pas.
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {data.alliances.length > 0 ? (
        <Section id="alliances" title="Alliances et ralliements">
          <ul>
            {data.alliances.map((event) => (
              <li key={event.id} id={SOURCE_ANCHORS.alliance(event.id)} className={LINE}>
                <span className="inline-block first-letter:uppercase">{eventDateLabel(event.eventDate)}</span> ·{" "}
                {ALLIANCE_TYPE_LABELS[event.type]} : {allianceSentence(event)}.{" "}
                <External href={event.sourceUrl}>{new URL(event.sourceUrl).hostname}</External>, publiée le{" "}
                {formatPublishedAt(event.publishedAt)}.
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {data.photos.length > 0 ? (
        <Section id="photos" title="Crédits photos">
          <ul>
            {data.photos.map((photo) => (
              <li key={photo.slug} id={SOURCE_ANCHORS.photo(photo.slug)} className={LINE}>
                {photo.fullName} : {photo.photoCredit ?? "auteur non communiqué"},{" "}
                {photo.photoLicense ?? "licence non communiquée"} (
                <External href={photo.photoSourceUrl}>Wikimedia Commons</External>).
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
