import { parseMe, parseOrganization, parseRegisteredOrganization } from './types';
import type { Me, Organization, RegisteredOrganization } from './types';

/**
 * Cliente de la API NestJS. Solo se usa desde el servidor de Next.js (Server Components y
 * Server Actions): el access token viaja en una petición servidor a servidor y la URL de la
 * API no se expone al navegador. La API vuelve a verificar el token y la membresía.
 */

export const API_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly requestId?: string,
  ) {
    super(`API ${status} ${code}`);
    this.name = 'ApiError';
  }
}

export interface ApiRequestOptions {
  baseUrl: string;
  accessToken: string;
  /** Solo selecciona la clínica; la API valida la membresía en cada petición. */
  organizationId?: string;
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

function errorCodeFrom(payload: unknown): { code: string; requestId?: string } {
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    const code = typeof record.error === 'string' ? record.error : 'ERROR';
    const requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
    return requestId === undefined ? { code } : { code, requestId };
  }
  return { code: 'ERROR' };
}

export async function apiRequest(path: string, options: ApiRequestOptions): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${options.accessToken}`,
  };
  if (options.organizationId !== undefined) headers['X-Organization-Id'] = options.organizationId;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const fetchImpl = options.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchImpl(`${options.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? null : JSON.stringify(options.body),
      cache: 'no-store',
      signal: AbortSignal.timeout(options.timeoutMs ?? API_TIMEOUT_MS),
    });
  } catch (error: unknown) {
    const code =
      error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')
        ? 'API_TIMEOUT'
        : 'API_UNREACHABLE';
    throw new ApiError(0, code);
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text !== '') {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new ApiError(response.status, 'INVALID_JSON');
    }
  }

  if (!response.ok) {
    const { code, requestId } = errorCodeFrom(payload);
    throw new ApiError(response.status, code, requestId);
  }
  return payload;
}

type BaseOptions = Pick<ApiRequestOptions, 'baseUrl' | 'accessToken' | 'fetchImpl'>;

export async function getMe(options: BaseOptions): Promise<Me> {
  return parseMe(await apiRequest('/me', options));
}

export async function getCurrentOrganization(
  options: BaseOptions & { organizationId: string },
): Promise<Organization> {
  return parseOrganization(await apiRequest('/organizations/current', options));
}

export async function registerOrganization(
  options: BaseOptions & { name: string },
): Promise<RegisteredOrganization> {
  const { name, ...rest } = options;
  return parseRegisteredOrganization(
    await apiRequest('/organizations', { ...rest, method: 'POST', body: { name } }),
  );
}

/** Mensaje para el usuario, sin detalles internos. Incluye el requestId para soporte. */
export function apiErrorMessage(error: unknown): string {
  const suffix =
    error instanceof ApiError && error.requestId !== undefined
      ? ` (referencia: ${error.requestId})`
      : '';
  if (!(error instanceof ApiError)) return 'Ha ocurrido un error inesperado. Inténtalo de nuevo.';
  switch (error.status) {
    case 0:
      return 'No se ha podido contactar con el servidor. Inténtalo de nuevo en unos minutos.';
    case 400:
      return `Los datos enviados no son válidos.${suffix}`;
    case 401:
      return 'Tu sesión ha caducado. Vuelve a iniciar sesión.';
    case 403:
      return `No tienes permisos para esta acción.${suffix}`;
    case 404:
      return `No se ha encontrado la clínica o no tienes acceso a ella.${suffix}`;
    case 429:
      return 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.';
    default:
      return `El servidor no ha podido completar la operación.${suffix}`;
  }
}
