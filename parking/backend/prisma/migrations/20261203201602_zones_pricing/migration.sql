/*
  Warnings:

  - Changed the type of `zoneId` on the `ParkingOrder` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `zoneId` on the `ParkingSession` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "ZoneType" AS ENUM ('ZONE', 'LOCATION');

-- AlterTable
ALTER TABLE "ParkingOrder" DROP COLUMN "zoneId",
ADD COLUMN     "zoneId" UUID NOT NULL;

-- AlterTable
ALTER TABLE "ParkingSession" DROP COLUMN "zoneId",
ADD COLUMN     "zoneId" UUID NOT NULL;

-- CreateTable
CREATE TABLE "Zone" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "ZoneType" NOT NULL,
    "address" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Belgrade',
    "currency" CHAR(3) NOT NULL DEFAULT 'RSD',
    "minDurationMin" INTEGER NOT NULL,
    "maxDurationMin" INTEGER NOT NULL,
    "durationStepMin" INTEGER NOT NULL DEFAULT 15,
    "maxTotalDurationMin" INTEGER NOT NULL,
    "extensionAllowed" BOOLEAN NOT NULL DEFAULT true,
    "maxExtensions" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Zone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZoneBillingHours" (
    "id" UUID NOT NULL,
    "zoneId" UUID NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,

    CONSTRAINT "ZoneBillingHours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceRule" (
    "id" UUID NOT NULL,
    "zoneId" UUID NOT NULL,
    "dayOfWeek" INTEGER,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "pricePerHour" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "PriceRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Zone_code_key" ON "Zone"("code");

-- CreateIndex
CREATE INDEX "ZoneBillingHours_zoneId_dayOfWeek_idx" ON "ZoneBillingHours"("zoneId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "PriceRule_zoneId_idx" ON "PriceRule"("zoneId");

-- AddForeignKey
ALTER TABLE "ParkingOrder" ADD CONSTRAINT "ParkingOrder_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "Zone"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "Zone"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZoneBillingHours" ADD CONSTRAINT "ZoneBillingHours_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "Zone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceRule" ADD CONSTRAINT "PriceRule_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "Zone"("id") ON DELETE CASCADE ON UPDATE CASCADE;
