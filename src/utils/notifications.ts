export type AppNotificationPermission = NotificationPermission | 'unsupported';

export function getNotificationPermission(): AppNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestAppNotificationPermission(): Promise<AppNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function sendAppNotification(options: {
  title: string;
  body: string;
  tag?: string;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const notificationOptions: NotificationOptions = {
    body: options.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: options.tag,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(options.title, notificationOptions);
        return true;
      }
    }
    new Notification(options.title, notificationOptions);
    return true;
  } catch {
    return false;
  }
}

export function formatAlgerianWhatsAppNumber(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 9) return null;
  if (digits.startsWith('213') && digits.length >= 12) {
    return digits;
  }
  if (digits.startsWith('00213') && digits.length >= 14) {
    return digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return `213${digits.slice(1)}`;
  }
  if (!digits.startsWith('0') && digits.length === 9) {
    return `213${digits}`;
  }
  return digits;
}

export function formatAlgerianE164(rawPhone: string): string | null {
  const wa = formatAlgerianWhatsAppNumber(rawPhone);
  if (!wa) return null;
  return `+${wa}`;
}

