'use client';

/** Error al cargar la página (por ejemplo, la API no responde). Sin detalles internos. */
export default function OnboardingError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="auth-page">
      <section className="card" role="alert">
        <h1>No se ha podido cargar la página</h1>
        <p>El servidor no responde. Inténtalo de nuevo en unos minutos.</p>
        <button type="button" className="button" onClick={reset}>
          Reintentar
        </button>
      </section>
    </main>
  );
}
