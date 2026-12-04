import { Injectable } from '@nestjs/common';
import { Request, Response } from 'express';

@Injectable()
export class HttpProxyService {
  readonly msUsuariosUrl = (
    process.env.MS_USUARIOS_URL || 'http://localhost:3001'
  ).replace(/\/+$/, '');
  readonly msCatalogoUrl = (
    process.env.MS_CATALOGO_URL || 'http://localhost:3002'
  ).replace(/\/+$/, '');
  readonly msPedidosUrl = (
    process.env.MS_PEDIDOS_URL || 'http://localhost:3003'
  ).replace(/\/+$/, '');
  readonly msNotificacionesUrl = (
    process.env.MS_NOTIFICACIONES_URL || 'http://localhost:3004'
  ).replace(/\/+$/, '');

  async forward(targetBaseUrl: string, req: Request, res: Response): Promise<void> {
    const url = `${targetBaseUrl}${req.originalUrl}`;
    const headers: Record<string, string> = {};

    if (req.headers.authorization) {
      headers['authorization'] = req.headers.authorization;
    }
    if (req.headers['content-type']) {
      headers['content-type'] = req.headers['content-type'];
    }

    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
    const hasJsonPayload =
      hasBody &&
      req.body !== undefined &&
      (Object.keys(req.body as Record<string, unknown>).length > 0 ||
        Boolean(req.headers['content-type']));

    if (hasJsonPayload && !headers['content-type']) {
      headers['content-type'] = 'application/json';
    }

    try {
      const upstream = await fetch(url, {
        method: req.method,
        headers,
        body: hasJsonPayload ? JSON.stringify(req.body) : undefined,
        signal: AbortSignal.timeout(10000),
      });

      if (upstream.status === 204) {
        res.status(204).end();
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'application/json';
      const text = await upstream.text();
      res.status(upstream.status).setHeader('content-type', contentType).send(text);
    } catch {
      res.status(503).json({
        statusCode: 503,
        code: 'UPSTREAM_UNAVAILABLE',
        message: 'El servicio interno no se encuentra disponible temporalmente.',
        timestamp: new Date().toISOString(),
      });
    }
  }

  async proxySse(targetUrl: string, req: Request, res: Response): Promise<void> {
    const controller = new AbortController();
    req.on('close', () => controller.abort());

    try {
      const upstream = await fetch(targetUrl, {
        headers: {
          Accept: 'text/event-stream',
          ...(req.headers.authorization
            ? { Authorization: req.headers.authorization }
            : {}),
        },
        signal: controller.signal,
      });

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 503).end();
        return;
      }

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      const reader = upstream.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) res.write(Buffer.from(value));
      }
      res.end();
    } catch {
      if (!res.headersSent) {
        res.status(503).json({
          statusCode: 503,
          code: 'SSE_UPSTREAM_UNAVAILABLE',
          message: 'Stream de notificaciones no disponible.',
          timestamp: new Date().toISOString(),
        });
      } else {
        res.end();
      }
    }
  }
}
