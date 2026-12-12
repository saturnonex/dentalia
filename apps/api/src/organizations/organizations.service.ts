import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { CurrentUserContext, TenantContext } from '../common/request-context.js';
import type { RequestMeta } from '../common/request-meta.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateOrganizationDto } from './dto/create-organization.dto.js';
import type { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { buildOrganizationSlug } from './slug.js';

const ORGANIZATION_VIEW = {
  id: true,
  name: true,
  slug: true,
  status: true,
  createdAt: true,
} as const;

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Registra una clínica. El id se genera en el servidor y se fija como clínica activa
   * en la transacción para que RLS permita crear la organización, la membresía OWNER
   * y la entrada de auditoría de forma atómica.
   */
  async register(user: CurrentUserContext, dto: CreateOrganizationDto, meta: RequestMeta) {
    const organizationId = randomUUID();
    return this.prisma.withContext(
      { authUid: user.authUid, userId: user.id, organizationId },
      async (tx) => {
        const organization = await tx.organization.create({
          data: { id: organizationId, name: dto.name, slug: buildOrganizationSlug(dto.name) },
          select: ORGANIZATION_VIEW,
        });
        const membership = await tx.membership.create({
          data: { userId: user.id, organizationId, role: 'OWNER' },
          select: { id: true, role: true },
        });
        await this.audit.record(tx, {
          action: 'organization.registered',
          entityType: 'Organization',
          entityId: organizationId,
          organizationId,
          actorUserId: user.id,
          metadata: { ownerMembershipId: membership.id },
          ...meta,
        });
        return { ...organization, role: membership.role };
      },
    );
  }

  async getCurrent(user: CurrentUserContext, tenant: TenantContext) {
    return this.prisma.withContext(this.ctx(user, tenant), (tx) =>
      tx.organization.findUniqueOrThrow({
        where: { id: tenant.organizationId },
        select: ORGANIZATION_VIEW,
      }),
    );
  }

  async updateCurrent(
    user: CurrentUserContext,
    tenant: TenantContext,
    dto: UpdateOrganizationDto,
    meta: RequestMeta,
  ) {
    return this.prisma.withContext(this.ctx(user, tenant), async (tx) => {
      const organization = await tx.organization.update({
        where: { id: tenant.organizationId },
        data: { name: dto.name },
        select: ORGANIZATION_VIEW,
      });
      await this.audit.record(tx, {
        action: 'organization.updated',
        entityType: 'Organization',
        entityId: tenant.organizationId,
        organizationId: tenant.organizationId,
        actorUserId: user.id,
        metadata: { changedFields: 'name' },
        ...meta,
      });
      return organization;
    });
  }

  private ctx(user: CurrentUserContext, tenant: TenantContext) {
    return { authUid: user.authUid, userId: user.id, organizationId: tenant.organizationId };
  }
}
