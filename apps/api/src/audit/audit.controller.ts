import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { CurrentUserContext, TenantContext } from '../common/request-context.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentTenant, OrgRoute } from '../tenancy/tenant.decorators.js';
import { ListAuditLogsQuery } from './dto/list-audit-logs.query.js';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @OrgRoute('ADMIN')
  @ApiOperation({ summary: 'Registro de auditoría de la clínica activa (paginado)' })
  async list(
    @CurrentUser() user: CurrentUserContext,
    @CurrentTenant() tenant: TenantContext,
    @Query() query: ListAuditLogsQuery,
  ) {
    const limit = query.limit ?? 50;
    const items = await this.prisma.withContext(
      { authUid: user.authUid, userId: user.id, organizationId: tenant.organizationId },
      (tx) =>
        tx.auditLog.findMany({
          where: { organizationId: tenant.organizationId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: limit + 1,
          ...(query.cursor !== undefined ? { cursor: { id: query.cursor }, skip: 1 } : {}),
          select: {
            id: true,
            action: true,
            entityType: true,
            entityId: true,
            actorUserId: true,
            metadata: true,
            requestId: true,
            createdAt: true,
          },
        }),
    );
    const hasMore = items.length > limit;
    const page = hasMore ? items.slice(0, limit) : items;
    return { items: page, nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null };
  }
}
