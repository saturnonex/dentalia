'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACTIVE_ORG_COOKIE, activeOrgCookieOptions } from '@/lib/active-org';
import { ApiError, apiErrorMessage, registerOrganization } from '@/lib/api/client';
import { serverEnv } from '@/lib/env';
import type { FormState } from '@/lib/form-state';
import { HOME_PATH, LOGIN_PATH } from '@/lib/routes';
import { requireSession } from '@/lib/session';
import { formText, isUuid, validateClinicName } from '@/lib/validation';

export async function registerClinicAction(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = validateClinicName(form);
  const rawName = formText(form, 'name');
  if (!parsed.ok) return { fieldErrors: parsed.errors, values: { name: rawName } };

  const session = await requireSession();
  const env = serverEnv();
  let organizationId: string;
  try {
    const created = await registerOrganization({
      baseUrl: env.apiBaseUrl,
      accessToken: session.accessToken,
      name: parsed.value.name,
    });
    organizationId = created.id;
  } catch (error: unknown) {
    if (error instanceof ApiError && error.status === 401) redirect(`${LOGIN_PATH}?expired=1`);
    return { message: apiErrorMessage(error), values: { name: rawName } };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE, organizationId, activeOrgCookieOptions(env.isProduction));
  redirect(HOME_PATH);
}

/** Cambia la clínica activa. Solo acepta clínicas en las que el usuario tiene membresía activa. */
export async function selectClinicAction(form: FormData): Promise<void> {
  const id = form.get('organizationId');
  if (typeof id !== 'string' || !isUuid(id)) redirect(HOME_PATH);

  const session = await requireSession();
  const allowed = session.me.organizations.some((o) => o.organizationId === id);
  if (allowed) {
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, id, activeOrgCookieOptions(serverEnv().isProduction));
  }
  redirect(HOME_PATH);
}
