'use client';

import { useActionState } from 'react';
import { registerClinicAction } from '@/app/actions/clinic';
import { Field } from '@/components/field';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/form-state';
import { CLINIC_NAME_MAX } from '@/lib/validation';

export function ClinicForm() {
  const [state, formAction] = useActionState(registerClinicAction, initialFormState);
  return (
    <form action={formAction} noValidate>
      <FormMessage message={state.message} />
      <Field
        name="name"
        label="Nombre de la clínica"
        autoComplete="organization"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        maxLength={CLINIC_NAME_MAX}
      />
      <SubmitButton pendingText="Registrando…">Registrar clínica</SubmitButton>
    </form>
  );
}
