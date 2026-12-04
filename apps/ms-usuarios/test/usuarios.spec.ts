import { RolUsuario } from '@lajulita/shared-contracts';
import { AuthUseCases } from '../src/application/use-cases/auth.use-cases';
import { UsersUseCases } from '../src/application/use-cases/users.use-cases';
import { Usuario } from '../src/domain/entities/usuario.entity';
import { DomainException } from '../src/domain/exceptions/domain.exception';
import {
  CreateUserData,
  ListUsersFilter,
  PasswordHasherPort,
  TokenPayload,
  TokenSignerPort,
  UsuarioRepositoryPort,
} from '../src/domain/ports/usuario.ports';

class InMemoryUsuarioRepo implements UsuarioRepositoryPort {
  public items: Usuario[] = [];

  async findById(id: string): Promise<Usuario | null> {
    return this.items.find((u) => u.id === id) ?? null;
  }

  async findByUsername(username: string): Promise<Usuario | null> {
    return this.items.find((u) => u.username === username) ?? null;
  }

  async countActiveAdmins(): Promise<number> {
    return this.items.filter((u) => u.rol === RolUsuario.ADMIN && u.activo).length;
  }

  async findAll(filter: ListUsersFilter): Promise<{ items: Usuario[]; total: number }> {
    const filtered = this.items.filter(
      (u) =>
        (!filter.rol || u.rol === filter.rol) &&
        (filter.activo === undefined || u.activo === filter.activo),
    );
    return { items: filtered, total: filtered.length };
  }

  async create(data: CreateUserData): Promise<Usuario> {
    const user = new Usuario({
      id: `usr-${this.items.length + 1}`,
      nombre: data.nombre,
      username: data.username,
      passwordHash: data.passwordHash,
      rol: data.rol,
      activo: true,
      mustChangePassword: true,
      failedAttempts: 0,
      lockedUntil: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    this.items.push(user);
    return user;
  }

  async updateLoginSecurity(
    id: string,
    failedAttempts: number,
    lockedUntil: Date | null,
  ): Promise<void> {
    const idx = this.items.findIndex((u) => u.id === id);
    const c = this.items[idx];
    this.items[idx] = new Usuario({
      id: c.id,
      nombre: c.nombre,
      username: c.username,
      passwordHash: c.passwordHash,
      rol: c.rol,
      activo: c.activo,
      mustChangePassword: c.mustChangePassword,
      failedAttempts,
      lockedUntil,
      createdAt: c.createdAt,
      updatedAt: new Date(),
    });
  }

  async updateProfile(
    id: string,
    data: { nombre?: string; rol?: RolUsuario },
  ): Promise<Usuario> {
    const idx = this.items.findIndex((u) => u.id === id);
    const c = this.items[idx];
    const updated = new Usuario({
      id: c.id,
      nombre: data.nombre ?? c.nombre,
      username: c.username,
      passwordHash: c.passwordHash,
      rol: data.rol ?? c.rol,
      activo: c.activo,
      mustChangePassword: c.mustChangePassword,
      failedAttempts: c.failedAttempts,
      lockedUntil: c.lockedUntil,
      createdAt: c.createdAt,
      updatedAt: new Date(),
    });
    this.items[idx] = updated;
    return updated;
  }

  async updateStatus(id: string, activo: boolean): Promise<Usuario> {
    const idx = this.items.findIndex((u) => u.id === id);
    const c = this.items[idx];
    const updated = new Usuario({
      id: c.id,
      nombre: c.nombre,
      username: c.username,
      passwordHash: c.passwordHash,
      rol: c.rol,
      activo,
      mustChangePassword: c.mustChangePassword,
      failedAttempts: c.failedAttempts,
      lockedUntil: c.lockedUntil,
      createdAt: c.createdAt,
      updatedAt: new Date(),
    });
    this.items[idx] = updated;
    return updated;
  }

  async updatePassword(
    id: string,
    passwordHash: string,
    mustChangePassword: boolean,
  ): Promise<Usuario> {
    const idx = this.items.findIndex((u) => u.id === id);
    const c = this.items[idx];
    const updated = new Usuario({
      id: c.id,
      nombre: c.nombre,
      username: c.username,
      passwordHash,
      rol: c.rol,
      activo: c.activo,
      mustChangePassword,
      failedAttempts: c.failedAttempts,
      lockedUntil: c.lockedUntil,
      createdAt: c.createdAt,
      updatedAt: new Date(),
    });
    this.items[idx] = updated;
    return updated;
  }
}

class FakeHasher implements PasswordHasherPort {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed:${plain}`;
  }
}

class FakeTokenSigner implements TokenSignerPort {
  async sign(payload: TokenPayload): Promise<string> {
    return `token:${payload.sub}:${payload.rol}`;
  }
}

describe('ms-usuarios UseCases', () => {
  let repo: InMemoryUsuarioRepo;
  let hasher: FakeHasher;
  let tokens: FakeTokenSigner;
  let authUseCases: AuthUseCases;
  let usersUseCases: UsersUseCases;

  beforeEach(async () => {
    repo = new InMemoryUsuarioRepo();
    hasher = new FakeHasher();
    tokens = new FakeTokenSigner();
    authUseCases = new AuthUseCases(repo, hasher, tokens);
    usersUseCases = new UsersUseCases(repo, hasher);

    await repo.create({
      nombre: 'Admin Principal',
      username: 'admin',
      passwordHash: await hasher.hash('julita2026'),
      rol: RolUsuario.ADMIN,
    });
  });

  it('locks account for 15 minutes after 5 failed login attempts', async () => {
    for (let i = 0; i < 4; i++) {
      await expect(authUseCases.login('admin', 'wrongpass')).rejects.toThrow(
        DomainException,
      );
    }

    await expect(authUseCases.login('admin', 'wrongpass')).rejects.toMatchObject({
      kind: 'LOCKED',
    });

    await expect(authUseCases.login('admin', 'julita2026')).rejects.toMatchObject({
      kind: 'LOCKED',
    });
  });

  it('prevents deactivating the last active ADMIN', async () => {
    const cajero = await usersUseCases.create({
      nombre: 'María Castro',
      username: 'mcastro',
      tempPassword: 'password123',
      rol: RolUsuario.CAJERO,
    });

    await expect(
      usersUseCases.toggleStatus('usr-1', false, cajero.id),
    ).rejects.toMatchObject({
      kind: 'BAD_REQUEST',
    });
  });

  it('prevents an admin from deactivating their own account', async () => {
    await usersUseCases.create({
      nombre: 'Segundo Admin',
      username: 'admin2',
      tempPassword: 'password123',
      rol: RolUsuario.ADMIN,
    });

    await expect(
      usersUseCases.toggleStatus('usr-1', false, 'usr-1'),
    ).rejects.toMatchObject({
      kind: 'BAD_REQUEST',
    });
  });

  it('requires at least 8 characters when changing own password', async () => {
    await expect(
      authUseCases.changeOwnPassword('usr-1', 'julita2026', 'short'),
    ).rejects.toMatchObject({
      kind: 'BAD_REQUEST',
    });
  });
});
