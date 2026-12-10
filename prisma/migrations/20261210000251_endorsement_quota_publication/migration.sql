/*
  Warnings:

  - Added the required column `quotaGroup` to the `Endorsement` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Endorsement" ADD COLUMN     "quotaGroup" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "EndorsementPublication" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "totalCount" INTEGER NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EndorsementPublication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EndorsementPublication_electionId_publishedAt_key" ON "EndorsementPublication"("electionId", "publishedAt");

-- CreateIndex
CREATE INDEX "Endorsement_electionId_candidateId_quotaGroup_idx" ON "Endorsement"("electionId", "candidateId", "quotaGroup");

-- AddForeignKey
ALTER TABLE "EndorsementPublication" ADD CONSTRAINT "EndorsementPublication_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
