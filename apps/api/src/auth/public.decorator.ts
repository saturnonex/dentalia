import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'dentalia:isPublic';

/** Marca una ruta como pública (sin token). Usar solo en rutas sin datos de clínicas. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
