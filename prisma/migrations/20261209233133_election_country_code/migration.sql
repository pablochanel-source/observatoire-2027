-- AlterTable
ALTER TABLE "Election" ADD COLUMN     "countryCode" TEXT NOT NULL DEFAULT 'FR';

-- CreateIndex
CREATE INDEX "Election_countryCode_idx" ON "Election"("countryCode");
