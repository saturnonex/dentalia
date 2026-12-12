import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { logoutAction } from '@/app/actions/auth';
import { selectClinicAction } from '@/app/actions/clinic';
import { ApiError, apiErrorMessage, getCurrentOrganization } from '@/lib/api/client';
import type { Organization } from '@/lib/api/types';
import { serverEnv } from '@/lib/env';
import { LOGIN_PATH, ONBOARDING_PATH } from '@/lib/routes';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Panel · Dental AI' };

const ROLE_LABELS = { OWNER: 'Propietario', ADMIN: 'Administrador', STAFF: 'Personal' } as const;

const UPCOMING_SECTIONS = [
  'Bandeja de conversaciones',
  'Contactos',
  'Calendario',
  'Automatizaciones',
  'Agente IA',
  'Canales',
  'Integraciones',
  'Informes',
  'Usuarios y permisos',
];

export default async function DashboardPage() {
  const session = await requireSession();
  const active = session.activeOrganization;
  if (active === undefined) redirect(ONBOARDING_PATH);

  let organization: Organization | undefined;
  let loadError: string | undefined;
  try {
    organization = await getCurrentOrganization({
      baseUrl: serverEnv().apiBaseUrl,
      accessToken: session.accessToken,
      organizationId: active.organizationId,
    });
  } catch (error: unknown) {
    if (error instanceof ApiError && error.status === 401) redirect(`${LOGIN_PATH}?expired=1`);
    loadError = apiErrorMessage(error);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="brand">Dental AI</span>
        <div className="topbar-actions">
          {session.me.organizations.length > 1 ? (
            <form action={selectClinicAction} className="inline-form">
              <label htmlFor="clinic-switcher" className="visually-hidden">
                Clínica activa
              </label>
              <select
                id="clinic-switcher"
                name="organizationId"
                defaultValue={active.organizationId}
              >
                {session.me.organizations.map((o) => (
                  <option key={o.organizationId} value={o.organizationId}>
                    {o.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="button secondary">
                Cambiar
              </button>
            </form>
          ) : null}
          <span className="muted small" data-testid="user-email">
            {session.me.email}
          </span>
          <form action={logoutAction}>
            <button type="submit" className="button secondary">
              Cerrar sesión
            </button>
          </form>
        </div>
      </header>
      <main className="content">
        <h1>{active.name}</h1>
        <p className="muted">Tu rol: {ROLE_LABELS[active.role]}</p>
        {loadError === undefined ? null : (
          <p className="form-error" role="alert">
            {loadError}
          </p>
        )}
        {organization === undefined ? null : (
          <section className="card wide" aria-labelledby="clinic-data-title">
            <h2 id="clinic-data-title">Datos de la clínica</h2>
            <dl className="details">
              <dt>Nombre</dt>
              <dd>{organization.name}</dd>
              <dt>Identificador</dt>
              <dd>{organization.slug}</dd>
              <dt>Estado</dt>
              <dd>{organization.status === 'ACTIVE' ? 'Activa' : organization.status}</dd>
              <dt>Alta</dt>
              <dd>{new Date(organization.createdAt).toLocaleDateString('es-ES')}</dd>
            </dl>
          </section>
        )}
        <section className="card wide" aria-labelledby="upcoming-title">
          <h2 id="upcoming-title">Próximamente</h2>
          <ul className="upcoming">
            {UPCOMING_SECTIONS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
        <p className="small">
          <Link href={ONBOARDING_PATH}>Registrar otra clínica</Link>
        </p>
      </main>
    </div>
  );
}
