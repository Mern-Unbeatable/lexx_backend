-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'NEW_MESSAGE';

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN "conversationId" TEXT;
ALTER TABLE "notifications" ADD COLUMN "messageId" TEXT;
