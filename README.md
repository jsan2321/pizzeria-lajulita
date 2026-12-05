# Pizzería "La Julita" — Plataforma de Gestión de Pedidos y POS

Plataforma web para la gestión integral de pedidos de **Pizzería La Julita** (Chincha Alta), diseñada con **Arquitectura Hexagonal** y **Microservicios** orientados a eventos. Cubre desde el catálogo público web y seguimiento en línea hasta la operación interna de **Caja / POS**, **Cocina (KDS en tiempo real)**, **Historial con auditoría** y **Dashboard comercial**.

---

## Arquitectura del Sistema

El monorepo (`npm workspaces`) está organizado en:

| Componente | Descripción | Puerto | Base de Datos |
|---|---|---|---|
| `apps/frontend` | SPA en React + Vite + TypeScript + Tailwind CSS (Mobile-First) | `5173` (Nginx `80`) | — |
| `apps/api-gateway` | Fachada REST + SSE con JWT, RBAC, Helmet, CORS y Rate Limiting | `3000` (`/api/docs` Swagger) | — |
| `apps/ms-usuarios` | Autenticación JWT, gestión de personal y roles (`ADMIN`, `CAJERO`, `COCINA`) | `3001` (interno) | `db_usuarios` |
| `apps/ms-catalogo` | Carta, categorías, adicionales, disponibilidad diaria y horarios | `3002` (interno) | `db_catalogo` |
| `apps/ms-pedidos` | Pedidos Web/POS, reglas de pago (`YAPE`/`EFECTIVO`), auditoría y reportes | `3003` (interno) | `db_pedidos` |
| `apps/ms-notificaciones` | Consumidor RabbitMQ, alertas en tiempo real vía SSE y enlaces WhatsApp | `3004` (interno) | `db_notificaciones` |
| `packages/shared-contracts` | Contratos, enums y tipos TypeScript compartidos | — | — |

### Stack Tecnológico
- **Backend:** Node.js 20+, NestJS 10, Prisma ORM 5, PostgreSQL 16 (4 bases independientes), RabbitMQ 3.
- **Frontend:** React, TypeScript, Vite, Tailwind CSS.
- **Infraestructura:** Docker, Docker Compose, Nginx (y configuración base en `apps/frontend/wrangler.jsonc` para Cloudflare Workers Static Assets).

---

## Puesta en Marcha con Docker Compose

### 1. Configurar variables de entorno
Desde la carpeta `pizzeria-lajulita/`:

```bash
cp .env.example .env
```

Ajusta en `.env` las credenciales y, si despliegas en un servidor remoto o VM, actualiza `CORS_ORIGIN` y `VITE_API_BASE_URL` con la URL o IP correspondiente.

### 2. Construir y levantar los 8 contenedores
```bash
docker compose up -d --build
```

Esto levanta `postgres`, `rabbitmq`, los 4 microservicios (`ms-usuarios`, `ms-catalogo`, `ms-pedidos`, `ms-notificaciones`), `api-gateway` y `frontend`. El script `infra/postgres/init-dbs.sql` crea automáticamente las 4 bases de datos y habilita `unaccent` en `db_catalogo`.

### 3. Inicializar esquemas Prisma y datos base (primera vez)
```bash
docker exec julita_ms_usuarios npx prisma db push --schema=apps/ms-usuarios/prisma/schema.prisma
docker exec julita_ms_catalogo npx prisma db push --schema=apps/ms-catalogo/prisma/schema.prisma
docker exec julita_ms_pedidos npx prisma db push --schema=apps/ms-pedidos/prisma/schema.prisma
docker exec julita_ms_notificaciones npx prisma db push --schema=apps/ms-notificaciones/prisma/schema.prisma

docker exec julita_ms_usuarios npx tsx apps/ms-usuarios/prisma/seed.ts
docker exec julita_ms_catalogo npx tsx apps/ms-catalogo/prisma/seed.ts
```

### 4. Accesos
- **Aplicación Web (Clientes y Personal):** `http://localhost:5173`
- **API Gateway (Swagger):** `http://localhost:3000/api/docs`

---

## Usuarios Iniciales (Seed)

| Usuario | Contraseña | Rol | Observación |
|---|---|---|---|
| `admin` | `julita2026` | `ADMIN` | Acceso completo |
| `mcastro` | `caja2026` | `CAJERO` | Bandeja, POS, Historial y KDS |
| `pquispe` | `cocina2026` | `COCINA` | Cola de Cocina KDS |
| `lramirez` | `temporal123` | `CAJERO` | Requiere cambio de contraseña al primer ingreso |

---

## Pruebas y Compilación Local

```bash
# Compilar contratos compartidos
npm run build:contracts

# Pruebas unitarias por microservicio
npm test --workspace=apps/ms-usuarios
npm test --workspace=apps/ms-catalogo
npm test --workspace=apps/ms-pedidos
npm test --workspace=apps/ms-notificaciones

# Build de producción del frontend
npm run build --workspace=apps/frontend
```
