import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { ONBOARDING_PATH, safeNextPath } from '@/lib/routes';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const OTP_TYPES: readonly EmailOtpType[] = [
  'signup',
  'email',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
];

function isOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (OTP_TYPES as readonly string[]).includes(value);
}

/**
 * Destino del enlace de confirmación de email. Acepta los dos formatos de Supabase:
 * `token_hash` + `type` (plantilla recomendada) y `code` (flujo PKCE por defecto).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNextPath(params.get('next'), ONBOARDING_PATH);
  const tokenHash = params.get('token_hash');
  const type = params.get('type');
  const code = params.get('code');

  if (tokenHash === null && code === null) {
    return NextResponse.redirect(new URL('/auth/error', request.url));
  }

  const supabase = await createSupabaseServerClient();
  let failed: boolean;
  if (tokenHash !== null && isOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    failed = error !== null;
  } else if (code !== null) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failed = error !== null;
  } else {
    failed = true;
  }

  return NextResponse.redirect(new URL(failed ? '/auth/error' : next, request.url));
}
