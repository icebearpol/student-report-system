-- AlterTable
ALTER TABLE "reports" ADD COLUMN     "image_urls" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "photo_meta" JSONB;
