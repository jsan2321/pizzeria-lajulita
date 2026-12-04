import { DomainException } from '../../domain/exceptions/domain.exception';
import {
  PasswordHasherPort,
  TokenSignerPort,
  UsuarioRepositoryPort,
} from '../../domain/ports/usuario.ports';

export class AuthUseCases {
  constructor(
    private readonly repo: UsuarioRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly tokens: TokenSignerPort,
  ) {}

  public async login(username: string, password: string) {
    const cleanUsername = username.trim().toLowerCase();
    const user = await this.repo.findByUsername(cleanUsername);

    if (!user) {
      throw new DomainException('UNAUTHORIZED', 'Usuario o contraseña incorrectos.', 'INVALID_CREDENTIALS');
    }

    const now = new Date();
    if (user.estaBloqueado(now)) {
      const mins = user.minutosRestantesBloqueo(now);
      throw new DomainException(
        'LOCKED',
        `Cuenta bloqueada temporalmente por múltiples intentos fallidos. Intenta nuevamente en ${mins} min.`,
        'ACCOUNT_LOCKED',
      );
    }

    if (!user.activo) {
      throw new DomainException('UNAUTHORIZED', 'Usuario o contraseña incorrectos.', 'INVALID_CREDENTIALS');
    }

    const valid = await this.hasher.compare(password, user.passwordHash);
    if (!valid) {
      const res = user.registrarIntentoFallido(now);
      await this.repo.updateLoginSecurity(user.id, res.intentos, res.bloqueadoHasta);
      if (res.bloqueadoHasta) {
        throw new DomainException(
          'LOCKED',
          'Se alcanzaron 5 intentos fallidos consecutivos. La cuenta fue bloqueada durante 15 minutos.',
          'ACCOUNT_LOCKED',
        );
      }
      throw new DomainException('UNAUTHORIZED', 'Usuario o contraseña incorrectos.', 'INVALID_CREDENTIALS');
    }

    if (user.failedAttempts > 0 || user.lockedUntil) {
      user.limpiarIntentosFallidos();
      await this.repo.updateLoginSecurity(user.id, 0, null);
    }

    const accessToken = await this.tokens.sign({
      sub: user.id,
      username: user.username,
      nombre: user.nombre,
      rol: user.rol,
    });

    return {
      accessToken,
      user: user.toPublicView(),
    };
  }

  public async changeOwnPassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.repo.findById(userId);
    if (!user) {
      throw new DomainException('NOT_FOUND', 'Cuenta de usuario no encontrada.');
    }

    const matches = await this.hasher.compare(currentPassword, user.passwordHash);
    if (!matches) {
      throw new DomainException('BAD_REQUEST', 'La contraseña actual ingresada no es correcta.');
    }

    if (newPassword.length < 8) {
      throw new DomainException('BAD_REQUEST', 'La nueva contraseña debe tener al menos 8 caracteres.');
    }

    if (currentPassword === newPassword) {
      throw new DomainException('BAD_REQUEST', 'La nueva contraseña debe ser diferente a la anterior.');
    }

    const hash = await this.hasher.hash(newPassword);
    const updated = await this.repo.updatePassword(user.id, hash, false);
    return updated.toPublicView();
  }

  public async getMe(userId: string) {
    const user = await this.repo.findById(userId);
    if (!user || !user.activo) {
      throw new DomainException('UNAUTHORIZED', 'Sesión no válida o cuenta desactivada.');
    }
    return user.toPublicView();
  }
}
