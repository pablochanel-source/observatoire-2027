-- CreateEnum
CREATE TYPE "ElectionType" AS ENUM ('PRESIDENTIELLE', 'LEGISLATIVES', 'EUROPEENNES', 'MUNICIPALES', 'DEPARTEMENTALES', 'REGIONALES');

-- CreateEnum
CREATE TYPE "ElectionStatus" AS ENUM ('A_VENIR', 'EN_COURS', 'TERMINEE');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('CAMPAGNE', 'PRO', 'CABINET');

-- CreateEnum
CREATE TYPE "CandidateStatus" AS ENUM ('DECLARE', 'OFFICIEL');

-- CreateEnum
CREATE TYPE "PollRound" AS ENUM ('TOUR_1', 'TOUR_2');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('TV', 'RADIO', 'MEETING');

-- CreateEnum
CREATE TYPE "AppearanceStatus" AS ENUM ('ANNONCE', 'CONFIRME');

-- CreateEnum
CREATE TYPE "DebateStatus" AS ENUM ('ANNONCE', 'CONFIRME');

-- CreateEnum
CREATE TYPE "HeadlineStatus" AS ENUM ('BROUILLON', 'PUBLIE', 'REJETE');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('NON_VERIFIE', 'VERIFIE');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('ACTIVE', 'MODIFIEE', 'RETIREE');

-- CreateEnum
CREATE TYPE "ArcomPeriod" AS ENUM ('EQUITE', 'EGALITE');

-- CreateEnum
CREATE TYPE "AssetOrigin" AS ENUM ('JOURNAL_OFFICIEL', 'HATVP');

-- CreateTable
CREATE TABLE "Election" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "ElectionType" NOT NULL,
    "year" INTEGER NOT NULL,
    "round1Date" DATE NOT NULL,
    "round2Date" DATE,
    "endorsementDeadline" TIMESTAMP(3),
    "status" "ElectionStatus" NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Election_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "plan" "Plan",
    "stripeCustomerId" TEXT,
    "activeUntil" TIMESTAMP(3),
    "alertPreferences" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificationToken_pkey" PRIMARY KEY ("identifier","token")
);

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "party" TEXT,
    "currentRole" TEXT,
    "bio" TEXT,
    "photoUrl" TEXT,
    "birthDate" DATE,
    "photoCredit" TEXT,
    "photoLicense" TEXT,
    "spectrumPosition" DECIMAL(3,2),
    "spectrumSource" TEXT,
    "status" "CandidateStatus" NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Poll" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "institute" TEXT NOT NULL,
    "sponsor" TEXT NOT NULL,
    "buyer" TEXT,
    "fieldworkStart" DATE NOT NULL,
    "fieldworkEnd" DATE NOT NULL,
    "sampleSize" INTEGER NOT NULL,
    "marginOfError" DECIMAL(4,2),
    "round" "PollRound" NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "noticeUrl" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Poll_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PollScore" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "value" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "PollScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Endorsement" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "officialName" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "inseeCode" TEXT,
    "departmentCode" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Endorsement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Municipality" (
    "inseeCode" TEXT NOT NULL,
    "postalCodes" TEXT[],
    "name" TEXT NOT NULL,
    "departmentCode" TEXT NOT NULL,
    "mayorName" TEXT,
    "politicalNuance" TEXT,
    "population" INTEGER,
    "populationYear" INTEGER,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Municipality_pkey" PRIMARY KEY ("inseeCode")
);

