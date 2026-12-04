import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RolUsuario } from '@lajulita/shared-contracts';

export interface TokenPayload {
  sub: string;
  username: string;
  nombre: string;
  rol: RolUsuario;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TokenPayload => {
    const request = ctx.switchToHttp().getRequest<{ user: TokenPayload }>();
    return request.user;
  },
);
