-- CreateEnum
CREATE TYPE "CategoriaProducto" AS ENUM ('ALIMENTOS', 'ASEO_LIMPIEZA', 'MASCOTAS');

-- CreateEnum
CREATE TYPE "UnidadMedida" AS ENUM ('KG', 'G', 'L', 'ML', 'UNIDAD', 'PAQUETE');

-- CreateEnum
CREATE TYPE "EstadoRapido" AS ENUM ('LLENO', 'MEDIO', 'BAJO');

-- CreateEnum
CREATE TYPE "DificultadReceta" AS ENUM ('BASICA', 'INTERMEDIA', 'ELABORADA');

-- CreateEnum
CREATE TYPE "EpocaReceta" AS ENUM ('DIARIO', 'NAVIDAD', 'SEMANA_SANTA', 'FAMILIAR');

-- CreateEnum
CREATE TYPE "OrigenListaCompra" AS ENUM ('STOCK_BAJO', 'RECETA', 'MANUAL');

-- CreateEnum
CREATE TYPE "CategoriaGasto" AS ENUM ('ALIMENTOS', 'ASEO_LIMPIEZA', 'MASCOTAS', 'MIXTO');

-- CreateTable
CREATE TABLE "hogares" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "cantidadPersonasBase" INTEGER NOT NULL DEFAULT 1,
    "activarAseo" BOOLEAN NOT NULL DEFAULT true,
    "activarMascotas" BOOLEAN NOT NULL DEFAULT false,
    "monedaPrincipal" TEXT NOT NULL DEFAULT 'USD',
    "tasaCambioReferencia" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hogares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos" (
    "id" TEXT NOT NULL,
    "hogarId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "categoria" "CategoriaProducto" NOT NULL,
    "esComestible" BOOLEAN NOT NULL,
    "cantidadActual" DOUBLE PRECISION NOT NULL,
    "unidad" "UnidadMedida" NOT NULL,
    "stockMinimo" DOUBLE PRECISION NOT NULL,
    "estadoRapido" "EstadoRapido",
    "ultimoPrecioUnitario" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recetas" (
    "id" TEXT NOT NULL,
    "hogarId" TEXT,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "dificultad" "DificultadReceta" NOT NULL,
    "epoca" "EpocaReceta" NOT NULL,
    "porcionesBase" INTEGER NOT NULL,
    "pasos" TEXT[],
    "caloriasPorPorcion" INTEGER,
    "proteinas" DOUBLE PRECISION,
    "carbos" DOUBLE PRECISION,
    "grasas" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recetas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receta_ingredientes" (
    "id" TEXT NOT NULL,
    "recetaId" TEXT NOT NULL,
    "productoId" TEXT,
    "nombreIngrediente" TEXT NOT NULL,
    "cantidadRequerida" DOUBLE PRECISION NOT NULL,
    "unidad" "UnidadMedida" NOT NULL,

    CONSTRAINT "receta_ingredientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lista_compra_items" (
    "id" TEXT NOT NULL,
    "hogarId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "cantidadAComprar" DOUBLE PRECISION NOT NULL,
    "precioEstimadoUnitario" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "comprado" BOOLEAN NOT NULL DEFAULT false,
    "origen" "OrigenListaCompra" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lista_compra_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gastos" (
    "id" TEXT NOT NULL,
    "hogarId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "montoTotal" DOUBLE PRECISION NOT NULL,
    "categoria" "CategoriaGasto" NOT NULL,
    "detalle" JSONB NOT NULL,

    CONSTRAINT "gastos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "productos_hogarId_categoria_idx" ON "productos"("hogarId", "categoria");

-- CreateIndex
CREATE INDEX "productos_hogarId_esComestible_idx" ON "productos"("hogarId", "esComestible");

-- CreateIndex
CREATE UNIQUE INDEX "productos_hogarId_nombre_key" ON "productos"("hogarId", "nombre");

-- CreateIndex
CREATE INDEX "recetas_hogarId_idx" ON "recetas"("hogarId");

-- CreateIndex
CREATE INDEX "recetas_dificultad_epoca_idx" ON "recetas"("dificultad", "epoca");

-- CreateIndex
CREATE INDEX "receta_ingredientes_recetaId_idx" ON "receta_ingredientes"("recetaId");

-- CreateIndex
CREATE INDEX "receta_ingredientes_productoId_idx" ON "receta_ingredientes"("productoId");

-- CreateIndex
CREATE INDEX "receta_ingredientes_nombreIngrediente_idx" ON "receta_ingredientes"("nombreIngrediente");

-- CreateIndex
CREATE INDEX "lista_compra_items_hogarId_comprado_idx" ON "lista_compra_items"("hogarId", "comprado");

-- CreateIndex
CREATE INDEX "lista_compra_items_productoId_idx" ON "lista_compra_items"("productoId");

-- CreateIndex
CREATE INDEX "gastos_hogarId_fecha_idx" ON "gastos"("hogarId", "fecha");

-- CreateIndex
CREATE INDEX "gastos_hogarId_categoria_idx" ON "gastos"("hogarId", "categoria");

-- AddForeignKey
ALTER TABLE "productos" ADD CONSTRAINT "productos_hogarId_fkey" FOREIGN KEY ("hogarId") REFERENCES "hogares"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_hogarId_fkey" FOREIGN KEY ("hogarId") REFERENCES "hogares"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_ingredientes" ADD CONSTRAINT "receta_ingredientes_recetaId_fkey" FOREIGN KEY ("recetaId") REFERENCES "recetas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_ingredientes" ADD CONSTRAINT "receta_ingredientes_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_items" ADD CONSTRAINT "lista_compra_items_hogarId_fkey" FOREIGN KEY ("hogarId") REFERENCES "hogares"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_items" ADD CONSTRAINT "lista_compra_items_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_hogarId_fkey" FOREIGN KEY ("hogarId") REFERENCES "hogares"("id") ON DELETE CASCADE ON UPDATE CASCADE;
