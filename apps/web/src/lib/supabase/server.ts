import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { serverEnv } from '../env';
import { sessionCookieOptions } from './cookie-options';

/** Cliente de Supabase para Server Components, Server Actions y Route Handlers. */
export async function createSupabaseServerClient() {
  // cookies() primero: marca la ruta como dinámica, así la configuración se lee en tiempo de
  // ejecución y nunca durante el build.
  const cookieStore = await cookies();
  const env = serverEnv();
  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookieOptions: sessionCookieOptions(env.isProduction),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Los Server Components no pueden escribir cookies. El proxy refresca la sesión
          // en cada petición, así que aquí no se pierde nada.
        }
      },
    },
  });
}
