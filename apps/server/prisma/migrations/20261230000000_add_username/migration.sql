-- AlterTable
ALTER TABLE "messages" ADD COLUMN "username" TEXT NOT NULL DEFAULT 'anonymous';

-- CreateIndex
CREATE INDEX "messages_created_at_idx" ON "messages"("created_at");
