import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { RolUsuario } from '@lajulita/shared-contracts';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

export interface TokenPayload {
  sub: string;
  username: string;
  nombre: string;
  rol: RolUsuario;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{
      path?: string;
      headers: { authorization?: string };
      query?: { token?: string };
      user?: TokenPayload;
    }>();

    const authHeader = request.headers.authorization;
    let token: string | undefined;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (
      request.path?.endsWith('/notifications/stream') &&
      request.query?.token
    ) {
      token = request.query.token.trim();
    }

    if (!token) {
      throw new UnauthorizedException('Token Bearer requerido.');
    }

    try {
      request.user = await this.jwtService.verifyAsync<TokenPayload>(token);
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado.');
    }
  }
}
