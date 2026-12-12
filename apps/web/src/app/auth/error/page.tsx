import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Enlace no válido · Dental AI' };

export default function AuthErrorPage() {
  return (
    <main className="auth-page">
      <section className="card" aria-labelledby="auth-error-title">
        <h1 id="auth-error-title">No hemos podido validar el enlace</h1>
        <p>
          El enlace ha caducado, ya se usó o se abrió en otro navegador. Si ya confirmaste tu email,
          inicia sesión directamente.
        </p>
        <p>
          <Link className="button" href="/login">
            Ir a iniciar sesión
          </Link>
        </p>
      </section>
    </main>
  );
}
