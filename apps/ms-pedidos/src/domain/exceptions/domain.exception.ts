export type DomainErrorKind =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'SERVICE_UNAVAILABLE';

/**
 * Excepción pura de dominio (sin dependencias de framework HTTP).
 */
export class DomainException extends Error {
  constructor(
    public readonly kind: DomainErrorKind,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'DomainException';
  }
}
