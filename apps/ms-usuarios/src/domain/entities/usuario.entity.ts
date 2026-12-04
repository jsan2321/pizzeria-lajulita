import { RolUsuario } from '@lajulita/shared-contracts';

export interface UsuarioProps {
  id: string;
  nombre: string;
  username: string;
  passwordHash: string;
  rol: RolUsuario;
  activo: boolean;
  mustChangePassword: boolean;
  failedAttempts: number;
  lockedUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Usuario {
  constructor(private readonly props: UsuarioProps) {}

  get id(): string { return this.props.id; }
  get nombre(): string { return this.props.nombre; }
  get username(): string { return this.props.username; }
  get passwordHash(): string { return this.props.passwordHash; }
  get rol(): RolUsuario { return this.props.rol; }
  get activo(): boolean { return this.props.activo; }
  get mustChangePassword(): boolean { return this.props.mustChangePassword; }
  get failedAttempts(): number { return this.props.failedAttempts; }
  get lockedUntil(): Date | null { return this.props.lockedUntil; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  public estaBloqueado(ahora: Date = new Date()): boolean {
    return Boolean(this.props.lockedUntil && this.props.lockedUntil.getTime() > ahora.getTime());
  }

  public minutosRestantesBloqueo(ahora: Date = new Date()): number {
    if (!this.estaBloqueado(ahora) || !this.props.lockedUntil) return 0;
    return Math.max(1, Math.ceil((this.props.lockedUntil.getTime() - ahora.getTime()) / 60000));
  }

  public registrarIntentoFallido(ahora: Date = new Date()): { intentos: number; bloqueadoHasta: Date | null } {
    const base = this.props.lockedUntil && this.props.lockedUntil.getTime() <= ahora.getTime()
      ? 0
      : this.props.failedAttempts;
    const intentos = base + 1;
    const bloqueadoHasta = intentos >= 5 ? new Date(ahora.getTime() + 15 * 60000) : null;
    this.props.failedAttempts = intentos;
    this.props.lockedUntil = bloqueadoHasta;
    return { intentos, bloqueadoHasta };
  }

  public limpiarIntentosFallidos(): void {
    this.props.failedAttempts = 0;
    this.props.lockedUntil = null;
  }

  public toPublicView() {
    return {
      id: this.props.id,
      nombre: this.props.nombre,
      username: this.props.username,
      rol: this.props.rol,
      activo: this.props.activo,
      mustChangePassword: this.props.mustChangePassword,
      createdAt: this.props.createdAt,
      updatedAt: this.props.updatedAt,
    };
  }
}
