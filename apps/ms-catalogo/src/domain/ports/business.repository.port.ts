import {
  BusinessScheduleEntity,
  BusinessSettingsEntity,
} from '../entities/catalog.entities';

export const BUSINESS_REPOSITORY_PORT = Symbol('BUSINESS_REPOSITORY_PORT');

export type UpdateBusinessSettingsData = Partial<Omit<BusinessSettingsEntity, 'id'>>;

export interface BusinessRepositoryPort {
  getSettings(): Promise<BusinessSettingsEntity | null>;
  getSchedules(): Promise<BusinessScheduleEntity[]>;
  updateSettings(data: UpdateBusinessSettingsData): Promise<BusinessSettingsEntity>;
  upsertSchedules(schedules: BusinessScheduleEntity[]): Promise<BusinessScheduleEntity[]>;
}
