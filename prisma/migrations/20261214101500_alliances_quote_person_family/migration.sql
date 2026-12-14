-- Alliances : décisions de Pablo du 14/12/2026 (SUIVI.md §1).
-- Citation exacte à la place du résumé (décision 15) : colonne renommée, rien n'est perdu.
ALTER TABLE "AllianceEvent" RENAME COLUMN "summary" TO "quote";

-- Personnalités qui ne sont pas candidates (décisions 1 et 5) et couleur des partis et personnalités (décision 18).
ALTER TABLE "AllianceActor" ADD COLUMN "personName" TEXT,
ADD COLUMN "politicalFamily" "PoliticalFamily";

-- Ajout manuel : un acteur est un candidat, un parti ou une personnalité, exactement un des trois ; un nom saisi n'est
-- pas vide ; la famille ne se saisit que pour un parti ou une personnalité (celle d'un candidat est dans Candidate).
ALTER TABLE "AllianceActor" DROP CONSTRAINT "AllianceActor_candidate_xor_party_check";
ALTER TABLE "AllianceActor" ADD CONSTRAINT "AllianceActor_one_actor_check" CHECK (
  num_nonnulls("candidateId", "partyName", "personName") = 1
  AND ("partyName" IS NULL OR btrim("partyName") <> '')
  AND ("personName" IS NULL OR btrim("personName") <> '')
  AND ("candidateId" IS NULL OR "politicalFamily" IS NULL)
);
