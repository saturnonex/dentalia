import {
  applyDecorators,
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import type { AppRequest, TenantContext } from '../common/request-context.js';
import type { MembershipRole } from '../generated/prisma/enums.js';
import { MIN_ROLE_KEY, TenantGuard } from './tenant.guard.js';

/**
 * Declara una ruta que opera sobre la clínica activa y el rol mínimo necesario.
 * Toda ruta con datos de una clínica DEBE usar este decorador.
 */
export const OrgRoute = (minRole: MembershipRole) =>
  applyDecorators(
    SetMetadata(MIN_ROLE_KEY, minRole),
    UseGuards(TenantGuard),
    ApiHeader({ name: 'X-Organization-Id', required: true, description: 'Clínica activa (uuid)' }),
  );

/** Contexto de la clínica activa, ya validado por TenantGuard. */
export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantContext => {
    const tenant = ctx.switchToHttp().getRequest<AppRequest>().tenant;
    if (tenant === undefined)
      throw new InternalServerErrorException('Contexto de organización ausente');
    return tenant;
  },
);
