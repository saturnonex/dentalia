/** Validación de formularios. Se ejecuta en el servidor (Server Actions) antes de llamar a nadie. */

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export type Validated<T, K extends string> =
  { ok: true; value: T } | { ok: false; errors: FieldErrors<K> };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 8;
/** bcrypt (Supabase Auth) solo usa los primeros 72 bytes. */
export const PASSWORD_MAX_BYTES = 72;
export const CLINIC_NAME_MIN = 2;
export const CLINIC_NAME_MAX = 120;

export function formText(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}

function emailError(email: string): string | undefined {
  if (email === '') return 'Introduce tu email.';
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return 'El email no es válido.';
  return undefined;
}

export interface Credentials {
  email: string;
  password: string;
}

export function validateLogin(form: FormData): Validated<Credentials, 'email' | 'password'> {
  const email = formText(form, 'email').trim().toLowerCase();
  const password = formText(form, 'password');
  const errors: FieldErrors<'email' | 'password'> = {};
  const emailProblem = emailError(email);
  if (emailProblem !== undefined) errors.email = emailProblem;
  if (password === '') errors.password = 'Introduce tu contraseña.';
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { email, password } };
}

export type SignupField = 'email' | 'password' | 'passwordConfirm';

export function validateSignup(form: FormData): Validated<Credentials, SignupField> {
  const email = formText(form, 'email').trim().toLowerCase();
  const password = formText(form, 'password');
  const passwordConfirm = formText(form, 'passwordConfirm');
  const errors: FieldErrors<SignupField> = {};

  const emailProblem = emailError(email);
  if (emailProblem !== undefined) errors.email = emailProblem;

  if (password.length < PASSWORD_MIN) {
    errors.password = `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`;
  } else if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    errors.password = 'La contraseña es demasiado larga.';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'La contraseña debe incluir letras y números.';
  }

  if (passwordConfirm !== password) errors.passwordConfirm = 'Las contraseñas no coinciden.';

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { email, password } };
}

export function validateClinicName(form: FormData): Validated<{ name: string }, 'name'> {
  // Mismas reglas que CreateOrganizationDto en la API (trim + 2..120).
  const name = formText(form, 'name').trim();
  if (name.length < CLINIC_NAME_MIN || name.length > CLINIC_NAME_MAX) {
    return {
      ok: false,
      errors: {
        name: `El nombre debe tener entre ${CLINIC_NAME_MIN} y ${CLINIC_NAME_MAX} caracteres.`,
      },
    };
  }
  return { ok: true, value: { name } };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
