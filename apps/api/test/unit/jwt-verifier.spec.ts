import { randomUUID } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import { SignJWT, UnsecuredJWT } from 'jose';
import type { AppConfig } from '../../src/config/app-config.js';
import { JwtVerifierService } from '../../src/auth/jwt-verifier.service.js';
import { extractBearer } from '../../src/auth/supabase-auth.guard.js';
import { TestTokenIssuer } from '../helpers/auth.js';
import { TEST_AUDIENCE, TEST_ISSUER } from '../helpers/test-env.js';

const config = Object.assign(Object.create(null) as AppConfig, {
  supabaseIssuer: TEST_ISSUER,
  supabaseAudience: TEST_AUDIENCE,
});

describe('JwtVerifierService', () => {
  let issuer: TestTokenIssuer;
  let other: TestTokenIssuer;
  let verifier: JwtVerifierService;
  const sub = randomUUID();

  beforeAll(async () => {
    issuer = await TestTokenIssuer.create();
    other = await TestTokenIssuer.create();
    verifier = new JwtVerifierService(config, issuer.jwks);
  });

  it('acepta un token válido y normaliza el email', async () => {
    const token = await issuer.sign({ sub, email: 'Persona@Example.TEST' });
    await expect(verifier.verify(token)).resolves.toEqual({
      authUid: sub,
      email: 'persona@example.test',
    });
  });

  it('rechaza un token caducado', async () => {
    const token = await issuer.sign(
      { sub, email: 'a@example.test' },
      { expiresIn: Math.floor(Date.now() / 1000) - 60 },
    );
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un emisor distinto', async () => {
    const token = await issuer.sign(
      { sub, email: 'a@example.test' },
      { issuer: 'https://otro.supabase.co/auth/v1' },
    );
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza una audiencia distinta', async () => {
    const token = await issuer.sign({ sub, email: 'a@example.test' }, { audience: 'anon' });
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un token firmado con otra clave', async () => {
    const token = await other.sign({ sub, email: 'a@example.test' }, { kid: 'desconocido' });
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza HS256 aunque el secreto sea conocido', async () => {
    const token = await new SignJWT({ role: 'authenticated', email: 'a@example.test' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(sub)
      .setIssuer(TEST_ISSUER)
      .setAudience(TEST_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(new TextEncoder().encode('secreto-de-prueba-de-al-menos-32-bytes!!'));
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza alg none', async () => {
    const token = new UnsecuredJWT({ role: 'authenticated', email: 'a@example.test' })
      .setSubject(sub)
      .setIssuer(TEST_ISSUER)
      .setAudience(TEST_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('5m')
      .encode();
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza sesiones anónimas y roles distintos de authenticated', async () => {
    const anon = await issuer.sign({ sub, email: 'a@example.test', is_anonymous: true });
    const service = await issuer.sign({ sub, email: 'a@example.test', role: 'service_role' });
    await expect(verifier.verify(anon)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(verifier.verify(service)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza tokens sin email o con sub que no es uuid', async () => {
    const noEmail = await issuer.sign({ sub });
    const badSub = await issuer.sign({ sub: 'no-uuid', email: 'a@example.test' });
    await expect(verifier.verify(noEmail)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(verifier.verify(badSub)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe('extractBearer', () => {
  it('extrae un JWT con formato Bearer', () => {
    expect(extractBearer('Bearer aaa.bbb.ccc')).toBe('aaa.bbb.ccc');
  });

  it.each([
    undefined,
    '',
    'aaa.bbb.ccc',
    'Basic abc',
    'Bearer ',
    'Bearer a.b',
    'Bearer a.b.c extra',
  ])('devuelve null para %s', (header) => {
    expect(extractBearer(header)).toBeNull();
  });
});
