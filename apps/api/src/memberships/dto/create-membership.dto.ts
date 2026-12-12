import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, MaxLength } from 'class-validator';
import type { MembershipRole } from '../../generated/prisma/enums.js';

export class CreateMembershipDto {
  @ApiProperty({ example: 'recepcion@example.test' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ enum: ['OWNER', 'ADMIN', 'STAFF'] })
  @IsIn(['OWNER', 'ADMIN', 'STAFF'])
  role!: MembershipRole;
}
