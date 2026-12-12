import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACTIVE_ORG_COOKIE, chooseActiveOrganization } from './active-org';
import { ApiError, getMe } from './api/client';
import type { Me, MeOrganization } from './api/types';
import { serverEnv } from './env';
import { LOGIN_PATH } from './routes';
import { createSupabaseServerClient } from './supabase/server';

export interface AuthenticatedSession {
  accessToken: string;
  me: Me;
  activeOrganization: MeOrganization | undefined;
}

/**
 * Verifica la sesión en el servidor (además del proxy) y carga el usuario desde la API.
 * Si no hay sesión válida, o la API rechaza el token, redirige al login.
 */
export async function requireSession(): Promise<AuthenticatedSession> {
  const supabase = await createSupabaseServerClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError !== null || claims === null) redirect(LOGIN_PATH);

  // getClaims ya verificó la firma; aquí solo se recupera el token para reenviarlo a la API.
  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (accessToken === undefined) redirect(LOGIN_PATH);

  let me: Me;
  try {
    me = await getMe({ baseUrl: serverEnv().apiBaseUrl, accessToken });
  } catch (error: unknown) {
    if (error instanceof ApiError && error.status === 401) redirect(`${LOGIN_PATH}?expired=1`);
    throw error;
  }

  const cookieStore = await cookies();
  const activeOrganization = chooseActiveOrganization(
    me.organizations,
    cookieStore.get(ACTIVE_ORG_COOKIE)?.value,
  );
  return { accessToken, me, activeOrganization };
}
