import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { AppConfig } from '../config/app-config.js';
import type { Tx } from '../prisma/prisma.service.js';

export type AuditMetadataValue = string | number | boolean | null;

export interface AuditEntry {
  action: string;
  entityType: string;
  entityId?: string | null;
  organizationId: string | null;
  actorUserId: string | null;
  /** Solo identificadores y valores no personales (roles, estados, campos cambiados). */
  metadata?: Record<string, AuditMetadataValue>;
  requestId?: string;
  ip?: string;
}

/** Claves que nunca deben aparecer en la auditoría porque suelen contener datos personales. */
const FORBIDDEN_METADATA_KEYS =
  /email|phone|telefono|name|nombre|dni|nif|address|direccion|message|mensaje/i;

@Injectable()
export class AuditService {
  constructor(private readonly config: AppConfig) {}

  /**
   * Escribe en la misma transacción que la operación auditada: si la auditoría falla,
   * la operación se revierte.
   */
  async record(tx: Tx, entry: AuditEntry): Promise<void> {
    const metadata = entry.metadata;
    if (metadata !== undefined) assertSafeMetadata(metadata);

    // createMany no usa RETURNING: el INSERT no necesita permiso de lectura sobre la fila
    // (las entradas sin clínica no son legibles por dentalia_app).
    await tx.auditLog.createMany({
      data: {
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        organizationId: entry.organizationId,
        actorUserId: entry.actorUserId,
        ...(metadata !== undefined ? { metadata } : {}),
        requestId: entry.requestId ?? null,
        ipHash: this.hashIp(entry.ip),
      },
    });
  }

  private hashIp(ip: string | undefined): string | null {
    const secret = this.config.auditIpHashSecret;
    if (ip === undefined || secret === undefined) return null;
    return createHmac('sha256', secret).update(ip).digest('hex');
  }
}

export function assertSafeMetadata(metadata: Record<string, AuditMetadataValue>): void {
  for (const key of Object.keys(metadata)) {
    if (FORBIDDEN_METADATA_KEYS.test(key)) {
      throw new Error(`Clave de metadata de auditoría no permitida: ${key}`);
    }
  }
}
