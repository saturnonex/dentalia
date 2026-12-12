import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export const FAKE_SUPABASE_URL = 'http://127.0.0.1:54329';
export const PASSWORD = 'ClaveE2E1234';

/** Email ficticio único (dominio reservado .test). */
export function testEmail(label: string): string {
  return `${label}-${randomUUID().slice(0, 8)}@example.test`;
}

/** Lee el token del "email" de confirmación desde el servidor de pruebas. */
export async function confirmationLink(email: string, next = '/onboarding'): Promise<string> {
  const response = await fetch(
    `${FAKE_SUPABASE_URL}/__test__/confirmation-token?email=${encodeURIComponent(email)}`,
  );
  expect(response.ok).toBe(true);
  const { token_hash: tokenHash } = (await response.json()) as { token_hash: string };
  return `/auth/confirm?token_hash=${tokenHash}&type=signup&next=${encodeURIComponent(next)}`;
}

export async function signUp(page: Page, email: string): Promise<void> {
  await page.goto('/signup');
  await page.getByLabel('Email profesional').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Repite la contraseña').fill(PASSWORD);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page).toHaveURL(/\/signup\/check-email$/);
}

/** Registro + confirmación: deja al usuario con sesión en /onboarding. */
export async function signUpAndConfirm(page: Page, email: string): Promise<void> {
  await signUp(page, email);
  await page.goto(await confirmationLink(email));
  await expect(page).toHaveURL(/\/onboarding$/);
}

export async function registerClinic(page: Page, name: string): Promise<void> {
  await page.getByLabel('Nombre de la clínica').fill(name);
  await page.getByRole('button', { name: 'Registrar clínica' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

export async function logIn(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
}
