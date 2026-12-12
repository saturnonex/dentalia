import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Revisa tu email · Dental AI' };

export default function CheckEmailPage() {
  return (
    <main className="auth-page">
      <section className="card" aria-labelledby="check-title">
        <h1 id="check-title">Revisa tu email</h1>
        <p>
          Si el email es válido, te hemos enviado un enlace de confirmación. Ábrelo en este mismo
          navegador para continuar con el registro de tu clínica.
        </p>
        <p className="muted small">
          ¿Ya lo has confirmado? <Link href="/login">Inicia sesión</Link>
        </p>
      </section>
    </main>
  );
}
