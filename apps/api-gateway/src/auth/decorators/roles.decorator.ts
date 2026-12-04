import { SetMetadata } from '@nestjs/common';
import { RolUsuario } from '@lajulita/shared-contracts';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: RolUsuario[]) => SetMetadata(ROLES_KEY, roles);
