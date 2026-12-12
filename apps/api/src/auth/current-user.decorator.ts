import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import type { AppRequest, CurrentUserContext } from '../common/request-context.js';

/** Usuario autenticado. Falla de forma explícita si se usa en una ruta sin autenticación. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentUserContext => {
    const user = ctx.switchToHttp().getRequest<AppRequest>().currentUser;
    if (user === undefined) throw new InternalServerErrorException('Contexto de usuario ausente');
    return user;
  },
);