-- CreateTable
CREATE TABLE "MediaAppearance" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "outletName" TEXT NOT NULL,
    "showName" TEXT,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "location" TEXT,
    "status" "AppearanceStatus" NOT NULL,
    "replayUrl" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NON_VERIFIE',
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaAppearance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proposal" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "costAnnounced" DECIMAL(15,2),
    "status" "ProposalStatus" NOT NULL,
    "previousVersionId" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Proposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArcomMetric" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "outletName" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "period" "ArcomPeriod" NOT NULL,
    "speakingTimeSec" INTEGER NOT NULL,
    "airtimeSec" INTEGER NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArcomMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssetDeclaration" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "origin" "AssetOrigin" NOT NULL,
    "documentUrl" TEXT NOT NULL,
    "declaredAt" DATE NOT NULL,
    "realEstate" DECIMAL(15,2),
    "financialAssets" DECIMAL(15,2),
    "otherAssets" DECIMAL(15,2),
    "liabilities" DECIMAL(15,2),
    "netWorth" DECIMAL(15,2),
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NON_VERIFIE',
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssetDeclaration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conviction" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "decisionDate" DATE NOT NULL,
    "court" TEXT NOT NULL,
    "offence" TEXT NOT NULL,
    "sentence" TEXT NOT NULL,
    "isFinal" BOOLEAN NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NON_VERIFIE',
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Conviction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignFinance" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "personalContribution" DECIMAL(15,2),
    "partyContribution" DECIMAL(15,2),
    "donations" DECIMAL(15,2),
    "loans" DECIMAL(15,2),
    "totalExpenses" DECIMAL(15,2),
    "stateRefund" DECIMAL(15,2),
    "decisionDate" DATE NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignFinance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ElectionResult" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "round" "PollRound" NOT NULL,
    "inseeCode" TEXT,
    "candidateId" TEXT NOT NULL,
    "votes" INTEGER NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ElectionResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Turnout" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "round" "PollRound" NOT NULL,
    "inseeCode" TEXT,
    "registered" INTEGER NOT NULL,
    "voters" INTEGER NOT NULL,
    "blank" INTEGER NOT NULL,
    "invalid" INTEGER NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Turnout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MunicipalFinance" (
    "id" TEXT NOT NULL,
    "inseeCode" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "operatingExpenses" DECIMAL(15,2),
    "operatingRevenue" DECIMAL(15,2),
    "investment" DECIMAL(15,2),
    "debt" DECIMAL(15,2),
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MunicipalFinance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MayorTerm" (
    "id" TEXT NOT NULL,
    "inseeCode" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "politicalNuance" TEXT,
    "startYear" INTEGER NOT NULL,
    "endYear" INTEGER,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MayorTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MunicipalOfficial" (
    "id" TEXT NOT NULL,
    "inseeCode" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "function" TEXT NOT NULL,
    "rank" INTEGER,
    "politicalNuance" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MunicipalOfficial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Headline" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "triggerRule" TEXT NOT NULL,
    "sourceUrls" TEXT[],
    "status" "HeadlineStatus" NOT NULL,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "generatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Headline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Debate" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "round" "PollRound",
    "channel" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3),
    "status" "DebateStatus" NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Debate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DebateParticipant" (
    "debateId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DebateParticipant_pkey" PRIMARY KEY ("debateId","candidateId")
);

