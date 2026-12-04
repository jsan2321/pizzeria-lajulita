import { RolUsuario } from '@lajulita/shared-contracts';
import { DomainException } from '../../domain/exceptions/domain.exception';
import { ListUsersFilter, PasswordHasherPort, UsuarioRepositoryPort } from '../../domain/ports/usuario.ports';

export class UsersUseCases {
  constructor(
    private readonly repo: UsuarioRepositoryPort,
    private readonly hasher: PasswordHasherPort,
  ) {}

  public async list(filter: ListUsersFilter) {
    const { items, total } = await this.repo.findAll(filter);
    return {
      items: items.map((u) => u.toPublicView()),
      total,
      page: filter.page,
      limit: filter.limit,
    };
  }

  public async create(input: { nombre: string; username: string; tempPassword: string; rol: RolUsuario }) {
    const username = input.username.trim().toLowerCase();
    const existing = await this.repo.findByUsername(username);
    if (existing) {
      throw new DomainException('CONFLICT', `El nombre de usuario "${username}" ya está registrado.`);
    }
    if (input.tempPassword.length < 8) {
      throw new DomainException('BAD_REQUEST', 'La contraseña temporal debe tener al menos 8 caracteres.');
    }
    const passwordHash = await this.hasher.hash(input.tempPassword);
    const created = await this.repo.create({
      nombre: input.nombre.trim(),
      username,
      passwordHash,
      rol: input.rol,
    });
    return created.toPublicView();
  }

  public async updateProfile(id: string, data: { nombre?: string; rol?: RolUsuario }) {
    const target = await this.repo.findById(id);
    if (!target) {
      throw new DomainException('NOT_FOUND', 'Usuario no encontrado.');
    }
    if (target.rol === RolUsuario.ADMIN && data.rol && data.rol !== RolUsuario.ADMIN && target.activo) {
      const admins = await this.repo.countActiveAdmins();
      if (admins <= 1) {
        throw new DomainException(
          'BAD_REQUEST',
          'No es posible retirar el rol de Administrador al único administrador activo del sistema.',
        );
      }
    }
    const updated = await this.repo.updateProfile(id, {
      nombre: data.nombre?.trim(),
      rol: data.rol,
    });
    return updated.toPublicView();
  }

  public async toggleStatus(id: string, activo: boolean, actorUserId: string) {
    if (id === actorUserId && !activo) {
      throw new DomainException('BAD_REQUEST', 'No puedes desactivar tu propia cuenta mientras tienes sesión activa.');
    }
    const target = await this.repo.findById(id);
    if (!target) {
      throw new DomainException('NOT_FOUND', 'Usuario no encontrado.');
    }
    if (!activo && target.rol === RolUsuario.ADMIN && target.activo) {
      const admins = await this.repo.countActiveAdmins();
      if (admins <= 1) {
        throw new DomainException(
          'BAD_REQUEST',
          'No es posible desactivar al último administrador activo del sistema.',
        );
      }
    }
    const updated = await this.repo.updateStatus(id, activo);
    return updated.toPublicView();
  }

  public async resetTempPassword(id: string, tempPassword: string) {
    if (tempPassword.length < 8) {
      throw new DomainException('BAD_REQUEST', 'La contraseña temporal debe tener al menos 8 caracteres.');
    }
    const target = await this.repo.findById(id);
    if (!target) {
      throw new DomainException('NOT_FOUND', 'Usuario no encontrado.');
    }
    const hash = await this.hasher.hash(tempPassword);
    const updated = await this.repo.updatePassword(id, hash, true);
    await this.repo.updateLoginSecurity(id, 0, null);
    return updated.toPublicView();
  }
}
