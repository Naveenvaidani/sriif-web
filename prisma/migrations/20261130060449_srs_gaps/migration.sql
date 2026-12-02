-- AlterTable
ALTER TABLE "Startup" ADD COLUMN     "compliance" JSONB,
ADD COLUMN     "milestones" JSONB,
ADD COLUMN     "pending" JSONB,
ADD COLUMN     "pitch" JSONB,
ADD COLUMN     "seatRequests" JSONB;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "assignee" TEXT,
ADD COLUMN     "feedback" JSONB,
ADD COLUMN     "meta" JSONB;
