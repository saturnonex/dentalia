import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { canAssignRole } from '../authorization/roles.js';
import type { CurrentUserContext, TenantContext } from '../common/request-context.js';
import type { RequestMeta } from '../common/request-meta.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import type { CreateMembershipDto } from './dto/create-membership.dto.js';
import type { UpdateMembershipDto } from './dto/update-membership.dto.js';

const MEMBERSHIP_VIEW = {
  id: true,
  role: true,
  status: true,
  createdAt: true,
  user: { select: { id: true, email: true, displayName: true } },
} as const;

@Injectable()
export class MembershipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(user: CurrentUserContext, tenant: TenantContext) {
    return this.prisma.withContext(this.ctx(user, tenant), (tx) =>
      tx.membership.findMany({
        where: { organizationId: tenant.organizationId },
        select: MEMBERSHIP_VIEW,
        orderBy: { createdAt: 'asc' },
      }),
    );
  }

  /** Añade a la clínica activa un usuario que ya se ha registrado en Supabase Auth. */
  async add(
    user: CurrentUserContext,
    tenant: TenantContext,
    dto: CreateMembershipDto,
    meta: RequestMeta,
  ) {
    if (!canAssignRole(tenant.role, dto.role)) {
      throw new ForbiddenException('No puedes asignar ese rol');
    }
    return this.prisma.withContext(this.ctx(user, tenant), async (tx) => {
      const rows = await tx.$queryRaw<{ id: string | null }[]>`
        SELECT dentalia_find_user_id_by_email(${dto.email}) AS id`;
      const targetUserId = rows[0]?.id ?? null;
      if (targetUserId === null) {
        throw new NotFoundException('No existe un usuario registrado con ese email');
      }

      const existing = await tx.membership.findFirst({
        where: { organizationId: tenant.organizationId, userId: targetUserId },
        select: { id: true },
      });
      if (existing !== null) throw new ConflictException('El usuario ya pertenece a la clínica');

      const membership = await tx.membership.create({
        data: { organizationId: tenant.organizationId, userId: targetUserId, role: dto.role },
        select: MEMBERSHIP_VIEW,
      });
      await this.audit.record(tx, {
        action: 'membership.created',
        entityType: 'Membership',
        entityId: membership.id,
        organizationId: tenant.organizationId,
        actorUserId: user.id,
        metadata: { role: dto.role, targetUserId },
        ...meta,
      });
      return membership;
    });
  }

  async update(
    user: CurrentUserContext,
    tenant: TenantContext,
    membershipId: string,
    dto: UpdateMembershipDto,
    meta: RequestMeta,
  ) {
    if (dto.role === undefined && dto.status === undefined) {
      throw new BadRequestException('Indica role o status');
    }
    return this.prisma.withContext(this.ctx(user, tenant), async (tx) => {
      const current = await tx.membership.findFirst({
        where: { id: membershipId, organizationId: tenant.organizationId },
        select: { id: true, role: true, status: true },
      });
      if (current === null) throw new NotFoundException('Miembro no encontrado');

      const nextRole = dto.role ?? current.role;
      const nextStatus = dto.status ?? current.status;
      const losesOwner =
        current.role === 'OWNER' &&
        current.status === 'ACTIVE' &&
        (nextRole !== 'OWNER' || nextStatus !== 'ACTIVE');
      if (losesOwner) await this.assertAnotherActiveOwner(tx, tenant.organizationId, current.id);

      const updated = await tx.membership.update({
        where: { id: current.id },
        data: { role: nextRole, status: nextStatus },
        select: MEMBERSHIP_VIEW,
      });
      await this.audit.record(tx, {
        action: 'membership.updated',
        entityType: 'Membership',
        entityId: current.id,
        organizationId: tenant.organizationId,
        actorUserId: user.id,
        metadata: {
          fromRole: current.role,
          toRole: nextRole,
          fromStatus: current.status,
          toStatus: nextStatus,
        },
        ...meta,
      });
      return updated;
    });
  }

  /**
   * Una clínica no puede quedarse sin OWNER activo. Bloquea las filas OWNER de la clínica
   * (FOR UPDATE) para que dos cambios simultáneos no las eliminen a la vez.
   */
  private async assertAnotherActiveOwner(
    tx: Tx,
    organizationId: string,
    excludeId: string,
  ): Promise<void> {
    const owners = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Membership"
      WHERE "organizationId" = ${organizationId}::uuid AND "role" = 'OWNER' AND "status" = 'ACTIVE'
      FOR UPDATE`;
    if (!owners.some((o) => o.id !== excludeId)) {
      throw new ConflictException('La clínica debe tener al menos un OWNER activo');
    }
  }

  private ctx(user: CurrentUserContext, tenant: TenantContext) {
    return { authUid: user.authUid, userId: user.id, organizationId: tenant.organizationId };
  }
}
