/**
 * Roles operativos del personal interno (RN-35, RN-37).
 */
export enum RolUsuario {
  ADMIN = 'ADMIN',
  CAJERO = 'CAJERO',
  COCINA = 'COCINA',
}

/**
 * Canal por el cual ingresó la solicitud del cliente.
 */
export enum OrigenPedido {
  WEB = 'WEB',
  WHATSAPP = 'WHATSAPP',
  TELEFONO = 'TELEFONO',
  LOCAL = 'LOCAL',
}

/**
 * Modalidad de atención física o de entrega (RN-03).
 */
export enum ModalidadAtencion {
  RECOJO = 'RECOJO',
  DELIVERY = 'DELIVERY',
  EN_LOCAL = 'EN_LOCAL',
}

/**
 * Ciclo de vida estricto del pedido gobernado por el patrón State (RN-05).
 */
export enum EstadoPedido {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADO = 'CONFIRMADO',
  EN_PREPARACION = 'EN_PREPARACION',
  LISTO = 'LISTO',
  ENTREGADO = 'ENTREGADO',
  CANCELADO = 'CANCELADO',
}

/**
 * Estados posibles de un registro de pago (RN-25, RN-26).
 */
export enum EstadoPago {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADO = 'CONFIRMADO',
  ANULADO = 'ANULADO',
  DEVUELTO = 'DEVUELTO',
}

/**
 * Momento acordado para realizar el pago (RN-22).
 */
export enum MomentoPago {
  ANTICIPADO = 'ANTICIPADO',
  AL_RECOGER = 'AL_RECOGER',
  AL_FINALIZAR_CONSUMO = 'AL_FINALIZAR_CONSUMO',
}

/**
 * Métodos de pago admitidos en la versión 1.0 (RN-20).
 */
export enum MetodoPago {
  YAPE = 'YAPE',
  EFECTIVO = 'EFECTIVO',
}

/**
 * Modo de apertura comercial configurado por Administración (RN-46).
 */
export enum ModoApertura {
  ABIERTO = 'ABIERTO',
  CERRADO = 'CERRADO',
  SEGUN_HORARIO = 'SEGUN_HORARIO',
}
