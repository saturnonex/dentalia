import { expect, test } from '@playwright/test';
import { registerClinic, signUpAndConfirm, testEmail } from './support/helpers';

const ACTIVE_ORG_COOKIE = 'dentalia_active_org';

test('una clínica ajena en la cookie de clínica activa no da acceso a sus datos', async ({
  browser,
}) => {
  // Usuario A con su clínica.
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await signUpAndConfirm(pageA, testEmail('tenant-a'));
  await registerClinic(pageA, 'TEST Clínica A');
  const orgA = (await contextA.cookies()).find((c) => c.name === ACTIVE_ORG_COOKIE)?.value;
  expect(orgA).toMatch(/^[0-9a-f-]{36}$/);

  // Usuario B con su propia clínica fuerza la cookie con el id de la clínica A.
  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await signUpAndConfirm(pageB, testEmail('tenant-b'));
  await registerClinic(pageB, 'TEST Clínica B');
  await contextB.addCookies([
    { name: ACTIVE_ORG_COOKIE, value: orgA ?? '', url: 'http://localhost:3101', httpOnly: true },
  ]);
  await pageB.goto('/dashboard');
  await expect(pageB.getByRole('heading', { level: 1, name: 'TEST Clínica B' })).toBeVisible();
  await expect(pageB.getByText('TEST Clínica A')).toHaveCount(0);

  // Un usuario sin clínicas con la cookie de A acaba en el alta de clínica, no en el panel de A.
  const contextC = await browser.newContext();
  const pageC = await contextC.newPage();
  await signUpAndConfirm(pageC, testEmail('tenant-c'));
  await contextC.addCookies([
    { name: ACTIVE_ORG_COOKIE, value: orgA ?? '', url: 'http://localhost:3101', httpOnly: true },
  ]);
  await pageC.goto('/dashboard');
  await expect(pageC).toHaveURL(/\/onboarding$/);

  await Promise.all([contextA.close(), contextB.close(), contextC.close()]);
});