-- CreateTable
CREATE TABLE "DebatePollResult" (
    "id" TEXT NOT NULL,
    "debateId" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "theme" TEXT,
    "candidateId" TEXT,
    "value" DECIMAL(5,2) NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DebatePollResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Election_slug_key" ON "Election"("slug");

-- CreateIndex
CREATE INDEX "Election_status_idx" ON "Election"("status");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_stripeCustomerId_key" ON "User"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Candidate_electionId_slug_key" ON "Candidate"("electionId", "slug");

-- CreateIndex
CREATE INDEX "Poll_electionId_round_fieldworkEnd_idx" ON "Poll"("electionId", "round", "fieldworkEnd");

-- CreateIndex
CREATE UNIQUE INDEX "Poll_electionId_institute_fieldworkStart_fieldworkEnd_round_key" ON "Poll"("electionId", "institute", "fieldworkStart", "fieldworkEnd", "round", "hypothesis");

-- CreateIndex
CREATE INDEX "PollScore_candidateId_idx" ON "PollScore"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX "PollScore_pollId_candidateId_key" ON "PollScore"("pollId", "candidateId");

-- CreateIndex
CREATE INDEX "Endorsement_electionId_candidateId_idx" ON "Endorsement"("electionId", "candidateId");

-- CreateIndex
CREATE INDEX "Endorsement_electionId_departmentCode_idx" ON "Endorsement"("electionId", "departmentCode");

-- CreateIndex
CREATE INDEX "Endorsement_inseeCode_idx" ON "Endorsement"("inseeCode");

-- CreateIndex
CREATE UNIQUE INDEX "Endorsement_electionId_officialName_role_departmentCode_key" ON "Endorsement"("electionId", "officialName", "role", "departmentCode");

-- CreateIndex
CREATE INDEX "Municipality_name_idx" ON "Municipality"("name");

-- CreateIndex
CREATE INDEX "Municipality_departmentCode_idx" ON "Municipality"("departmentCode");

-- CreateIndex
CREATE INDEX "MediaAppearance_candidateId_startsAt_idx" ON "MediaAppearance"("candidateId", "startsAt");

-- CreateIndex
CREATE INDEX "MediaAppearance_status_startsAt_idx" ON "MediaAppearance"("status", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Proposal_previousVersionId_key" ON "Proposal"("previousVersionId");

-- CreateIndex
CREATE INDEX "Proposal_candidateId_theme_idx" ON "Proposal"("candidateId", "theme");

-- CreateIndex
CREATE UNIQUE INDEX "ArcomMetric_candidateId_outletName_periodStart_periodEnd_key" ON "ArcomMetric"("candidateId", "outletName", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "AssetDeclaration_candidateId_declaredAt_idx" ON "AssetDeclaration"("candidateId", "declaredAt");

-- CreateIndex
CREATE UNIQUE INDEX "Conviction_candidateId_decisionDate_court_offence_key" ON "Conviction"("candidateId", "decisionDate", "court", "offence");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignFinance_candidateId_decisionDate_key" ON "CampaignFinance"("candidateId", "decisionDate");

-- CreateIndex
CREATE UNIQUE INDEX "ElectionResult_electionId_round_inseeCode_candidateId_key" ON "ElectionResult"("electionId", "round", "inseeCode", "candidateId") NULLS NOT DISTINCT;

-- CreateIndex
CREATE UNIQUE INDEX "Turnout_electionId_round_inseeCode_key" ON "Turnout"("electionId", "round", "inseeCode") NULLS NOT DISTINCT;

-- CreateIndex
CREATE UNIQUE INDEX "MunicipalFinance_inseeCode_year_key" ON "MunicipalFinance"("inseeCode", "year");

-- CreateIndex
CREATE UNIQUE INDEX "MayorTerm_inseeCode_fullName_startYear_key" ON "MayorTerm"("inseeCode", "fullName", "startYear");

-- CreateIndex
CREATE UNIQUE INDEX "MunicipalOfficial_inseeCode_fullName_function_key" ON "MunicipalOfficial"("inseeCode", "fullName", "function");

-- CreateIndex
CREATE UNIQUE INDEX "Debate_electionId_channel_startsAt_key" ON "Debate"("electionId", "channel", "startsAt") NULLS NOT DISTINCT;

-- CreateIndex
CREATE UNIQUE INDEX "DebatePollResult_debateId_pollId_theme_candidateId_key" ON "DebatePollResult"("debateId", "pollId", "theme", "candidateId") NULLS NOT DISTINCT;

-- AddForeignKey
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Poll" ADD CONSTRAINT "Poll_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollScore" ADD CONSTRAINT "PollScore_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "Poll"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollScore" ADD CONSTRAINT "PollScore_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Endorsement" ADD CONSTRAINT "Endorsement_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Endorsement" ADD CONSTRAINT "Endorsement_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAppearance" ADD CONSTRAINT "MediaAppearance_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_previousVersionId_fkey" FOREIGN KEY ("previousVersionId") REFERENCES "Proposal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArcomMetric" ADD CONSTRAINT "ArcomMetric_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssetDeclaration" ADD CONSTRAINT "AssetDeclaration_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conviction" ADD CONSTRAINT "Conviction_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignFinance" ADD CONSTRAINT "CampaignFinance_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectionResult" ADD CONSTRAINT "ElectionResult_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectionResult" ADD CONSTRAINT "ElectionResult_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Turnout" ADD CONSTRAINT "Turnout_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Headline" ADD CONSTRAINT "Headline_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Debate" ADD CONSTRAINT "Debate_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebateParticipant" ADD CONSTRAINT "DebateParticipant_debateId_fkey" FOREIGN KEY ("debateId") REFERENCES "Debate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebateParticipant" ADD CONSTRAINT "DebateParticipant_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebatePollResult" ADD CONSTRAINT "DebatePollResult_debateId_fkey" FOREIGN KEY ("debateId") REFERENCES "Debate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebatePollResult" ADD CONSTRAINT "DebatePollResult_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "Poll"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebatePollResult" ADD CONSTRAINT "DebatePollResult_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Ajout manuel (SUIVI.md §3) : position gauche-droite bornée entre -1 et +1
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_spectrumPosition_check" CHECK ("spectrumPosition" >= -1 AND "spectrumPosition" <= 1);
