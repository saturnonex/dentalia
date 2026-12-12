import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';
import type { AppRequest } from './request-context.js';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  requestId?: string;
}

/**
 * Respuestas de error uniformes. Los errores no controlados se registran con el
 * requestId (sin cuerpo de la petición) y el cliente recibe un 500 genérico, sin
 * detalles internos de base de datos ni trazas.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<AppRequest>();
    const res = ctx.getResponse<Response>();
    const body = this.toBody(exception, req);
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, req: AppRequest): ErrorBody {
    const requestId = req.requestId;

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const message =
        typeof response === 'object' && 'message' in response
          ? (response as { message: string | string[] }).message
          : exception.message;
      return { statusCode: status, error: HttpStatus[status] ?? 'Error', message, requestId };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === 'P2002') {
      return {
        statusCode: HttpStatus.CONFLICT,
        error: 'CONFLICT',
        message: 'El recurso ya existe',
        requestId,
      };
    }

    const name = exception instanceof Error ? exception.name : 'UnknownError';
    const code =
      exception instanceof Prisma.PrismaClientKnownRequestError ? ` code=${exception.code}` : '';
    this.logger.error(
      `Error no controlado requestId=${requestId ?? '-'} ${req.method} ${routePath(req)} ${name}${code}`,
      exception instanceof Error ? exception.stack : undefined,
    );
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Error interno',
      requestId,
    };
  }
}

/** Ruta declarada (p. ej. /memberships/:id) para no registrar identificadores en los logs. */
function routePath(req: AppRequest): string {
  const route: unknown = req.route;
  if (
    typeof route === 'object' &&
    route !== null &&
    'path' in route &&
    typeof route.path === 'string'
  ) {
    return route.path;
  }
  return req.path;
}
