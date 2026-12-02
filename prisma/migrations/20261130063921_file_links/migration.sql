-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "fileId" TEXT,
ADD COLUMN     "note" TEXT,
ADD COLUMN     "status" TEXT,
ADD COLUMN     "verifiedBy" TEXT;

-- AlterTable
ALTER TABLE "Funding" ADD COLUMN     "proofId" TEXT;

-- AlterTable
ALTER TABLE "Startup" ADD COLUMN     "capTableFileId" TEXT;
