import { InfoDot } from "@/components/info-dot";
import { ENDORSEMENT_LAW_SOURCE, ENDORSEMENT_RULE_INFOS } from "@/lib/endorsement-rules";

/** Les trois règles des parrainages, chacune avec sa pastille « i » (texte et source : src/lib/endorsement-rules.ts). */
export function EndorsementRulesList() {
  return (
    <section aria-labelledby="rules-title" className="mb-8">
      <h2 id="rules-title" className="sr-only">
        Les trois règles des parrainages
      </h2>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3">
        {ENDORSEMENT_RULE_INFOS.map((rule) => (
          <li key={rule.id} className="relative flex items-center justify-between gap-2 rounded-xl bg-soft px-4 py-3">
            <span className="font-display text-[17px] font-bold leading-tight">{rule.title}</span>
            <InfoDot
              label={rule.title}
              sentence={rule.sentence}
              sourceLabel={ENDORSEMENT_LAW_SOURCE.label}
              sourceUrl={ENDORSEMENT_LAW_SOURCE.url}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
