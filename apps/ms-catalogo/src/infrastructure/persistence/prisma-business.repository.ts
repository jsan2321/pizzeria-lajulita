import { Injectable } from '@nestjs/common';
import {
  BusinessScheduleEntity,
  BusinessSettingsEntity,
} from '../../domain/entities/catalog.entities';
import {
  BusinessRepositoryPort,
  UpdateBusinessSettingsData,
} from '../../domain/ports/business.repository.port';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaBusinessRepository implements BusinessRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(): Promise<BusinessSettingsEntity | null> {
    const row = await this.prisma.businessSettings.findUnique({
      where: { id: 'default' },
    });
    if (!row) return null;
    return {
      ...row,
      deliveryFee: Number(row.deliveryFee.toString()),
    };
  }

  async getSchedules(): Promise<BusinessScheduleEntity[]> {
    return this.prisma.businessSchedule.findMany({
      orderBy: { diaSemana: 'asc' },
    });
  }

  async updateSettings(
    data: UpdateBusinessSettingsData,
  ): Promise<BusinessSettingsEntity> {
    const row = await this.prisma.businessSettings.update({
      where: { id: 'default' },
      data,
    });
    return {
      ...row,
      deliveryFee: Number(row.deliveryFee.toString()),
    };
  }

  async upsertSchedules(
    schedules: BusinessScheduleEntity[],
  ): Promise<BusinessScheduleEntity[]> {
    await this.prisma.$transaction(
      schedules.map((s) =>
        this.prisma.businessSchedule.upsert({
          where: { diaSemana: s.diaSemana },
          update: {
            abierto: s.abierto,
            horaInicio: s.horaInicio,
            horaFin: s.horaFin,
          },
          create: {
            diaSemana: s.diaSemana,
            abierto: s.abierto,
            horaInicio: s.horaInicio,
            horaFin: s.horaFin,
          },
        }),
      ),
    );
    return this.getSchedules();
  }
}
