import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { CurrentUserContext, TenantContext } from '../common/request-context.js';
import { ReqMeta, type RequestMeta } from '../common/request-meta.js';
import { CurrentTenant, OrgRoute } from '../tenancy/tenant.decorators.js';
import { CreateMembershipDto } from './dto/create-membership.dto.js';
import { UpdateMembershipDto } from './dto/update-membership.dto.js';
import { MembershipsService } from './memberships.service.js';

@ApiTags('memberships')
@ApiBearerAuth()
@Controller('memberships')
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  @Get()
  @OrgRoute('STAFF')
  @ApiOperation({ summary: 'Miembros de la clínica activa' })
  list(@CurrentUser() user: CurrentUserContext, @CurrentTenant() tenant: TenantContext) {
    return this.memberships.list(user, tenant);
  }

  @Post()
  @OrgRoute('ADMIN')
  @ApiOperation({ summary: 'Añadir a la clínica un usuario ya registrado' })
  add(
    @CurrentUser() user: CurrentUserContext,
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateMembershipDto,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.memberships.add(user, tenant, dto, meta);
  }

  @Patch(':id')
  @OrgRoute('OWNER')
  @ApiOperation({ summary: 'Cambiar rol o desactivar un miembro' })
  update(
    @CurrentUser() user: CurrentUserContext,
    @CurrentTenant() tenant: TenantContext,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateMembershipDto,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.memberships.update(user, tenant, id, dto, meta);
  }
}
