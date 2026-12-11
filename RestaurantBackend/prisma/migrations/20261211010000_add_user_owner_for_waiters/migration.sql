-- AlterTable
ALTER TABLE "User" ADD COLUMN     "ownerId" TEXT;

-- CreateIndex
CREATE INDEX "User_ownerId_idx" ON "User"("ownerId");
