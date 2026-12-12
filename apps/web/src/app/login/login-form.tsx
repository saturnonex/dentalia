'use client';

import { useActionState } from 'react';
import { loginAction } from '@/app/actions/auth';
import { Field } from '@/components/field';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/form-state';

export function LoginForm({ next }: { next: string | undefined }) {
  const [state, formAction] = useActionState(loginAction, initialFormState);
  return (
    <form action={formAction} noValidate>
      <FormMessage message={state.message} />
      {next === undefined ? null : <input type="hidden" name="next" value={next} />}
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        maxLength={254}
      />
      <Field
        name="password"
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
      />
      <SubmitButton pendingText="Entrando…">Iniciar sesión</SubmitButton>
    </form>
  );
}
