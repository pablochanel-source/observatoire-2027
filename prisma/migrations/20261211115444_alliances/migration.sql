-- CreateEnum
CREATE TYPE "AllianceType" AS ENUM ('SOUTIEN', 'FUSION', 'ACCORD', 'RETRAIT', 'DESISTEMENT');

-- CreateEnum
CREATE TYPE "AllianceStatus" AS ENUM ('ANNONCE', 'CONFIRME', 'DEMENTI');

-- CreateEnum
CREATE TYPE "AllianceRole" AS ENUM ('EMETTEUR', 'BENEFICIAIRE');

-- CreateTable
CREATE TABLE "AllianceEvent" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "type" "AllianceType" NOT NULL,
    "status" "AllianceStatus" NOT NULL,
    "eventDate" DATE NOT NULL,
    "summary" TEXT,
    "previousEventId" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AllianceEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AllianceActor" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "role" "AllianceRole" NOT NULL,
    "candidateId" TEXT,
    "partyName" TEXT,

    CONSTRAINT "AllianceActor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AllianceEvent_electionId_eventDate_idx" ON "AllianceEvent"("electionId", "eventDate");

-- CreateIndex
CREATE INDEX "AllianceEvent_previousEventId_idx" ON "AllianceEvent"("previousEventId");

-- CreateIndex
CREATE INDEX "AllianceActor_eventId_idx" ON "AllianceActor"("eventId");

-- CreateIndex
CREATE INDEX "AllianceActor_candidateId_idx" ON "AllianceActor"("candidateId");

-- AddForeignKey
ALTER TABLE "AllianceEvent" ADD CONSTRAINT "AllianceEvent_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AllianceEvent" ADD CONSTRAINT "AllianceEvent_previousEventId_fkey" FOREIGN KEY ("previousEventId") REFERENCES "AllianceEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AllianceActor" ADD CONSTRAINT "AllianceActor_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "AllianceEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AllianceActor" ADD CONSTRAINT "AllianceActor_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ajout manuel (cahier §4) : un acteur est soit un candidat, soit un parti saisi en texte, jamais les deux ni aucun.
ALTER TABLE "AllianceActor" ADD CONSTRAINT "AllianceActor_candidate_xor_party_check" CHECK (
  ("candidateId" IS NOT NULL AND "partyName" IS NULL)
  OR ("candidateId" IS NULL AND "partyName" IS NOT NULL AND btrim("partyName") <> '')
);

-- Ajout manuel : un événement ne peut pas être sa propre suite.
ALTER TABLE "AllianceEvent" ADD CONSTRAINT "AllianceEvent_previous_not_self_check" CHECK ("previousEventId" IS NULL OR "previousEventId" <> "id");
