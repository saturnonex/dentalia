import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AppRequest } from './request-context.js';

export interface RequestMeta {
  requestId?: string;
  ip?: string;
}

/** Metadatos de la petición para auditoría (requestId e IP, que se guarda solo como HMAC). */
export const ReqMeta = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestMeta => {
    const req = ctx.switchToHttp().getRequest<AppRequest>();
    return { requestId: req.requestId, ip: req.ip };
  },
);
