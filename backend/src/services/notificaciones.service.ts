import webpush from 'web-push';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { obtenerHogarActual } from './hogar.service';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export interface SuscripcionPushInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  miembroId?: string | null;
  authUserId?: string | null;
  userAgent?: string | null;
}

let vapidKeysCache: { publicKey: string; privateKey: string } | null = null;

function asegurarVapidConfigurado(): { publicKey: string; privateKey: string } {
  if (vapidKeysCache) return vapidKeysCache;

  const envPub = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPriv = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || 'mailto:familia@resuelve.app';

  if (envPub && envPriv) {
    vapidKeysCache = { publicKey: envPub, privateKey: envPriv };
  } else {
    // Respaldo automático en desarrollo si aún no se definieron en .env
    vapidKeysCache = webpush.generateVAPIDKeys();
  }

  webpush.setVapidDetails(
    subject,
    vapidKeysCache.publicKey,
    vapidKeysCache.privateKey,
  );
  return vapidKeysCache;
}

export function obtenerVapidPublicKey(): string {
  return asegurarVapidConfigurado().publicKey;
}

export async function guardarSuscripcionPush(input: SuscripcionPushInput) {
  if (
    !input?.endpoint ||
    !input?.keys?.p256dh ||
    !input?.keys?.auth
  ) {
    throw new AppError(
      400,
      'La suscripción Push es inválida (faltan endpoint o claves).',
    );
  }

  const hogar = await obtenerHogarActual();

  return prisma.pushSubscription.upsert({
    where: { endpoint: input.endpoint },
    update: {
      hogarId: hogar.id,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      miembroId: input.miembroId ?? null,
      authUserId: input.authUserId ?? null,
      userAgent: input.userAgent ?? null,
    },
    create: {
      hogarId: hogar.id,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      miembroId: input.miembroId ?? null,
      authUserId: input.authUserId ?? null,
      userAgent: input.userAgent ?? null,
    },
  });
}

export async function eliminarSuscripcionPush(endpoint: string): Promise<void> {
  if (!endpoint) return;
  await prisma.pushSubscription.deleteMany({
    where: { endpoint },
  });
}

export async function enviarPushAHogar(
  hogarId: string,
  payload: PushPayload,
  opciones?: { excluirMiembroId?: string | null },
): Promise<{ enviados: number; eliminados: number }> {
  asegurarVapidConfigurado();

  const suscripciones = await prisma.pushSubscription.findMany({
    where: {
      hogarId,
      ...(opciones?.excluirMiembroId
        ? {
            OR: [
              { miembroId: null },
              { miembroId: { not: opciones.excluirMiembroId } },
            ],
          }
        : {}),
    },
  });

  if (suscripciones.length === 0) {
    return { enviados: 0, eliminados: 0 };
  }

  const mensajeJson = JSON.stringify(payload);
  let enviados = 0;
  let eliminados = 0;

  await Promise.all(
    suscripciones.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          mensajeJson,
        );
        enviados += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        // Limpiar suscripciones expiradas o revocadas por el navegador
        if (statusCode === 404 || statusCode === 410) {
          eliminados += 1;
          await prisma.pushSubscription
            .delete({ where: { id: sub.id } })
            .catch(() => undefined);
        }
      }
    }),
  );

  return { enviados, eliminados };
}

/**
 * Dispara notificaciones en segundo plano sin bloquear la respuesta HTTP.
 */
export function dispararPushAHogar(
  hogarId: string,
  payload: PushPayload,
  opciones?: { excluirMiembroId?: string | null },
): void {
  void enviarPushAHogar(hogarId, payload, opciones).catch((err) => {
    console.warn('No se pudo enviar notificación Push:', err);
  });
}
