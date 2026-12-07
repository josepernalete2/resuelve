import { AsyncLocalStorage } from 'node:async_hooks';
import type { Hogar, MiembroHogar } from '@prisma/client';

export interface AuthUserPrincipal {
  id: string;
  email: string | null;
  role: string;
  isGuest: boolean;
}

export interface RequestSecurityContext {
  authUser: AuthUserPrincipal;
  hogar: Hogar;
  miembro: MiembroHogar | null;
}

const storage = new AsyncLocalStorage<RequestSecurityContext>();

export function ejecutarConContextoSeguridad<T>(
  ctx: RequestSecurityContext,
  fn: () => T,
): T {
  return storage.run(ctx, fn);
}

export function obtenerContextoSeguridad(): RequestSecurityContext | undefined {
  return storage.getStore();
}
