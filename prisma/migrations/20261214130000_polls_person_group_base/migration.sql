-- Sondages : décisions de Pablo du 14/12/2026 (cahier-des-charges/etude-sondages.md §8, SUIVI.md §1).
-- La table "Poll" est vide à cette date (aucun import de sondages) : la colonne obligatoire "pollGroup" s'ajoute sans valeur par défaut.
-- DropIndex
DROP INDEX "Poll_electionId_institute_fieldworkStart_fieldworkEnd_round_key";

-- AlterTable
ALTER TABLE "Poll" DROP COLUMN "marginOfError",
ADD COLUMN     "intentionSampleSize" DECIMAL(8,2),
ADD COLUMN     "pollGroup" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "PollScore" ADD COLUMN     "personName" TEXT,
ALTER COLUMN "candidateId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Poll_electionId_pollGroup_round_hypothesis_key" ON "Poll"("electionId", "pollGroup", "round", "hypothesis");

-- CreateIndex
CREATE UNIQUE INDEX "PollScore_pollId_personName_key" ON "PollScore"("pollId", "personName");


-- Ajout manuel : un score est celui d'un candidat ou d'une personnalité testée, exactement un des deux (décision 2A) ;
-- un nom saisi n'est pas vide.
ALTER TABLE "PollScore" ADD CONSTRAINT "PollScore_one_subject_check" CHECK (
  num_nonnulls("candidateId", "personName") = 1
  AND ("personName" IS NULL OR btrim("personName") <> '')
);
