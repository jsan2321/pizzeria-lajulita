import { Global, Module } from '@nestjs/common';
import { USUARIO_REPOSITORY_PORT } from '../../domain/ports/usuario.ports';
import { PrismaService } from './prisma.service';
import { PrismaUsuarioRepository } from './prisma-usuario.repository';

@Global()
@Module({
  providers: [
    PrismaService,
    {
      provide: USUARIO_REPOSITORY_PORT,
      useClass: PrismaUsuarioRepository,
    },
  ],
  exports: [PrismaService, USUARIO_REPOSITORY_PORT],
})
export class PersistenceModule {}
