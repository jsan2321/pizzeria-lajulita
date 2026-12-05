import { Injectable } from '@nestjs/common';
import { ModoApertura } from '@lajulita/shared-contracts';
import { ModoAperturaDb, Prisma } from '.prisma/client-catalogo';
import {
  BusinessScheduleEntity,
  BusinessSettingsEntity,
  RedesSociales,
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
      redesSociales: (row.redesSociales as RedesSociales | null) ?? null,
      modoApertura: row.modoApertura as ModoApertura,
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
    const { redesSociales, modoApertura, ...rest } = data;
    const row = await this.prisma.businessSettings.update({
      where: { id: 'default' },
      data: {
        ...rest,
        ...(redesSociales !== undefined
          ? {
              redesSociales:
                redesSociales === null
                  ? Prisma.JsonNull
                  : (redesSociales as unknown as Prisma.InputJsonValue),
            }
          : {}),
        ...(modoApertura !== undefined
          ? { modoApertura: modoApertura as ModoAperturaDb }
          : {}),
      },
    });
    return {
      ...row,
      redesSociales: (row.redesSociales as RedesSociales | null) ?? null,
      modoApertura: row.modoApertura as ModoApertura,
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
