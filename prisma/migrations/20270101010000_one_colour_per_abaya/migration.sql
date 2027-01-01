-- Each abaya now has one colour and a plain list of sizes instead of colour/size variants.
ALTER TABLE "Product" ADD COLUMN "colour" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "ProductSize" (
    "productId" INTEGER NOT NULL,
    "size" TEXT NOT NULL,

    PRIMARY KEY ("productId", "size"),
    CONSTRAINT "ProductSize_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Keep the first colour that was entered.
UPDATE "Product" SET "colour" = COALESCE(
    (SELECT "colour" FROM "ProductVariant" v WHERE v."productId" = "Product"."id" ORDER BY v.rowid LIMIT 1), '');

-- An abaya with nothing available was already shown as sold out.
UPDATE "Product" SET "status" = 'SOLD_OUT' WHERE NOT EXISTS (
    SELECT 1 FROM "ProductVariant" v
    WHERE v."productId" = "Product"."id" AND v."colour" = "Product"."colour" AND v."isAvailable");

-- Sizes that could be ordered, or every size when the abaya is sold out.
INSERT INTO "ProductSize" ("productId", "size")
SELECT DISTINCT v."productId", v."size"
FROM "ProductVariant" v JOIN "Product" p ON p."id" = v."productId" AND p."colour" = v."colour"
WHERE v."isAvailable" OR p."status" = 'SOLD_OUT';

-- DropTable
DROP TABLE "ProductVariant";

-- CreateIndex
CREATE INDEX "Product_colour_idx" ON "Product"("colour");
CREATE INDEX "ProductSize_size_idx" ON "ProductSize"("size");
