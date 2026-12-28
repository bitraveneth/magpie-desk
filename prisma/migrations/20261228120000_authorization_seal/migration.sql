-- CreateEnum
CREATE TYPE "AuthorizationStatus" AS ENUM ('DRAFT', 'ISSUED');

-- CreateTable
CREATE TABLE "SealSettings" (
    "id" TEXT NOT NULL,
    "image" BYTEA,
    "mime" TEXT,

    CONSTRAINT "SealSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlacedSeal" (
    "id" TEXT NOT NULL,
    "documentKind" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL DEFAULT 72,
    "y" DOUBLE PRECISION NOT NULL DEFAULT 78,
    "size" DOUBLE PRECISION NOT NULL DEFAULT 22,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlacedSeal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthorizationLetter" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "templateId" TEXT NOT NULL DEFAULT 'tender',
    "title" TEXT NOT NULL,
    "recipientTitle" TEXT NOT NULL DEFAULT '',
    "recipientOrg" TEXT NOT NULL DEFAULT '',
    "recipientAddress" TEXT NOT NULL DEFAULT '',
    "authorizedName" TEXT NOT NULL DEFAULT '',
    "authorizedAddress" TEXT NOT NULL DEFAULT '',
    "product" TEXT NOT NULL DEFAULT '',
    "manufacturer" TEXT NOT NULL DEFAULT '',
    "body" TEXT NOT NULL,
    "signatoryName" TEXT NOT NULL DEFAULT '',
    "signatoryTitle" TEXT NOT NULL DEFAULT '',
    "status" "AuthorizationStatus" NOT NULL DEFAULT 'DRAFT',
    "issuedAt" TIMESTAMP(3),
    "sample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuthorizationLetter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlacedSeal_documentKind_documentId_key" ON "PlacedSeal"("documentKind", "documentId");

-- CreateIndex
CREATE UNIQUE INDEX "AuthorizationLetter_number_key" ON "AuthorizationLetter"("number");
