-- DropIndex
DROP INDEX "Endorsement_electionId_officialName_role_departmentCode_key";

-- AlterTable
ALTER TABLE "Endorsement" ADD COLUMN     "civility" TEXT,
ADD COLUMN     "constituency" TEXT,
ALTER COLUMN "departmentCode" DROP NOT NULL;

-- CreateIndex (NULLS NOT DISTINCT ajouté à la main : departmentCode et constituency peuvent être vides)
CREATE UNIQUE INDEX "Endorsement_electionId_officialName_role_departmentCode_con_key" ON "Endorsement"("electionId", "officialName", "role", "departmentCode", "constituency") NULLS NOT DISTINCT;

