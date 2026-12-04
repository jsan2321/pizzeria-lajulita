import { Injectable } from '@nestjs/common';
import { RolUsuario } from '@lajulita/shared-contracts';
import { TargetRoleDb } from '.prisma/client-notificaciones';
import {
  AlertaInterna,
  CrearAlertaData,
  ProcessedEventPort,
} from '../../domain/ports/notificaciones.ports';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaNotificacionesRepository implements ProcessedEventPort {
  constructor(private readonly prisma: PrismaService) {}

  async isProcessed(eventId: string): Promise<boolean> {
    const found = await this.prisma.processedEvent.findUnique({
      where: { eventId },
    });
    return Boolean(found);
  }

  async markProcessed(eventId: string, eventType: string): Promise<void> {
    await this.prisma.processedEvent.upsert({
      where: { eventId },
      create: { eventId, eventType },
      update: {},
    });
  }

  async markProcessedAndSaveAlert(data: CrearAlertaData): Promise<AlertaInterna> {
    const created = await this.prisma.$transaction(async (tx) => {
      await tx.processedEvent.create({
        data: {
          eventId: data.eventId,
          eventType: data.eventType,
        },
      });

      return tx.notificationAlert.create({
        data: {
          eventId: data.eventId,
          orderCodigo: data.orderCodigo,
          targetRole: data.targetRole as TargetRoleDb,
          titulo: data.titulo,
          mensaje: data.mensaje,
        },
      });
    });

    return {
      id: created.id,
      eventId: created.eventId,
      orderCodigo: created.orderCodigo,
      targetRole: created.targetRole as RolUsuario,
      titulo: created.titulo,
      mensaje: created.mensaje,
      leida: created.leida,
      createdAt: created.createdAt,
    };
  }

  async listRecentAlerts(
    role?: RolUsuario,
    limit = 20,
  ): Promise<AlertaInterna[]> {
    const rows = await this.prisma.notificationAlert.findMany({
      where: role ? { targetRole: role as TargetRoleDb } : undefined,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((r) => ({
      id: r.id,
      eventId: r.eventId,
      orderCodigo: r.orderCodigo,
      targetRole: r.targetRole as RolUsuario,
      titulo: r.titulo,
      mensaje: r.mensaje,
      leida: r.leida,
      createdAt: r.createdAt,
    }));
  }
}
