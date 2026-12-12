import { expect, test } from '@playwright/test';
import { logIn } from './support/helpers';

test.describe('Acceso sin sesión', () => {
  test('las rutas protegidas redirigen al login conservando el destino', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
    await page.goto('/onboarding');
    await expect(page).toHaveURL(/\/login\?next=%2Fonboarding$/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
  });

  test('envía cabeceras de seguridad y no anuncia el framework', async ({ request }) => {
    const response = await request.get('/login');
    const headers = response.headers();
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-powered-by']).toBeUndefined();
  });

  test('el HTML no contiene la URL de la API ni la clave de Supabase', async ({ request }) => {
    const html = await (await request.get('/login')).text();
    expect(html).not.toContain('sb_publishable_e2e_fake');
    expect(html).not.toContain('127.0.0.1:3100');
  });

  test('valida el formulario de login en el servidor', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Introduce tu email.')).toBeVisible();
    await expect(page.getByText('Introduce tu contraseña.')).toBeVisible();
  });

  test('credenciales incorrectas dan un mensaje genérico', async ({ page }) => {
    await page.goto('/login');
    await logIn(page, 'nadie@example.test', 'NoExiste123');
    await expect(page.locator('.form-error')).toHaveText('Email o contraseña incorrectos.');
    await expect(page.getByLabel('Email')).toHaveValue('nadie@example.test');
    await expect(page.getByLabel('Contraseña')).toHaveValue('');
  });

  test('un enlace de confirmación inválido lleva a la página de error', async ({ page }) => {
    await page.goto('/auth/confirm?token_hash=falso&type=signup');
    await expect(page).toHaveURL(/\/auth\/error$/);
    await page.goto('/auth/confirm');
    await expect(page).toHaveURL(/\/auth\/error$/);
  });
});
