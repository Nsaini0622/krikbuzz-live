import {
  useRegisterSW,
} from "virtual:pwa-register/react";

import {
  RefreshCw,
  X,
} from "lucide-react";

export default function PWAUpdatePrompt() {
  const {
    offlineReady: [
      offlineReady,
      setOfflineReady,
    ],

    needRefresh: [
      needRefresh,
      setNeedRefresh,
    ],

    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      console.log(
        "[PWA] Registered",
        registration
      );
    },

    onRegisterError(error) {
      console.error(
        "[PWA] Registration failed",
        error
      );
    },
  });

  if (
    !offlineReady &&
    !needRefresh
  ) {
    return null;
  }

  return (
    <div
      className="kb-pwa-update"
      role="status"
    >
      <div>
        <strong>
          {needRefresh
            ? "New version available"
            : "App ready for offline use"}
        </strong>

        <p className="kb-small">
          {needRefresh
            ? "Reload to get the latest features."
            : "Previously saved scores can be viewed offline."}
        </p>
      </div>

      {needRefresh && (
        <button
          type="button"
          className="kb-pwa-button"
          onClick={() => {
            void updateServiceWorker(true);
          }}
        >
          <RefreshCw size={16} />
          Update
        </button>
      )}

      <button
        type="button"
        aria-label="Dismiss update message"
        className="kb-pwa-button"
        onClick={() => {
          setOfflineReady(false);
          setNeedRefresh(false);
        }}
      >
        <X size={18} />
      </button>
    </div>
  );
}