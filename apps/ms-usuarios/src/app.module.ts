import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthUseCases } from './application/use-cases/auth.use-cases';
import { UsersUseCases } from './application/use-cases/users.use-cases';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
  TOKEN_SIGNER_PORT,
  TokenSignerPort,
  USUARIO_REPOSITORY_PORT,
  UsuarioRepositoryPort,
} from './domain/ports/usuario.ports';
import { AuthController } from './infrastructure/http/auth.controller';
import { UsersController } from './infrastructure/http/users.controller';
import { PrismaService } from './infrastructure/persistence/prisma.service';
import { PrismaUsuarioRepository } from './infrastructure/persistence/prisma-usuario.repository';
import { BcryptAdapter } from './infrastructure/security/bcrypt.adapter';
import { JwtTokenAdapter } from './infrastructure/security/jwt-token.adapter';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'julita_dev_jwt_secret_2026',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
    }),
  ],
  controllers: [AuthController, UsersController],
  providers: [
    PrismaService,
    {
      provide: USUARIO_REPOSITORY_PORT,
      useClass: PrismaUsuarioRepository,
    },
    {
      provide: PASSWORD_HASHER_PORT,
      useClass: BcryptAdapter,
    },
    {
      provide: TOKEN_SIGNER_PORT,
      useClass: JwtTokenAdapter,
    },
    {
      provide: AuthUseCases,
      useFactory: (
        repo: UsuarioRepositoryPort,
        hasher: PasswordHasherPort,
        tokens: TokenSignerPort,
      ) => new AuthUseCases(repo, hasher, tokens),
      inject: [USUARIO_REPOSITORY_PORT, PASSWORD_HASHER_PORT, TOKEN_SIGNER_PORT],
    },
    {
      provide: UsersUseCases,
      useFactory: (repo: UsuarioRepositoryPort, hasher: PasswordHasherPort) =>
        new UsersUseCases(repo, hasher),
      inject: [USUARIO_REPOSITORY_PORT, PASSWORD_HASHER_PORT],
    },
  ],
})
export class AppModule {}
