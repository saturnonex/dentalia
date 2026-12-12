import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasAtLeastRole } from '../authorization/roles.js';
import type { AppRequest } from '../common/request-context.js';
import type { MembershipRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

export const ORGANIZATION_HEADER = 'x-organization-id';
export const MIN_ROLE_KEY = 'dentalia:minRole';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resuelve la clínica activa. La cabecera X-Organization-Id solo SELECCIONA la clínica:
 * el acceso se concede únicamente si el usuario autenticado tiene una membresía ACTIVA
 * en una organización ACTIVA. En cualquier otro caso responde 404 para no revelar si la
 * clínica existe. Después comprueba el rol mínimo exigido por la ruta (403).
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AppRequest>();
    const user = req.currentUser;
    if (user === undefined) throw new InternalServerErrorException('Contexto de usuario ausente');

    const raw = req.header(ORGANIZATION_HEADER);
    if (raw === undefined || raw.length === 0) {
      throw new BadRequestException('Falta la cabecera X-Organization-Id');
    }
    if (!UUID_RE.test(raw)) throw new BadRequestException('X-Organization-Id no es válido');
    const organizationId = raw.toLowerCase();

    // Solo con el usuario en contexto: RLS limita la consulta a sus propias membresías.
    const membership = await this.prisma.withContext(
      { authUid: user.authUid, userId: user.id },
      (tx) =>
        tx.membership.findFirst({
          where: {
            userId: user.id,
            organizationId,
            status: 'ACTIVE',
            organization: { status: 'ACTIVE' },
          },
          select: { id: true, role: true },
        }),
    );
    if (membership === null) throw new NotFoundException('Organización no encontrada');

    const minRole = this.reflector.getAllAndOverride<MembershipRole | undefined>(MIN_ROLE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (minRole === undefined) {
      throw new InternalServerErrorException('Ruta de organización sin rol mínimo declarado');
    }
    if (!hasAtLeastRole(membership.role, minRole)) {
      throw new ForbiddenException('Permisos insuficientes');
    }

    req.tenant = { organizationId, membershipId: membership.id, role: membership.role };
    return true;
  }
}
