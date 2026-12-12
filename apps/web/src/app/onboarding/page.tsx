import type { Metadata } from 'next';
import Link from 'next/link';
import { requireSession } from '@/lib/session';
import { ClinicForm } from './clinic-form';

export const metadata: Metadata = { title: 'Registrar clínica · Dental AI' };

export default async function OnboardingPage() {
  const { me } = await requireSession();
  const hasClinics = me.organizations.length > 0;
  return (
    <main className="auth-page">
      <section className="card" aria-labelledby="onboarding-title">
        <h1 id="onboarding-title">Registra tu clínica</h1>
        <p className="muted">
          Quedarás como propietario (OWNER) de la clínica y podrás invitar a tu equipo más adelante.
        </p>
        <ClinicForm />
        {hasClinics ? (
          <p className="muted small">
            <Link href="/dashboard">Volver al panel</Link>
          </p>
        ) : null}
      </section>
    </main>
  );
}
