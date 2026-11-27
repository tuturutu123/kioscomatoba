-- Eliminación del flag de restricción etaria: la tienda no muestra ni exige control de edad.
ALTER TABLE "Product" DROP COLUMN IF EXISTS "isAdultOnly";
