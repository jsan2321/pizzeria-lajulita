import { Injectable } from '@nestjs/common';
import { RolUsuarioDb, User as PrismaUser } from '.prisma/client-usuarios';
import { RolUsuario } from '@lajulita/shared-contracts';
import { Usuario } from '../../domain/entities/usuario.entity';
import {
  CreateUserData,
  ListUsersFilter,
  UsuarioRepositoryPort,
} from '../../domain/ports/usuario.ports';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaUsuarioRepository implements UsuarioRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  private toDomain(row: PrismaUser): Usuario {
    return new Usuario({
      id: row.id,
      nombre: row.nombre,
      username: row.username,
      passwordHash: row.passwordHash,
      rol: row.rol as RolUsuario,
      activo: row.activo,
      mustChangePassword: row.mustChangePassword,
      failedAttempts: row.failedAttempts,
      lockedUntil: row.lockedUntil,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async findById(id: string): Promise<Usuario | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByUsername(username: string): Promise<Usuario | null> {
    const row = await this.prisma.user.findUnique({ where: { username } });
    return row ? this.toDomain(row) : null;
  }

  async countActiveAdmins(): Promise<number> {
    return this.prisma.user.count({
      where: { rol: RolUsuarioDb.ADMIN, activo: true },
    });
  }

  async findAll(filter: ListUsersFilter): Promise<{ items: Usuario[]; total: number }> {
    const where = {
      ...(filter.rol ? { rol: filter.rol as RolUsuarioDb } : {}),
      ...(typeof filter.activo === 'boolean' ? { activo: filter.activo } : {}),
      ...(filter.q
        ? {
            OR: [
              { nombre: { contains: filter.q, mode: 'insensitive' as const } },
              { username: { contains: filter.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items: rows.map((r) => this.toDomain(r)), total };
  }

  async create(data: CreateUserData): Promise<Usuario> {
    const row = await this.prisma.user.create({
      data: {
        nombre: data.nombre,
        username: data.username,
        passwordHash: data.passwordHash,
        rol: data.rol as RolUsuarioDb,
        activo: true,
        mustChangePassword: true,
      },
    });
    return this.toDomain(row);
  }

  async updateLoginSecurity(
    id: string,
    failedAttempts: number,
    lockedUntil: Date | null,
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { failedAttempts, lockedUntil },
    });
  }

  async updateProfile(
    id: string,
    data: { nombre?: string; rol?: RolUsuario },
  ): Promise<Usuario> {
    const row = await this.prisma.user.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined ? { nombre: data.nombre } : {}),
        ...(data.rol !== undefined ? { rol: data.rol as RolUsuarioDb } : {}),
      },
    });
    return this.toDomain(row);
  }

  async updateStatus(id: string, activo: boolean): Promise<Usuario> {
    const row = await this.prisma.user.update({
      where: { id },
      data: { activo },
    });
    return this.toDomain(row);
  }

  async updatePassword(
    id: string,
    passwordHash: string,
    mustChangePassword: boolean,
  ): Promise<Usuario> {
    const row = await this.prisma.user.update({
      where: { id },
      data: { passwordHash, mustChangePassword },
    });
    return this.toDomain(row);
  }
}
