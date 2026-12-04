export type DomainErrorKind = 'BAD_REQUEST' | 'NOT_FOUND' | 'CONFLICT';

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
