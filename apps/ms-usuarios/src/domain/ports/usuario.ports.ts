import { RolUsuario } from '@lajulita/shared-contracts';
import { Usuario } from '../entities/usuario.entity';

export const USUARIO_REPOSITORY_PORT = Symbol('USUARIO_REPOSITORY_PORT');
export const PASSWORD_HASHER_PORT = Symbol('PASSWORD_HASHER_PORT');
export const TOKEN_SIGNER_PORT = Symbol('TOKEN_SIGNER_PORT');

export interface ListUsersFilter {
  rol?: RolUsuario;
  activo?: boolean;
  q?: string;
  page: number;
  limit: number;
}

export interface CreateUserData {
  nombre: string;
  username: string;
  passwordHash: string;
  rol: RolUsuario;
}

export interface UsuarioRepositoryPort {
  findByUsername(username: string): Promise<Usuario | null>;
  findById(id: string): Promise<Usuario | null>;
  countActiveAdmins(): Promise<number>;
  findAll(filter: ListUsersFilter): Promise<{ items: Usuario[]; total: number }>;
  create(data: CreateUserData): Promise<Usuario>;
  updateLoginSecurity(id: string, failedAttempts: number, lockedUntil: Date | null): Promise<void>;
  updateProfile(id: string, data: { nombre?: string; rol?: RolUsuario }): Promise<Usuario>;
  updateStatus(id: string, activo: boolean): Promise<Usuario>;
  updatePassword(id: string, passwordHash: string, mustChangePassword: boolean): Promise<Usuario>;
}

export interface PasswordHasherPort {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

export interface TokenPayload {
  sub: string;
  username: string;
  nombre: string;
  rol: RolUsuario;
}

export interface TokenSignerPort {
  sign(payload: TokenPayload): Promise<string>;
}
