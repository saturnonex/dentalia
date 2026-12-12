/**
 * Traduce errores de Supabase Auth a mensajes para el usuario. Los mensajes del login no
 * distinguen entre "email no registrado" y "contraseña incorrecta" (evita enumerar cuentas).
 */
export interface AuthErrorLike {
  code?: string | undefined;
  status?: number | undefined;
  name?: string | undefined;
}

export function loginErrorMessage(error: AuthErrorLike): string {
  if (isUnreachable(error)) return UNREACHABLE;
  switch (error.code) {
    case 'email_not_confirmed':
      return 'Confirma tu email antes de iniciar sesión. Revisa tu bandeja de entrada.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return RATE_LIMITED;
    default:
      if (error.status === 429) return RATE_LIMITED;
      return 'Email o contraseña incorrectos.';
  }
}

export function signupErrorMessage(error: AuthErrorLike): string {
  if (isUnreachable(error)) return UNREACHABLE;
  switch (error.code) {
    case 'weak_password':
      return 'La contraseña es demasiado débil. Usa una más larga y variada.';
    case 'signup_disabled':
    case 'email_provider_disabled':
      return 'El registro está desactivado temporalmente.';
    case 'email_address_invalid':
      return 'El email no es válido.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return RATE_LIMITED;
    default:
      if (error.status === 429) return RATE_LIMITED;
      return 'No se ha podido completar el registro. Inténtalo de nuevo.';
  }
}

const UNREACHABLE =
  'No se ha podido conectar con el servicio de autenticación. Inténtalo de nuevo en unos minutos.';
const RATE_LIMITED = 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.';

function isUnreachable(error: AuthErrorLike): boolean {
  return error.name === 'AuthRetryableFetchError' || error.status === 0;
}
