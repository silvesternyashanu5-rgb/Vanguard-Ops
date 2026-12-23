type UpdateListener = (newVersion: string) => void;

const listeners = new Set<UpdateListener>();
let initialBuildVersion: string | null = null;
let updateDetectedVersion: string | null = null;
let swRegistrationRef: ServiceWorkerRegistration | null = null;
let isStarted = false;
let isApplying = false;

export function notifyLiveUpdateAvailable(version: string) {
  updateDetectedVersion = version;
  listeners.forEach(cb => cb(version));
}

export function subscribeToLiveUpdates(listener: UpdateListener): () => void {
  listeners.add(listener);
  if (updateDetectedVersion) {
    listener(updateDetectedVersion);
  }
  return () => {
    listeners.delete(listener);
  };
}

export function attachServiceWorkerRegistration(reg: ServiceWorkerRegistration) {
  swRegistrationRef = reg;
}

export async function checkForLiveUpdate(): Promise<void> {
  if (typeof window === 'undefined' || !navigator.onLine) return;

  try {
    await swRegistrationRef?.update().catch(() => {});
  } catch {
    // Ignore transient SW check failures
  }

  try {
    const res = await fetch(`/api/version?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return;
    const data = (await res.json()) as { version?: string };
    const latest = typeof data?.version === 'string' ? data.version.trim() : '';
    if (!latest) return;

    if (!initialBuildVersion) {
      initialBuildVersion = latest;
      return;
    }

    if (latest !== initialBuildVersion) {
      notifyLiveUpdateAvailable(latest);
    }
  } catch {
    // Offline or transient network error — keep playing cached build
  }
}

export function startLiveUpdateMonitor() {
  if (isStarted || typeof window === 'undefined') return;
  isStarted = true;

  void checkForLiveUpdate();

  const intervalId = window.setInterval(() => {
    void checkForLiveUpdate();
  }, 45_000);

  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForLiveUpdate();
    }
  });

  window.addEventListener('online', () => {
    void checkForLiveUpdate();
  });

  if ('serviceWorker' in navigator) {
    let hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      notifyLiveUpdateAvailable(`sw_${Date.now()}`);
    });
  }

  // Keep interval referenced only for app lifetime
  void intervalId;
}

export async function applyLiveUpdateNow(): Promise<void> {
  if (isApplying || typeof window === 'undefined' || !navigator.onLine) return;
  isApplying = true;
  try {
    if (swRegistrationRef?.waiting) {
      swRegistrationRef.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  } catch {
    // Proceed with reload while online
  }
  window.location.reload();
}
