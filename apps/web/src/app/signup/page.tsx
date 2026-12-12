import type { Metadata } from 'next';
import Link from 'next/link';
import { SignupForm } from './signup-form';

export const metadata: Metadata = { title: 'Crear cuenta · Dental AI' };

export default function SignupPage() {
  return (
    <main className="auth-page">
      <section className="card" aria-labelledby="signup-title">
        <h1 id="signup-title">Crea tu cuenta</h1>
        <p className="muted">
          Primero creas tu usuario; después registras tu clínica. Dental AI solo gestiona tareas
          administrativas: no trata historias clínicas.
        </p>
        <SignupForm />
        <p className="muted small">
          ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
        </p>
      </section>
    </main>
  );
}
