import { expect, test } from '@playwright/test';
import {
  logIn,
  PASSWORD,
  registerClinic,
  signUp,
  signUpAndConfirm,
  testEmail,
} from './support/helpers';

test.describe('Registro de usuario y clínica', () => {
  test('valida contraseñas que no coinciden', async ({ page }) => {
    await page.goto('/signup');
    await page.getByLabel('Email profesional').fill(testEmail('mismatch'));
    await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
    await page.getByLabel('Repite la contraseña').fill('Otra12345');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();
  });

  test('no deja entrar sin confirmar el email', async ({ page }) => {
    const email = testEmail('unconfirmed');
    await signUp(page, email);
    await page.goto('/login');
    await logIn(page, email);
    await expect(page.locator('.form-error')).toContainText('Confirma tu email');
  });

  test('recorrido completo: registro, confirmación, alta de clínica, panel y cierre de sesión', async ({
    page,
    context,
  }) => {
    const email = testEmail('owner');
    await signUpAndConfirm(page, email);

    // Validación del nombre en el servidor antes de llamar a la API.
    await page.getByLabel('Nombre de la clínica').fill('x');
    await page.getByRole('button', { name: 'Registrar clínica' }).click();
    await expect(page.getByText('entre 2 y 120 caracteres')).toBeVisible();

    await registerClinic(page, 'TEST Clínica E2E');
    await expect(page.getByText('Tu rol: Propietario')).toBeVisible();
    await expect(page.getByTestId('user-email')).toHaveText(email);
    await expect(page.getByText('test-clinica-e2e')).toBeVisible();

    // Las cookies de sesión no son accesibles desde JavaScript.
    const cookies = await context.cookies();
    const authCookies = cookies.filter((c) => c.name.startsWith('sb-'));
    expect(authCookies.length).toBeGreaterThan(0);
    for (const cookie of authCookies) expect(cookie.httpOnly).toBe(true);
    expect(await page.evaluate(() => document.cookie)).toBe('');

    // Con sesión, login y registro redirigen al panel.
    await page.goto('/login');
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);

    // Vuelve a entrar con su contraseña.
    await logIn(page, email);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { level: 1, name: 'TEST Clínica E2E' })).toBeVisible();
  });

  test('un parámetro next externo no provoca una redirección abierta', async ({ page }) => {
    const email = testEmail('redirect');
    await signUpAndConfirm(page, email);
    await registerClinic(page, 'TEST Clínica Redirect');
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/login?next=https%3A%2F%2Fevil.example%2Fdashboard');
    await logIn(page, email);
    await expect(page).toHaveURL(/^http:\/\/localhost:3101\/dashboard$/);
  });

  test('con varias clínicas se puede cambiar la clínica activa', async ({ page }) => {
    await signUpAndConfirm(page, testEmail('multi'));
    await registerClinic(page, 'TEST Clínica Norte');
    await page.getByRole('link', { name: 'Registrar otra clínica' }).click();
    await registerClinic(page, 'TEST Clínica Sur');

    const switcher = page.getByLabel('Clínica activa');
    await switcher.selectOption({ label: 'TEST Clínica Norte' });
    await page.getByRole('button', { name: 'Cambiar' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'TEST Clínica Norte' })).toBeVisible();
  });
});
