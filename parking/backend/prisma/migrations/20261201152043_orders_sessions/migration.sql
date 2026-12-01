-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PAYMENT_PENDING', 'PAID', 'FAILED');

-- CreateTable
CREATE TABLE "ParkingOrder" (
    "id" UUID NOT NULL,
    "merchantOrderId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "vehicleId" UUID NOT NULL,
    "zoneId" TEXT NOT NULL,
    "durationMin" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PAYMENT_PENDING',
    "pspTransactionId" TEXT,
    "checkoutUrl" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParkingOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParkingSession" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "vehicleId" UUID NOT NULL,
    "plate" TEXT NOT NULL,
    "zoneId" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParkingSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ParkingOrder_merchantOrderId_key" ON "ParkingOrder"("merchantOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "ParkingOrder_idempotencyKey_key" ON "ParkingOrder"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "ParkingOrder_pspTransactionId_key" ON "ParkingOrder"("pspTransactionId");

-- CreateIndex
CREATE INDEX "ParkingOrder_status_createdAt_idx" ON "ParkingOrder"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ParkingSession_orderId_key" ON "ParkingSession"("orderId");

-- CreateIndex
CREATE INDEX "ParkingSession_userId_endAt_idx" ON "ParkingSession"("userId", "endAt");

-- AddForeignKey
ALTER TABLE "ParkingOrder" ADD CONSTRAINT "ParkingOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingOrder" ADD CONSTRAINT "ParkingOrder_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ParkingOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
