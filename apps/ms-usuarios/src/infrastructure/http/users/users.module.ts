import { Module } from '@nestjs/common';
import { UsersUseCases } from '../../../application/use-cases/users.use-cases';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
  USUARIO_REPOSITORY_PORT,
  UsuarioRepositoryPort,
} from '../../../domain/ports/usuario.ports';
import { UsersController } from './users.controller';

@Module({
  controllers: [UsersController],
  providers: [
    {
      provide: UsersUseCases,
      useFactory: (repo: UsuarioRepositoryPort, hasher: PasswordHasherPort) =>
        new UsersUseCases(repo, hasher),
      inject: [USUARIO_REPOSITORY_PORT, PASSWORD_HASHER_PORT],
    },
  ],
})
export class UsersModule {}
