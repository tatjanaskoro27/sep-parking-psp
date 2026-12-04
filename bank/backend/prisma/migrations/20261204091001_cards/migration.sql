-- CreateEnum
CREATE TYPE "CardBrand" AS ENUM ('VISA', 'MASTERCARD', 'DINACARD');

-- AlterTable
ALTER TABLE "BankTransaction" ADD COLUMN     "cardLast4" CHAR(4);

-- CreateTable
CREATE TABLE "Card" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "panHash" TEXT NOT NULL,
    "last4" CHAR(4) NOT NULL,
    "brand" "CardBrand" NOT NULL,
    "holderName" TEXT NOT NULL,
    "expiryMonth" INTEGER NOT NULL,
    "expiryYear" INTEGER NOT NULL,
    "cvvHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Card_panHash_key" ON "Card"("panHash");

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
