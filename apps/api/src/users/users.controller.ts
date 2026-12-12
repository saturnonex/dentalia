import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { CurrentUserContext } from '../common/request-context.js';
import { UsersService, type MeView } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Usuario autenticado y sus clínicas activas' })
  getMe(@CurrentUser() user: CurrentUserContext): Promise<MeView> {
    return this.users.getMe(user);
  }
}
