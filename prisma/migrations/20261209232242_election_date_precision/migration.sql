-- CreateEnum
CREATE TYPE "DatePrecision" AS ENUM ('JOUR', 'MOIS');

-- AlterTable
ALTER TABLE "Election" ADD COLUMN     "datePrecision" "DatePrecision" NOT NULL DEFAULT 'JOUR',
ADD COLUMN     "endorsementDeadlineSourceUrl" TEXT;
