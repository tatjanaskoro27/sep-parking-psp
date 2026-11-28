-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CARD', 'QR');

-- CreateEnum
CREATE TYPE "PaymentRequestStatus" AS ENUM ('CREATED', 'COMPLETED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "BankTxStatus" AS ENUM ('RESERVED', 'DECLINED');

-- CreateTable
CREATE TABLE "BankCustomer" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" UUID NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "customerId" UUID,
    "currency" CHAR(3) NOT NULL DEFAULT 'RSD',
    "balance" DECIMAL(18,2) NOT NULL,
    "reserved" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcquirerMerchant" (
    "id" UUID NOT NULL,
    "merchantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "accountId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AcquirerMerchant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExchangeRate" (
    "currency" CHAR(3) NOT NULL,
    "rateToRsd" DECIMAL(18,6) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("currency")
);

-- CreateTable
CREATE TABLE "PaymentRequest" (
    "id" UUID NOT NULL,
    "paymentId" TEXT NOT NULL,
    "urlToken" TEXT NOT NULL,
    "merchantId" UUID NOT NULL,
    "stan" TEXT NOT NULL,
    "pspTimestamp" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentRequestStatus" NOT NULL DEFAULT 'CREATED',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "rsdAmount" DECIMAL(18,2),
    "fxRate" DECIMAL(18,6),
    "qrPayload" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankTransaction" (
    "id" UUID NOT NULL,
    "globalTransactionId" TEXT NOT NULL,
    "paymentRequestId" UUID NOT NULL,
    "payerAccountId" UUID,
    "payeeAccountId" UUID NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "status" "BankTxStatus" NOT NULL,
    "declineReason" TEXT,
    "acquirerTimestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BankCustomer_username_key" ON "BankCustomer"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Account_accountNumber_key" ON "Account"("accountNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AcquirerMerchant_merchantId_key" ON "AcquirerMerchant"("merchantId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRequest_paymentId_key" ON "PaymentRequest"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRequest_urlToken_key" ON "PaymentRequest"("urlToken");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRequest_merchantId_stan_pspTimestamp_key" ON "PaymentRequest"("merchantId", "stan", "pspTimestamp");

-- CreateIndex
CREATE UNIQUE INDEX "BankTransaction_globalTransactionId_key" ON "BankTransaction"("globalTransactionId");

-- CreateIndex
CREATE UNIQUE INDEX "BankTransaction_paymentRequestId_key" ON "BankTransaction"("paymentRequestId");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "BankCustomer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcquirerMerchant" ADD CONSTRAINT "AcquirerMerchant_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "AcquirerMerchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_paymentRequestId_fkey" FOREIGN KEY ("paymentRequestId") REFERENCES "PaymentRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_payerAccountId_fkey" FOREIGN KEY ("payerAccountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_payeeAccountId_fkey" FOREIGN KEY ("payeeAccountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
