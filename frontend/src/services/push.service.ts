import { api } from "./api";

export function isPushSupported() {
  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function decodeVapidKey(
  value: string
): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat(
    (4 - value.length % 4) % 4
  );

  const base64 =
    (value + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");

  const decoded = window.atob(base64);

  const result =
    new Uint8Array(decoded.length);

  for (
    let i = 0;
    i < decoded.length;
    i++
  ) {
    result[i] =
      decoded.charCodeAt(i);
  }

  return result;
}

async function getRegistration() {
  const registration =
    await navigator.serviceWorker
      .getRegistration();

  if (!registration?.active) {
    throw new Error(
      "Service worker is not ready. Reload the production app."
    );
  }

  return registration;
}

export async function getCurrentSubscription() {
  if (!isPushSupported()) {
    return null;
  }

  const registration =
    await navigator.serviceWorker
      .getRegistration();

  return (
    await registration?.pushManager
      .getSubscription()
  ) ?? null;
}

export async function subscribeToPush() {
  if (!isPushSupported()) {
    throw new Error(
      "Push notifications are not supported"
    );
  }

  // Request permission from a direct user action.
  const permission =
    await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error(
      "Notification permission was not granted"
    );
  }

  const response = await api.get(
    "/push/public-key"
  );

  const {
    enabled,
    publicKey,
  } = response.data;

  if (!enabled || !publicKey) {
    throw new Error(
      "Push notifications are disabled on the server"
    );
  }

  const registration =
    await getRegistration();

  let subscription =
    await registration.pushManager
      .getSubscription();

  if (!subscription) {
    subscription =
      await registration.pushManager
        .subscribe({
          userVisibleOnly: true,

          applicationServerKey:
            decodeVapidKey(publicKey),
        });
  }

  const data = subscription.toJSON();

  await api.post(
    "/push/subscribe",
    {
      endpoint: data.endpoint,
      keys: data.keys,
    }
  );

  return subscription;
}

export async function unsubscribeFromPush() {
  const subscription =
    await getCurrentSubscription();

  if (!subscription) {
    return;
  }

  const data = subscription.toJSON();

  await api.post(
    "/push/unsubscribe",
    {
      endpoint: data.endpoint,
      auth: data.keys?.auth,
    }
  );

  await subscription.unsubscribe();
}