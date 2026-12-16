/*
  Warnings:

  - You are about to drop the column `batchId` on the `BillItem` table. All the data in the column will be lost.
  - You are about to drop the column `batchId` on the `OrderItem` table. All the data in the column will be lost.
  - You are about to drop the `Batch` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Batch" DROP CONSTRAINT "Batch_productId_fkey";

-- DropForeignKey
ALTER TABLE "BillItem" DROP CONSTRAINT "BillItem_batchId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_batchId_fkey";

-- DropIndex
DROP INDEX "BillItem_batchId_idx";

-- DropIndex
DROP INDEX "OrderItem_batchId_idx";

-- AlterTable
ALTER TABLE "BillItem" DROP COLUMN "batchId";

-- AlterTable
ALTER TABLE "OrderItem" DROP COLUMN "batchId";

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "costPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "price" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "quantity" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- DropTable
DROP TABLE "Batch";
