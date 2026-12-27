import {
  useEffect,
  useState,
} from "react";

import {
  Bell,
  BellOff,
  LoaderCircle,
} from "lucide-react";

import {
  getCurrentSubscription,
  isPushSupported,
  subscribeToPush,
  unsubscribeFromPush,
} from "../../services/push.service";

export default function NotificationPanel() {
  const supported = isPushSupported();

  const [subscribed, setSubscribed] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const subscription =
          await getCurrentSubscription();

        if (active) {
          setSubscribed(
            !!subscription
          );
        }
      } catch {
        if (active) {
          setError(
            "Unable to check notification settings."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  async function toggle() {
    setLoading(true);
    setError("");

    try {
      if (subscribed) {
        await unsubscribeFromPush();
        setSubscribed(false);
      } else {
        await subscribeToPush();
        setSubscribed(true);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="notifications"
      className="kb-card kb-stack"
    >
      <h2 className="kb-heading">
          Wicket Alerts
        </h2>
      <div className="kb-row">
        <Bell size={22} />
      </div>

      <p className="kb-muted kb-small">
        Receive a notification when
        a wicket falls in the demo match.
      </p>

      {!supported ? (
        <p className="kb-small kb-muted">
          Notifications are unavailable
          in this browser or connection.
        </p>
      ) : (
        <button
          type="button"
          className="kb-pwa-button"

          disabled={loading}

          aria-pressed={subscribed}

          onClick={() => {
            void toggle();
          }}
        >
          {loading ? (
            <LoaderCircle
              size={18}
              className="kb-spin"
            />
          ) : subscribed ? (
            <BellOff size={18} />
          ) : (
            <Bell size={18} />
          )}

          {loading
            ? "Please wait..."
            : subscribed
              ? "Disable notifications"
              : "Enable notifications"}
        </button>
      )}

      {supported && subscribed && (
        <p className="kb-primary kb-small">
          Wicket alerts are enabled
          on this browser.
        </p>
      )}

      {error && (
        <p
          className="kb-danger kb-small"
          role="alert"
        >
          {error}
        </p>
      )}
    </section>
  );
}