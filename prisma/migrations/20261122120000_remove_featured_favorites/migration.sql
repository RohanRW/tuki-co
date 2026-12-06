-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "categoryId" TEXT NOT NULL,
    "regularPrice" INTEGER NOT NULL,
    "salePrice" INTEGER,
    "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
    "isBestSeller" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "salesCount" INTEGER NOT NULL DEFAULT 0,
    "sizeGuide" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("categoryId", "createdAt", "description", "id", "isBestSeller", "isNewArrival", "isPublished", "name", "productCode", "regularPrice", "salePrice", "salesCount", "seoDescription", "seoTitle", "sizeGuide", "slug", "updatedAt") SELECT "categoryId", "createdAt", "description", "id", "isBestSeller", "isNewArrival", "isPublished", "name", "productCode", "regularPrice", "salePrice", "salesCount", "seoDescription", "seoTitle", "sizeGuide", "slug", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE UNIQUE INDEX "Product_productCode_key" ON "Product"("productCode");
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE INDEX "Product_categoryId_isPublished_idx" ON "Product"("categoryId", "isPublished");
CREATE INDEX "Product_isPublished_isNewArrival_idx" ON "Product"("isPublished", "isNewArrival");
CREATE INDEX "Product_isPublished_isBestSeller_idx" ON "Product"("isPublished", "isBestSeller");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

DELETE FROM "HomepageSection" WHERE "key" = 'featured_products';
UPDATE "HomepageSection" SET "displayPosition" = "displayPosition" - 1 WHERE "displayPosition" > 5;
