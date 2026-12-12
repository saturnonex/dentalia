import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createRemoteJWKSet } from 'jose';
import { AppConfig } from '../config/app-config.js';
import { UsersModule } from '../users/users.module.js';
import { JWT_KEY_RESOLVER, JwtVerifierService } from './jwt-verifier.service.js';
import { SupabaseAuthGuard } from './supabase-auth.guard.js';

@Module({
  imports: [UsersModule],
  providers: [
    {
      provide: JWT_KEY_RESOLVER,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        createRemoteJWKSet(config.supabaseJwksUrl, {
          cooldownDuration: 30_000,
          cacheMaxAge: 600_000,
        }),
    },
    JwtVerifierService,
    { provide: APP_GUARD, useClass: SupabaseAuthGuard },
  ],
  exports: [JwtVerifierService],
})
export class AuthModule {}
