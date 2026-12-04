import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import {
  PASSWORD_HASHER_PORT,
  TOKEN_SIGNER_PORT,
} from '../../domain/ports/usuario.ports';
import { authConfig } from '../config/auth.config';
import { BcryptAdapter } from './bcrypt.adapter';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { JwtTokenAdapter } from './jwt-token.adapter';

const cfg = authConfig();

@Global()
@Module({
  imports: [
    JwtModule.register({
      secret: cfg.jwtSecret,
      signOptions: { expiresIn: cfg.jwtExpiresIn },
    }),
  ],
  providers: [
    { provide: PASSWORD_HASHER_PORT, useClass: BcryptAdapter },
    { provide: TOKEN_SIGNER_PORT, useClass: JwtTokenAdapter },
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [
    JwtModule,
    PASSWORD_HASHER_PORT,
    TOKEN_SIGNER_PORT,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class SecurityModule {}
