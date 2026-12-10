// Carte des parrainages d'un candidat par département (étape 8, décisions de Pablo du 11/12/2026, choix 1B à 6A) :
// tracés de src/lib/department-map.ts (générés depuis l'IGN), couleur selon le nombre de présentations (5 classes fixes),
// contour marqué au-dessus du plafond de 50, groupes absents du fond de carte listés en texte.
import { DepartmentMapView, type MapShape } from "@/components/department-map-view";
import { GROUPS_WITHOUT_CODE, departmentLabel, departmentRank } from "@/lib/departments";
import { formatPublishedAt } from "@/lib/election";
import { DEPARTMENT_MAP_SOURCE, METRO_PATHS, METRO_VIEWBOX, OVERSEAS_INSETS } from "@/lib/department-map";
import { ENDORSEMENT_RULES } from "@/lib/endorsement-rules";

const numberFr = new Intl.NumberFormat("fr-FR");

/** Classes fixes (choix 6A) : borne basse de chaque classe ; 0 = classe à part (gris clair). */
const CLASSES = [
  { min: 1, label: "1 à 9 présentations" },
  { min: 10, label: "10 à 19 présentations" },
  { min: 20, label: "20 à 34 présentations" },
  { min: 35, label: "35 à 49 présentations" },
  { min: 50, label: "50 présentations ou plus" },
] as const;

function fillOf(count: number): string {
  let level = 0;
  CLASSES.forEach((c, i) => {
    if (count >= c.min) level = i + 1;
  });
  return `var(--map-${level})`;
}

const MAPPED = new Set([...METRO_PATHS, ...OVERSEAS_INSETS].map((p) => p.code));

/** Groupes toujours listés en texte, même à 0 (choix 5A) : collectivités absentes du fond IGN, puis groupes sans code. */
const OFF_MAP_GROUPS: readonly string[] = ["975", "977", "978", "986", "987", "988", ...GROUPS_WITHOUT_CODE.map(([group]) => group)];

function infoOf(group: string, count: number): string {
  const name = departmentLabel(group);
  if (count === 0) return `${name} : aucune présentation`;
  const retained = Math.min(count, ENDORSEMENT_RULES.maxRetainedPerGroup);
  return `${name} : ${numberFr.format(count)} présentation${count > 1 ? "s" : ""}, ${numberFr.format(retained)} retenue${retained > 1 ? "s" : ""} après plafond`;
}

export function DepartmentMap({ countsByGroup, candidateName }: { countsByGroup: Map<string, number>; candidateName: string }) {
  const cap = ENDORSEMENT_RULES.maxRetainedPerGroup;
  const count = (code: string) => countsByGroup.get(code) ?? 0;
  const overCap = (code: string) => count(code) > cap;
  // Tout groupe absent du fond de carte est listé : aucune présentation ne disparaît de la carte.
  const offMap = [...new Set([...OFF_MAP_GROUPS, ...[...countsByGroup.keys()].filter((group) => !MAPPED.has(group))])]
    .sort((a, b) => departmentRank(a) - departmentRank(b))
    .map((group): [string, number] => [group, count(group)]);
  const shape = (code: string, d: string): MapShape => ({
    code,
    d,
    fill: fillOf(count(code)),
    info: infoOf(code, count(code)),
    overCap: overCap(code),
  });
  const edition = formatPublishedAt(new Date(`${DEPARTMENT_MAP_SOURCE.edition}T12:00:00Z`));

  return (
    <section aria-labelledby="map-title" className="mb-8 rounded-xl border border-line p-4">
      <h2 id="map-title" className="mb-1 font-display text-[19px] font-bold">
        Par département
      </h2>
      <p className="mb-3 text-sm text-mute">
        Présentations publiées pour {candidateName} dans chaque département ; au-delà de {cap}, elles ne comptent pas pour
        les {ENDORSEMENT_RULES.minEndorsements}.
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <DepartmentMapView
          hint="Survolez un département ou parcourez la carte au clavier (Tab)."
          label={`Carte de France métropolitaine des présentations de ${candidateName}`}
          metroViewBox={METRO_VIEWBOX}
          metro={METRO_PATHS.map((p) => shape(p.code, p.d))}
          insets={OVERSEAS_INSETS.map((i) => ({ label: departmentLabel(i.code), viewBox: i.viewBox, shape: shape(i.code, i.d) }))}
        />

        <div className="text-sm">
          <h3 className="mb-2 font-medium">Légende</h3>
          <ul className="mb-5 flex flex-col gap-1.5">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-4 rounded-sm" style={{ background: "var(--map-0)" }} />
              Aucune présentation
            </li>
            {CLASSES.map((c, i) => (
              <li key={c.min} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-4 rounded-sm" style={{ background: `var(--map-${i + 1})` }} />
                {c.label}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-4 rounded-sm border-2 border-ink" style={{ background: "var(--map-5)" }} />
              Contour marqué : plus de {cap}, plafond dépassé
            </li>
          </ul>

          <h3 className="mb-2 font-medium">Hors carte</h3>
          <ul className="mb-5 flex flex-col gap-1">
            {offMap.map(([group, n]) => (
              <li key={group} className="flex items-baseline justify-between gap-3">
                <span>{departmentLabel(group)}</span>
                <span className="shrink-0 tabular-nums">
                  <strong>{numberFr.format(n)}</strong>
                  {n > cap ? <span className="text-mute"> · {numberFr.format(cap)} retenues</span> : null}
                </span>
              </li>
            ))}
          </ul>

          <p className="text-xs text-mute">
            Fond de carte :{" "}
            <a href={DEPARTMENT_MAP_SOURCE.url} target="_blank" rel="noopener noreferrer" className="text-blue underline">
              {DEPARTMENT_MAP_SOURCE.label}
              <span className="sr-only"> (nouvel onglet)</span>
            </a>
            , édition du {edition}, {DEPARTMENT_MAP_SOURCE.license} ; tracés simplifiés, encarts d&apos;outre-mer à des échelles
            différentes.
          </p>
        </div>
      </div>
    </section>
  );
}
