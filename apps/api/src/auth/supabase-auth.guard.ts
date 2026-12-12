import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AppRequest } from '../common/request-context.js';
import { UsersService } from '../users/users.service.js';
import { JwtVerifierService } from './jwt-verifier.service.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

/**
 * Guard global: toda ruta exige un token válido salvo las marcadas con @Public().
 * Tras verificar el token, resuelve (o crea) el usuario local a partir del `sub`.
 */
@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: JwtVerifierService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) return true;

    const req = context.switchToHttp().getRequest<AppRequest>();
    const token = extractBearer(req.header('authorization'));
    if (token === null) throw new UnauthorizedException('Falta el token de acceso');

    const principal = await this.verifier.verify(token);
    req.principal = principal;
    req.currentUser = await this.users.resolveFromPrincipal(principal, {
      requestId: req.requestId,
    });
    return true;
  }
}

export function extractBearer(header: string | undefined): string | null {
  if (header === undefined) return null;
  const match = /^Bearer ([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/.exec(header.trim());
  return match?.[1] ?? null;
}
