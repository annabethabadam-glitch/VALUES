-- Reviewed catalog foundation only. Authentication/finance arrive in later migrations.
CREATE TYPE "SellerStatus" AS ENUM ('PENDING','UNDER_REVIEW','APPROVED','ACTIVE','REJECTED','SUSPENDED','DEACTIVATED');
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT','SUBMITTED','UNDER_REVIEW','APPROVED','PUBLISHED','REJECTED','SUSPENDED','ARCHIVED');
CREATE TABLE "SellerAccount" (
  "id" UUID PRIMARY KEY, "email" TEXT NOT NULL UNIQUE, "status" "SellerStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Store" (
  "id" UUID PRIMARY KEY, "sellerId" UUID NOT NULL UNIQUE REFERENCES "SellerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "slug" TEXT NOT NULL UNIQUE, "name" TEXT NOT NULL, "description" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Category" (
  "id" UUID PRIMARY KEY, "slug" TEXT NOT NULL UNIQUE, "name" TEXT NOT NULL, "description" TEXT NOT NULL,
  "icon" TEXT NOT NULL DEFAULT 'shapes', "position" INTEGER NOT NULL DEFAULT 0, "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "Product" (
  "id" UUID PRIMARY KEY, "slug" TEXT NOT NULL UNIQUE, "title" TEXT NOT NULL, "description" TEXT NOT NULL,
  "categoryId" UUID NOT NULL REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "storeId" UUID NOT NULL REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "priceMinor" BIGINT NOT NULL CHECK ("priceMinor" >= 0 AND "priceMinor" <= 9007199254740991),
  "currency" VARCHAR(3) NOT NULL CHECK ("currency" ~ '^[A-Z]{3}$'), "previewPath" TEXT NOT NULL,
  "formats" TEXT[] NOT NULL, "compatibility" TEXT[] NOT NULL, "license" TEXT NOT NULL,
  "includedFiles" INTEGER NOT NULL DEFAULT 1 CHECK ("includedFiles" > 0),
  "status" "ProductStatus" NOT NULL DEFAULT 'DRAFT', "approvedAt" TIMESTAMP(3), "publishedAt" TIMESTAMP(3),
  "featured" BOOLEAN NOT NULL DEFAULT false, "isPreview" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "published_requires_approval" CHECK ("status" <> 'PUBLISHED' OR ("approvedAt" IS NOT NULL AND "publishedAt" IS NOT NULL))
);
CREATE INDEX "Product_status_isPreview_createdAt_id_idx" ON "Product"("status","isPreview","createdAt","id");
CREATE INDEX "Product_categoryId_status_priceMinor_idx" ON "Product"("categoryId","status","priceMinor");
CREATE INDEX "Product_storeId_status_idx" ON "Product"("storeId","status");
