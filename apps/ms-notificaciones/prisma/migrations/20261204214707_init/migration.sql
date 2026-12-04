-- CreateEnum
CREATE TYPE "TargetRoleDb" AS ENUM ('CAJERO', 'COCINA', 'ADMIN');

-- CreateTable
CREATE TABLE "processed_events" (
    "event_id" UUID NOT NULL,
    "event_type" VARCHAR(80) NOT NULL,
    "processed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "processed_events_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "notification_alerts" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "order_codigo" VARCHAR(20) NOT NULL,
    "target_role" "TargetRoleDb" NOT NULL,
    "titulo" VARCHAR(120) NOT NULL,
    "mensaje" TEXT NOT NULL,
    "leida" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "notification_alerts_event_id_key" ON "notification_alerts"("event_id");

-- CreateIndex
CREATE INDEX "notification_alerts_target_role_created_at_idx" ON "notification_alerts"("target_role", "created_at");
