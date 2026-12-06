-- AlterTable
ALTER TABLE "Product" ADD COLUMN "gender" TEXT NOT NULL DEFAULT 'UNISEX';

-- CreateIndex
CREATE INDEX "Product_isPublished_gender_idx" ON "Product"("isPublished", "gender");
