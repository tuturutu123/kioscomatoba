-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "barcode" VARCHAR(14);

-- CreateIndex
CREATE UNIQUE INDEX "Product_barcode_key" ON "Product"("barcode");
