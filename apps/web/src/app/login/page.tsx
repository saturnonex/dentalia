import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Iniciar sesión · Dental AI' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = typeof params.next === 'string' ? params.next : undefined;
  const expired = params.expired === '1';
  return (
    <main className="auth-page">
      <section className="card" aria-labelledby="login-title">
        <h1 id="login-title">Iniciar sesión</h1>
        <p className="muted">Accede al panel de tu clínica.</p>
        {expired ? (
          <p className="notice" role="status">
            Tu sesión ha caducado. Vuelve a iniciar sesión.
          </p>
        ) : null}
        <LoginForm next={next} />
        <p className="muted small">
          ¿Aún no tienes cuenta? <Link href="/signup">Registra tu clínica</Link>
        </p>
      </section>
    </main>
  );
}
