-- CreateTable
CREATE TABLE "EndorserMobilisation" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "party" TEXT,
    "category" TEXT NOT NULL,
    "eligibleCount" INTEGER NOT NULL,
    "endorserCount" INTEGER NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EndorserMobilisation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EndorserMobilisation_electionId_idx" ON "EndorserMobilisation"("electionId");

-- AddForeignKey
ALTER TABLE "EndorserMobilisation" ADD CONSTRAINT "EndorserMobilisation_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

