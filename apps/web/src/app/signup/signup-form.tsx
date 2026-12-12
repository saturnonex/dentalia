'use client';

import { useActionState } from 'react';
import { signupAction } from '@/app/actions/auth';
import { Field } from '@/components/field';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/form-state';
import { PASSWORD_MIN } from '@/lib/validation';

export function SignupForm() {
  const [state, formAction] = useActionState(signupAction, initialFormState);
  return (
    <form action={formAction} noValidate>
      <FormMessage message={state.message} />
      <Field
        name="email"
        label="Email profesional"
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
        autoComplete="new-password"
        hint={`Mínimo ${PASSWORD_MIN} caracteres, con letras y números.`}
        error={state.fieldErrors?.password}
      />
      <Field
        name="passwordConfirm"
        label="Repite la contraseña"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.passwordConfirm}
      />
      <SubmitButton pendingText="Creando cuenta…">Crear cuenta</SubmitButton>
    </form>
  );
}
