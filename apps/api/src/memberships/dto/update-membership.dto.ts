import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import type { MembershipRole, MembershipStatus } from '../../generated/prisma/enums.js';

export class UpdateMembershipDto {
  @ApiPropertyOptional({ enum: ['OWNER', 'ADMIN', 'STAFF'] })
  @IsOptional()
  @IsIn(['OWNER', 'ADMIN', 'STAFF'])
  role?: MembershipRole;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'DISABLED'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'DISABLED'])
  status?: MembershipStatus;
}
