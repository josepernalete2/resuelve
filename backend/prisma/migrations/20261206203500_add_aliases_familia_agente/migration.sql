-- CreateEnum
CREATE TYPE "RolMiembro" AS ENUM ('PRINCIPAL', 'MIEMBRO');

-- AlterTable
ALTER TABLE "gastos" ADD COLUMN     "pagadoPorId" TEXT;

-- AlterTable
ALTER TABLE "hogares" ADD COLUMN     "codigoInvitacion" TEXT;

-- AlterTable
ALTER TABLE "lista_compra_items" ADD COLUMN     "nota" TEXT,
ADD COLUMN     "reportadoPorId" TEXT;

-- AlterTable
ALTER TABLE "productos" ADD COLUMN     "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "receta_ingredientes" ADD COLUMN     "sustitutos" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "miembros_hogar" (
    "id" TEXT NOT NULL,
    "hogarId" TEXT NOT NULL,
    "authUserId" TEXT,
    "email" TEXT,
    "nombre" TEXT NOT NULL,
    "avatarEmoji" TEXT NOT NULL DEFAULT '🧑',
    "rol" "RolMiembro" NOT NULL DEFAULT 'MIEMBRO',
    "alergias" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "noLeGusta" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "miembros_hogar_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "miembros_hogar_hogarId_idx" ON "miembros_hogar"("hogarId");

-- CreateIndex
CREATE INDEX "miembros_hogar_authUserId_idx" ON "miembros_hogar"("authUserId");

-- CreateIndex
CREATE INDEX "gastos_pagadoPorId_idx" ON "gastos"("pagadoPorId");

-- CreateIndex
CREATE UNIQUE INDEX "hogares_codigoInvitacion_key" ON "hogares"("codigoInvitacion");

-- CreateIndex
CREATE INDEX "lista_compra_items_reportadoPorId_idx" ON "lista_compra_items"("reportadoPorId");

-- AddForeignKey
ALTER TABLE "miembros_hogar" ADD CONSTRAINT "miembros_hogar_hogarId_fkey" FOREIGN KEY ("hogarId") REFERENCES "hogares"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_items" ADD CONSTRAINT "lista_compra_items_reportadoPorId_fkey" FOREIGN KEY ("reportadoPorId") REFERENCES "miembros_hogar"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_pagadoPorId_fkey" FOREIGN KEY ("pagadoPorId") REFERENCES "miembros_hogar"("id") ON DELETE SET NULL ON UPDATE CASCADE;
