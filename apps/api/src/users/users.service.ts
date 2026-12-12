import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { AuthPrincipal, CurrentUserContext } from '../common/request-context.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface MeView {
  id: string;
  email: string;
  displayName: string | null;
  organizations: { organizationId: string; name: string; slug: string; role: string }[];
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Devuelve el usuario local asociado al `sub` verificado; lo crea en su primer acceso.
   * El email se toma del token verificado, nunca del cuerpo de la petición.
   */
  async resolveFromPrincipal(
    principal: AuthPrincipal,
    meta: { requestId?: string },
  ): Promise<CurrentUserContext> {
    const existing = await this.findByAuthUid(principal.authUid);
    if (existing !== null) {
      if (existing.email !== principal.email) {
        await this.prisma.withContext(
          { authUid: principal.authUid, userId: existing.id },
          async (tx) => {
            await tx.user.update({ where: { id: existing.id }, data: { email: principal.email } });
            await this.audit.record(tx, {
              action: 'user.email_synced',
              entityType: 'User',
              entityId: existing.id,
              actorUserId: existing.id,
              organizationId: null,
              requestId: meta.requestId,
            });
          },
        );
      }
      return { id: existing.id, authUid: principal.authUid, email: principal.email };
    }

    const newId = randomUUID();
    try {
      await this.prisma.withContext({ authUid: principal.authUid, userId: newId }, async (tx) => {
        await tx.user.create({
          data: { id: newId, supabaseUserId: principal.authUid, email: principal.email },
        });
        await this.audit.record(tx, {
          action: 'user.created',
          entityType: 'User',
          entityId: newId,
          actorUserId: newId,
          organizationId: null,
          requestId: meta.requestId,
        });
      });
      return { id: newId, authUid: principal.authUid, email: principal.email };
    } catch (error: unknown) {
      // Dos peticiones simultáneas del mismo usuario nuevo: la segunda reutiliza el registro.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const created = await this.findByAuthUid(principal.authUid);
        if (created !== null)
          return { id: created.id, authUid: principal.authUid, email: created.email };
      }
      throw error;
    }
  }

  async getMe(user: CurrentUserContext): Promise<MeView> {
    return this.prisma.withContext({ authUid: user.authUid, userId: user.id }, async (tx) => {
      const record = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { id: true, email: true, displayName: true },
      });
      const memberships = await tx.membership.findMany({
        where: { userId: user.id, status: 'ACTIVE', organization: { status: 'ACTIVE' } },
        select: { role: true, organization: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: 'asc' },
      });
      return {
        ...record,
        organizations: memberships.map((m) => ({
          organizationId: m.organization.id,
          name: m.organization.name,
          slug: m.organization.slug,
          role: m.role,
        })),
      };
    });
  }

  private async findByAuthUid(authUid: string) {
    return this.prisma.withContext({ authUid }, (tx) =>
      tx.user.findUnique({ where: { supabaseUserId: authUid }, select: { id: true, email: true } }),
    );
  }
}
