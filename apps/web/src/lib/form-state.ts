/** Estado que las Server Actions devuelven a los formularios (useActionState). */
export interface FormState {
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  /** Valores no sensibles para volver a rellenar el formulario (nunca contraseñas). */
  values?: Partial<Record<string, string>>;
}

export const initialFormState: FormState = {};
