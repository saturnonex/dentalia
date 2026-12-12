import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  apiErrorMessage,
  apiRequest,
  getCurrentOrganization,
  getMe,
  registerOrganization,
} from '@/lib/api/client';
import { InvalidApiResponseError } from '@/lib/api/types';

const ORG_ID = '6f1c2a7e-3b4d-4c5e-8f9a-0b1c2d3e4f50';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockFetch(response: Response | Error) {
  return vi.fn<typeof fetch>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
}

function headersOf(fetchMock: ReturnType<typeof mockFetch>): Record<string, string> {
  const init = fetchMock.mock.calls[0]?.[1];
  return (init?.headers ?? {}) as Record<string, string>;
}

const base = { baseUrl: 'http://api.test', accessToken: 'token-abc' };

describe('apiRequest', () => {
  it('envía el Bearer y no envía X-Organization-Id si no se pide', async () => {
    const fetchImpl = mockFetch(jsonResponse(200, { ok: true }));
    await apiRequest('/me', { ...base, fetchImpl });
    expect(fetchImpl).toHaveBeenCalledWith('http://api.test/me', expect.anything());
    const headers = headersOf(fetchImpl);
    expect(headers.Authorization).toBe('Bearer token-abc');
    expect(headers['X-Organization-Id']).toBeUndefined();
  });

  it('envía la clínica activa en X-Organization-Id', async () => {
    const fetchImpl = mockFetch(
      jsonResponse(200, {
        id: ORG_ID,
        name: 'TEST Clínica',
        slug: 'test-clinica',
        status: 'ACTIVE',
        createdAt: '2026-12-12T00:00:00.000Z',
      }),
    );
    const org = await getCurrentOrganization({ ...base, organizationId: ORG_ID, fetchImpl });
    expect(org.name).toBe('TEST Clínica');
    expect(headersOf(fetchImpl)['X-Organization-Id']).toBe(ORG_ID);
  });

  it('convierte las respuestas de error en ApiError con código y requestId', async () => {
    const fetchImpl = mockFetch(
      jsonResponse(404, { statusCode: 404, error: 'NOT_FOUND', message: 'x', requestId: 'req-1' }),
    );
    await expect(
      apiRequest('/organizations/current', { ...base, fetchImpl }),
    ).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND', requestId: 'req-1' });
  });

  it('distingue API caída y tiempo de espera agotado', async () => {
    await expect(
      apiRequest('/me', { ...base, fetchImpl: mockFetch(new TypeError('fetch failed')) }),
    ).rejects.toMatchObject({ status: 0, code: 'API_UNREACHABLE' });
    const timeout = new Error('timeout');
    timeout.name = 'TimeoutError';
    await expect(
      apiRequest('/me', { ...base, fetchImpl: mockFetch(timeout) }),
    ).rejects.toMatchObject({ status: 0, code: 'API_TIMEOUT' });
  });

  it('falla de forma explícita si la API devuelve algo que no es JSON', async () => {
    const fetchImpl = mockFetch(new Response('<html>', { status: 502 }));
    await expect(apiRequest('/me', { ...base, fetchImpl })).rejects.toMatchObject({
      status: 502,
      code: 'INVALID_JSON',
    });
  });
});

describe('getMe', () => {
  it('valida la forma de la respuesta', async () => {
    const me = await getMe({
      ...base,
      fetchImpl: mockFetch(
        jsonResponse(200, {
          id: 'u1',
          email: 'ana@example.test',
          displayName: null,
          organizations: [{ organizationId: ORG_ID, name: 'TEST', slug: 'test', role: 'OWNER' }],
        }),
      ),
    });
    expect(me.organizations[0]?.role).toBe('OWNER');
  });

  it('rechaza roles desconocidos', async () => {
    const fetchImpl = mockFetch(
      jsonResponse(200, {
        id: 'u1',
        email: 'ana@example.test',
        displayName: null,
        organizations: [{ organizationId: ORG_ID, name: 'TEST', slug: 'test', role: 'SUPERADMIN' }],
      }),
    );
    await expect(getMe({ ...base, fetchImpl })).rejects.toBeInstanceOf(InvalidApiResponseError);
  });
});

describe('registerOrganization', () => {
  it('envía solo el nombre (nunca un organizationId) por POST', async () => {
    const fetchImpl = mockFetch(
      jsonResponse(201, {
        id: ORG_ID,
        name: 'TEST Clínica',
        slug: 'test-clinica',
        status: 'ACTIVE',
        createdAt: '2026-12-12T00:00:00.000Z',
        role: 'OWNER',
      }),
    );
    const created = await registerOrganization({ ...base, name: 'TEST Clínica', fetchImpl });
    expect(created.role).toBe('OWNER');
    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ name: 'TEST Clínica' }));
    expect(headersOf(fetchImpl)['Content-Type']).toBe('application/json');
  });
});

describe('apiErrorMessage', () => {
  it('da mensajes en español sin detalles internos', () => {
    expect(apiErrorMessage(new ApiError(0, 'API_UNREACHABLE'))).toMatch(/servidor/);
    expect(apiErrorMessage(new ApiError(429, 'TOO_MANY_REQUESTS'))).toMatch(/demasiados/);
    expect(apiErrorMessage(new ApiError(500, 'X', 'req-9'))).toContain('req-9');
    expect(apiErrorMessage(new Error('stack interno'))).not.toContain('stack interno');
  });
});
