import { api } from '../services/api';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function soportaPushEnNavegador(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function registrarServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  } catch {
    return null;
  }
}

export async function obtenerSuscripcionActiva(): Promise<PushSubscription | null> {
  if (!soportaPushEnNavegador()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function activarNotificacionesPush(opciones?: {
  miembroId?: string | null;
  authUserId?: string | null;
}): Promise<boolean> {
  if (!soportaPushEnNavegador()) {
    throw new Error('Tu navegador no soporta notificaciones Push.');
  }

  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') {
    throw new Error('Activa el permiso de notificaciones en tu navegador.');
  }

  const reg =
    (await registrarServiceWorker()) ?? (await navigator.serviceWorker.ready);

  const { publicKey } = await api.getVapidPublicKey();
  const appServerKey = urlBase64ToUint8Array(publicKey);

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKey.buffer as ArrayBuffer,
    });
  }

  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('No se pudieron generar las llaves de notificación.');
  }

  await api.suscribirPush({
    endpoint: json.endpoint,
    keys: {
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    },
    miembroId: opciones?.miembroId ?? null,
    authUserId: opciones?.authUserId ?? null,
  });

  return true;
}

export async function desactivarNotificacionesPush(): Promise<void> {
  const sub = await obtenerSuscripcionActiva();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => undefined);
  await api.desuscribirPush(endpoint).catch(() => undefined);
}
