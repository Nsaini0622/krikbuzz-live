import {
  Download,
  CheckCircle,
} from "lucide-react";

import {
  usePWAInstall,
} from "../../hooks/usePWAInstall";

export default function InstallAppButton() {
  const {
    canInstall,
    installed,
    install,
  } = usePWAInstall();

  if (installed) {
    return (
      <span className="kb-pwa-installed">
        <CheckCircle size={16} />
        App installed
      </span>
    );
  }

  if (!canInstall) {
    return (
      <details className="kb-install-help">
        <summary>Install app</summary>

        <p className="kb-small kb-muted">
          Open your browser menu and choose
          Install app or Add to Home Screen,
          if available.
        </p>
      </details>
    );
  }

  return (
    <button
      type="button"
      className="kb-pwa-button"
      onClick={() => {
        void install().catch(console.error);
      }}
    >
      <Download size={18} />
      Install App
    </button>
  );
}