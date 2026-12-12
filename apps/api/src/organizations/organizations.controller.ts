import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { CurrentUserContext, TenantContext } from '../common/request-context.js';
import { ReqMeta, type RequestMeta } from '../common/request-meta.js';
import { CurrentTenant, OrgRoute } from '../tenancy/tenant.decorators.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { OrganizationsService } from './organizations.service.js';

@ApiTags('organizations')
@ApiBearerAuth()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  @ApiOperation({ summary: 'Registrar una clínica; el usuario autenticado queda como OWNER' })
  register(
    @CurrentUser() user: CurrentUserContext,
    @Body() dto: CreateOrganizationDto,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.organizations.register(user, dto, meta);
  }

  @Get('current')
  @OrgRoute('STAFF')
  @ApiOperation({ summary: 'Datos de la clínica activa' })
  getCurrent(@CurrentUser() user: CurrentUserContext, @CurrentTenant() tenant: TenantContext) {
    return this.organizations.getCurrent(user, tenant);
  }

  @Patch('current')
  @OrgRoute('ADMIN')
  @ApiOperation({ summary: 'Actualizar la clínica activa' })
  updateCurrent(
    @CurrentUser() user: CurrentUserContext,
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: UpdateOrganizationDto,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.organizations.updateCurrent(user, tenant, dto, meta);
  }
}
