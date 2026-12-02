-- Group chats managed by SRIIF admins; group messages have a channel instead of a startup.
ALTER TABLE "Message" ALTER COLUMN "startupId" DROP NOT NULL;
ALTER TABLE "Message" ADD COLUMN "channelId" TEXT;
CREATE INDEX "Message_channelId_idx" ON "Message"("channelId");

CREATE TABLE "Channel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "desc" TEXT NOT NULL DEFAULT '',
    "kind" TEXT NOT NULL DEFAULT 'group',
    "members" JSONB NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL,
    "pinned" JSONB NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Channel_pkey" PRIMARY KEY ("id")
);
