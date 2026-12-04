import { Module } from '@nestjs/common';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
  TOKEN_SIGNER_PORT,
  TokenSignerPort,
  USUARIO_REPOSITORY_PORT,
  UsuarioRepositoryPort,
} from '../../../domain/ports/usuario.ports';
import { AuthController } from './auth.controller';

@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: AuthUseCases,
      useFactory: (
        repo: UsuarioRepositoryPort,
        hasher: PasswordHasherPort,
        tokens: TokenSignerPort,
      ) => new AuthUseCases(repo, hasher, tokens),
      inject: [USUARIO_REPOSITORY_PORT, PASSWORD_HASHER_PORT, TOKEN_SIGNER_PORT],
    },
  ],
})
export class AuthModule {}
