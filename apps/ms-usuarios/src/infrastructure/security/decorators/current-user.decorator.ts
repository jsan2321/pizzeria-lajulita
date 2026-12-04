import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { TokenPayload } from '../../../domain/ports/usuario.ports';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TokenPayload => {
    const request = ctx.switchToHttp().getRequest<{ user: TokenPayload }>();
    return request.user;
  },
);
