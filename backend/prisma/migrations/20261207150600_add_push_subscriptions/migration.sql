-- CreateTable
CREATE TABLE "push_subscriptions" (
    "id" TEXT NOT NULL,
    "hogarId" TEXT NOT NULL,
    "miembroId" TEXT,
    "authUserId" TEXT,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_hogarId_idx" ON "push_subscriptions"("hogarId");

-- CreateIndex
CREATE INDEX "push_subscriptions_miembroId_idx" ON "push_subscriptions"("miembroId");

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_hogarId_fkey" FOREIGN KEY ("hogarId") REFERENCES "hogares"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_miembroId_fkey" FOREIGN KEY ("miembroId") REFERENCES "miembros_hogar"("id") ON DELETE SET NULL ON UPDATE CASCADE;
