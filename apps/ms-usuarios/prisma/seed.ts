import { PrismaClient, RolUsuarioDb } from '.prisma/client-usuarios';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const saltRounds = 10;
  const users = [
    {
      nombre: 'Carlos Delgado',
      username: 'admin',
      passwordPlain: 'julita2026',
      rol: RolUsuarioDb.ADMIN,
      activo: true,
      mustChangePassword: false,
    },
    {
      nombre: 'María Castro',
      username: 'mcastro',
      passwordPlain: 'caja2026',
      rol: RolUsuarioDb.CAJERO,
      activo: true,
      mustChangePassword: false,
    },
    {
      nombre: 'Pedro Quispe',
      username: 'pquispe',
      passwordPlain: 'cocina2026',
      rol: RolUsuarioDb.COCINA,
      activo: true,
      mustChangePassword: false,
    },
    {
      nombre: 'Lucía Ramírez',
      username: 'lramirez',
      passwordPlain: 'temporal123',
      rol: RolUsuarioDb.CAJERO,
      activo: true,
      mustChangePassword: true,
    },
  ];

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.passwordPlain, saltRounds);
    await prisma.user.upsert({
      where: { username: u.username },
      update: {
        nombre: u.nombre,
        rol: u.rol,
        activo: u.activo,
      },
      create: {
        nombre: u.nombre,
        username: u.username,
        passwordHash,
        rol: u.rol,
        activo: u.activo,
        mustChangePassword: u.mustChangePassword,
      },
    });
  }

  console.log('[ms-usuarios] Seed completado: admin, mcastro, pquispe, lramirez.');
}

main()
  .catch((err) => {
    console.error('[ms-usuarios] Error en seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
