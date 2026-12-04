import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject, filter, map } from 'rxjs';
import { RolUsuario } from '@lajulita/shared-contracts';
import {
  AlertaInterna,
  AlertStreamPort,
} from '../../../domain/ports/notificaciones.ports';

@Injectable()
export class AlertStreamService implements AlertStreamPort {
  private readonly subject = new Subject<AlertaInterna>();

  emit(alerta: AlertaInterna): void {
    this.subject.next(alerta);
  }

  stream(role?: RolUsuario): Observable<MessageEvent> {
    return this.subject.asObservable().pipe(
      filter((alerta) => {
        if (!role || role === RolUsuario.ADMIN) return true;
        return alerta.targetRole === role;
      }),
      map((alerta) => ({
        data: alerta,
        type: 'order-alert',
        id: alerta.id,
      })),
    );
  }
}
