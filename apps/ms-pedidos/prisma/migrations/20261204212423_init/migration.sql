-- CreateEnum
CREATE TYPE "OrigenPedidoDb" AS ENUM ('WEB', 'WHATSAPP', 'TELEFONO', 'LOCAL');

-- CreateEnum
CREATE TYPE "ModalidadAtencionDb" AS ENUM ('RECOJO', 'DELIVERY', 'EN_LOCAL');

-- CreateEnum
CREATE TYPE "EstadoPedidoDb" AS ENUM ('PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "MetodoPagoDb" AS ENUM ('YAPE', 'EFECTIVO');

-- CreateEnum
CREATE TYPE "MomentoPagoDb" AS ENUM ('ANTICIPADO', 'AL_RECOGER', 'AL_FINALIZAR_CONSUMO');

-- CreateEnum
CREATE TYPE "EstadoPagoDb" AS ENUM ('PENDIENTE', 'CONFIRMADO', 'ANULADO', 'DEVUELTO');

-- CreateTable
CREATE TABLE "customer_profiles" (
    "id" UUID NOT NULL,
    "celular" VARCHAR(15) NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "ultima_direccion" VARCHAR(255),
    "ultima_referencia" VARCHAR(255),
    "anonimizado" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "correlativo" SERIAL NOT NULL,
    "codigo" VARCHAR(20) NOT NULL,
    "customer_profile_id" UUID,
    "origen" "OrigenPedidoDb" NOT NULL,
    "modalidad" "ModalidadAtencionDb" NOT NULL,
    "estado" "EstadoPedidoDb" NOT NULL DEFAULT 'PENDIENTE',
    "cliente_nombre_snapshot" VARCHAR(120) NOT NULL,
    "cliente_celular_snapshot" VARCHAR(15),
    "direccion_snapshot" VARCHAR(255),
    "referencia_snapshot" VARCHAR(255),
    "mesa" VARCHAR(30),
    "total" DECIMAL(10,2) NOT NULL,
    "modificado_para_cocina" BOOLEAN NOT NULL DEFAULT false,
    "nota_modificacion" VARCHAR(255),
    "requiere_ajuste_pago" BOOLEAN NOT NULL DEFAULT false,
    "motivo_cancelacion" VARCHAR(255),
    "cancelado_por_id" UUID,
    "cancelado_por_nombre" VARCHAR(120),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmado_en" TIMESTAMP(3),
    "en_preparacion_en" TIMESTAMP(3),
    "listo_en" TIMESTAMP(3),
    "entregado_en" TIMESTAMP(3),
    "cancelado_en" TIMESTAMP(3),

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "presentation_id" UUID NOT NULL,
    "category_id" UUID,
    "nombre_snapshot" VARCHAR(120) NOT NULL,
    "presentacion_snapshot" VARCHAR(60) NOT NULL,
    "precio_base_snapshot" DECIMAL(10,2) NOT NULL,
    "ingredientes_removidos" TEXT[],
    "adicionales_snapshot" JSONB NOT NULL,
    "observaciones" VARCHAR(255),
    "cantidad" INTEGER NOT NULL,
    "precio_unitario_snapshot" DECIMAL(10,2) NOT NULL,
    "subtotal" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "metodo" "MetodoPagoDb" NOT NULL,
    "momento" "MomentoPagoDb" NOT NULL,
    "estado" "EstadoPagoDb" NOT NULL DEFAULT 'PENDIENTE',
    "monto" DECIMAL(10,2) NOT NULL,
    "referencia_yape" VARCHAR(80),
    "motivo_anulacion" VARCHAR(255),
    "motivo_devolucion" VARCHAR(255),
    "registrado_por_id" UUID,
    "confirmado_por_id" UUID,
    "confirmado_por_nombre" VARCHAR(120),
    "confirmado_en" TIMESTAMP(3),
    "devuelto_en" TIMESTAMP(3),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_audit_logs" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "accion" VARCHAR(60) NOT NULL,
    "estado_origen" VARCHAR(30),
    "estado_destino" VARCHAR(30),
    "usuario_id" UUID,
    "usuario_nombre" VARCHAR(120) NOT NULL,
    "motivo" VARCHAR(255),
    "detalle" TEXT,
    "ocurrido_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "customer_profiles_celular_key" ON "customer_profiles"("celular");

-- CreateIndex
CREATE UNIQUE INDEX "orders_codigo_key" ON "orders"("codigo");

-- CreateIndex
CREATE INDEX "orders_estado_creado_en_idx" ON "orders"("estado", "creado_en");

-- CreateIndex
CREATE INDEX "orders_estado_confirmado_en_idx" ON "orders"("estado", "confirmado_en");

-- CreateIndex
CREATE INDEX "orders_cliente_celular_snapshot_idx" ON "orders"("cliente_celular_snapshot");

-- CreateIndex
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "payments_order_id_estado_idx" ON "payments"("order_id", "estado");

-- CreateIndex
CREATE INDEX "order_audit_logs_order_id_ocurrido_en_idx" ON "order_audit_logs"("order_id", "ocurrido_en");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_profile_id_fkey" FOREIGN KEY ("customer_profile_id") REFERENCES "customer_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_audit_logs" ADD CONSTRAINT "order_audit_logs_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
