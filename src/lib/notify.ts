'use client';
// System notifications. Browsers only allow them on HTTPS or localhost; elsewhere
// we fall back to the in-app banner + sound, which always work.

export type Permission = NotificationPermission | 'unsupported';

export function notifySupported(): boolean {
  return typeof window !== 'undefined' && window.isSecureContext && 'Notification' in window;
}

export function permission(): Permission {
  return notifySupported() ? Notification.permission : 'unsupported';
}

let registration: Promise<ServiceWorkerRegistration | null> | null = null;
export function registerSW() {
  if (registration) return registration;
  registration = 'serviceWorker' in navigator && window.isSecureContext
    ? navigator.serviceWorker.register('/sw.js').catch(() => null)
    : Promise.resolve(null);
  return registration;
}

/** Call from a tap/click so every browser shows the prompt. */
export async function askPermission(): Promise<Permission> {
  if (!notifySupported()) return 'unsupported';
  registerSW();
  if (Notification.permission !== 'default') return Notification.permission;
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

export async function systemNotify(opts: { title: string; body: string; url: string; tag?: string; renotify?: boolean }) {
  if (permission() !== 'granted') return false;
  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body: opts.body,
    tag: opts.tag,
    renotify: opts.renotify,
    icon: '/icon-192.png',
    badge: '/badge.png',
    vibrate: [120, 60, 120],
    data: { url: opts.url },
  };
  try {
    // Android Chrome only allows notifications through a service worker.
    const reg = await registerSW();
    if (reg) {
      await reg.showNotification(opts.title, options);
      return true;
    }
    const n = new Notification(opts.title, options);
    n.onclick = () => { window.focus(); location.href = opts.url; };
    return true;
  } catch {
    return false;
  }
}
