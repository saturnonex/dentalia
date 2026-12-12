import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppConfig } from '../config/app-config.js';
import { PrismaClient, type Prisma } from '../generated/prisma/client.js';

export type Tx = Prisma.TransactionClient;

/**
 * Contexto de seguridad que se fija en PostgreSQL para las políticas RLS.
 * Siempre se construye en el servidor (token verificado + membresía validada),
 * nunca a partir de datos del cliente o del modelo de IA.
 */
export interface DbSecurityContext {
  authUid?: string;
  userId?: string;
  organizationId?: string;
}

@Injectable()
export class PrismaService implements OnModuleDestroy {
  private readonly client: PrismaClient;

  constructor(config: AppConfig) {
    this.client = new PrismaClient({
      adapter: new PrismaPg({ connectionString: config.databaseUrl }),
    });
  }

  /**
   * Ejecuta `fn` en una transacción con las variables de contexto fijadas con
   * set_config(..., is_local = true): solo viven dentro de esta transacción, lo que
   * también es seguro con poolers en modo transacción.
   */
  async withContext<T>(ctx: DbSecurityContext, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.client.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT
        set_config('app.current_auth_uid', ${ctx.authUid ?? ''}, true),
        set_config('app.current_user_id', ${ctx.userId ?? ''}, true),
        set_config('app.current_org_id', ${ctx.organizationId ?? ''}, true)`;
      return fn(tx);
    });
  }

  /** Comprobación de salud sin acceso a datos de clínicas. */
  async ping(): Promise<void> {
    await this.client.$queryRaw`SELECT 1`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
