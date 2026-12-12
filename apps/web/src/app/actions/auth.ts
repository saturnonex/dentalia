'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACTIVE_ORG_COOKIE } from '@/lib/active-org';
import { loginErrorMessage, signupErrorMessage } from '@/lib/auth-errors';
import { serverEnv } from '@/lib/env';
import type { FormState } from '@/lib/form-state';
import { LOGIN_PATH, ONBOARDING_PATH, safeNextPath } from '@/lib/routes';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formText, validateLogin, validateSignup } from '@/lib/validation';

export async function loginAction(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = validateLogin(form);
  const email = formText(form, 'email');
  if (!parsed.ok) return { fieldErrors: parsed.errors, values: { email } };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.value);
  if (error !== null) return { message: loginErrorMessage(error), values: { email } };

  const next = form.get('next');
  redirect(safeNextPath(typeof next === 'string' ? next : null));
}

export async function signupAction(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = validateSignup(form);
  const email = formText(form, 'email');
  if (!parsed.ok) return { fieldErrors: parsed.errors, values: { email } };

  const env = serverEnv();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    ...parsed.value,
    options: {
      emailRedirectTo: `${env.appUrl}/auth/confirm?next=${encodeURIComponent(ONBOARDING_PATH)}`,
    },
  });
  if (error !== null) return { message: signupErrorMessage(error), values: { email } };

  // Mismo resultado exista o no la cuenta: Supabase no revela emails registrados si la
  // confirmación por email está activa, y la interfaz tampoco lo hace.
  redirect('/signup/check-email');
}

export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  // Errores de red al cerrar sesión no deben dejar al usuario dentro: las cookies locales
  // se borran igualmente con scope 'local'.
  await supabase.auth.signOut({ scope: 'local' });
  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_ORG_COOKIE);
  redirect(LOGIN_PATH);
}
