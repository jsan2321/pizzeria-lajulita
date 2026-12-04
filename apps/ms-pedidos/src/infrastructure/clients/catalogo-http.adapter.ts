import { Injectable } from '@nestjs/common';
import {
  DomainErrorKind,
  DomainException,
} from '../../domain/exceptions/domain.exception';
import {
  CatalogoQueryPort,
  ValidateCatalogItemInput,
  ValidatedCatalogResult,
} from '../../domain/ports/catalogo-query.port';

interface CatalogErrorBody {
  statusCode?: number;
  code?: string;
  message?: string | string[];
}

/**
 * Adaptador HTTP hacia ms-catalogo con timeout estricto de 3000 ms y fallo seguro 503 (RN-47).
 */
@Injectable()
export class CatalogoHttpAdapter implements CatalogoQueryPort {
  private readonly baseUrl = (
    process.env.CATALOG_INTERNAL_URL || 'http://localhost:3002'
  ).replace(/\/+$/, '');
  private readonly timeoutMs = Number(process.env.CATALOG_TIMEOUT_MS || 3000);

  async validateItems(
    items: ValidateCatalogItemInput[],
  ): Promise<ValidatedCatalogResult> {
    const url = `${this.baseUrl}/internal/catalog/validate-items`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new DomainException(
        'SERVICE_UNAVAILABLE',
        'El catálogo no respondió dentro del tiempo límite. No se pudo verificar los precios vigentes.',
        'CATALOG_UNAVAILABLE',
      );
    }

    if (!response.ok) {
      let body: CatalogErrorBody | null = null;
      try {
        body = (await response.json()) as CatalogErrorBody;
      } catch {
        body = null;
      }

      if (response.status >= 500) {
        throw new DomainException(
          'SERVICE_UNAVAILABLE',
          'El servicio de catálogo presentó un error interno. Intente nuevamente.',
          'CATALOG_UNAVAILABLE',
        );
      }

      const kindMap: Record<number, DomainErrorKind> = {
        400: 'BAD_REQUEST',
        404: 'NOT_FOUND',
        409: 'CONFLICT',
      };
      const kind = kindMap[response.status] ?? 'BAD_REQUEST';
      const msg = Array.isArray(body?.message)
        ? body.message.join(', ')
        : body?.message || 'Los ítems seleccionados no pudieron validarse en el catálogo.';

      throw new DomainException(kind, msg, body?.code ?? 'CATALOG_VALIDATION_ERROR');
    }

    return (await response.json()) as ValidatedCatalogResult;
  }
}
