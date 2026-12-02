-- AlterTable
ALTER TABLE "JoinRequest" ADD COLUMN     "custom" JSONB;

-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "custom" JSONB;

-- AlterTable
ALTER TABLE "Startup" ADD COLUMN     "custom" JSONB;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "custom" JSONB;

-- CreateTable
CREATE TABLE "StoredFile" (
    "id" TEXT NOT NULL,
    "startupId" TEXT,
    "name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "by" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoredFile_startupId_idx" ON "StoredFile"("startupId");
