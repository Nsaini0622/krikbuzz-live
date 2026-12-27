import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Target,
  Lock,
  CheckCircle,
} from "lucide-react";

import { useAuthStore } from "../../stores/auth.store";

import type {
  Prediction,
  PredictionBucket,
  PredictionInput,
  PredictionWindow,
} from "../../types/prediction";

interface Props {
  predictionWindow: PredictionWindow | null;
  history: Prediction[];
  submitting: boolean;
  error: string | null;
  connected: boolean;

  onSubmit: (
    input: PredictionInput
  ) => Promise<boolean>;
}

const options: {
  bucket: PredictionBucket;
  label: string;
}[] = [
  {
    bucket: "0-5",
    label: "Low scoring",
  },
  {
    bucket: "6-10",
    label: "Balanced",
  },
  {
    bucket: "11+",
    label: "High scoring",
  },
];

export default function PredictionPanel({
  predictionWindow,
  history,
  submitting,
  error,
  connected,
  onSubmit,
}: Props) {
  const user = useAuthStore(
    (state) => state.user
  );

  const [selected, setSelected] =
    useState<PredictionBucket | null>(null);

  const existing = history.find(
    (item) =>
      item.cycle === predictionWindow?.cycle &&
      item.innings === predictionWindow.innings &&
      item.over === predictionWindow.over
  );

  const disabled =
    !connected ||
    !predictionWindow?.open ||
    predictionWindow.over === null ||
    !!existing ||
    submitting ||
    user?.role !== "fan";

  async function handleSubmit() {
    if (
      disabled ||
      !selected ||
      !predictionWindow ||
      predictionWindow.over === null
    ) {
      return;
    }

    const success = await onSubmit({
      cycle: predictionWindow.cycle,
      innings: predictionWindow.innings,
      over: predictionWindow.over,
      bucket: selected,
    });

    if (success) {
      setSelected(null);
    }
  }

  return (
    <section
      id="prediction-panel"
      className="kb-card kb-stack">
      <div className="kb-row">
        <Target
          className="kb-primary"
          aria-hidden="true"
        />

        <h2 className="kb-heading">
          Predict the next over
        </h2>
      </div>

      {!predictionWindow ? (
        <div className="kb-empty">
          Loading prediction window...
        </div>
      ) : (
        <>
          <div className="kb-row kb-between kb-wrap">
            <div>
              <strong className="kb-prediction-over">
                {predictionWindow.over !== null
                  ? `Over ${predictionWindow.over}`
                  : "Predictions closed"}
              </strong>

              <div className="kb-small kb-muted">
                Cycle {predictionWindow.cycle}
                {" · "}
                Innings {predictionWindow.innings}
              </div>
            </div>

            <span
              className={`kb-status ${
                predictionWindow.open && connected
                  ? "kb-primary"
                  : "kb-muted"
              }`}
            >
              {predictionWindow.open && connected
                ? "Open"
                : "Closed"}
            </span>
          </div>

          <p className="kb-muted">
            How many runs will be scored in
            the upcoming over?
          </p>

          <div
            className="kb-prediction-options"
            role="group"
            aria-label="Choose predicted runs"
          >
            {options.map((option) => (
              <button
                type="button"
                key={option.bucket}
                disabled={disabled}
                aria-pressed={
                  (existing?.bucket ?? selected) ===
                  option.bucket
                }
                className="kb-prediction-option"
                onClick={() =>
                  setSelected(option.bucket)
                }
              >
                <strong>{option.bucket}</strong>

                <span className="kb-small">
                  Runs
                </span>

                <span className="kb-small kb-muted">
                  {option.label}
                </span>
              </button>
            ))}
          </div>

          {!user ? (
            <Link
              to="/login"
              className="kb-button kb-prediction-login"
            >
              Login to predict
            </Link>
          ) : user.role !== "fan" ? (
            <p className="kb-muted kb-small">
              Predictions are available to fan accounts.
            </p>
          ) : existing ? (
            <div
              className="kb-stat kb-row"
              role="status"
            >
              <CheckCircle
                className="kb-primary"
                aria-hidden="true"
              />

              <div>
                <strong>
                  Prediction submitted
                </strong>

                <div className="kb-small kb-muted">
                  {existing.bucket} runs
                  {" · "}
                  {existing.status}
                </div>
              </div>
            </div>
          ) : (
            <button
              className="kb-button"
              disabled={disabled || !selected}
              onClick={() => void handleSubmit()}
            >
              {submitting
                ? "Submitting..."
                : "Submit prediction"}
            </button>
          )}

          {!connected && (
            <p className="kb-small kb-muted">
              Reconnecting. Predictions are
              temporarily disabled.
            </p>
          )}

          {!predictionWindow.open && (
            <p className="kb-small kb-muted">
              {predictionWindow.reason}
            </p>
          )}

          {error && (
            <p className="kb-danger" role="alert">
              {error}
            </p>
          )}

          <div className="kb-row kb-small kb-muted">
            <Lock size={15} aria-hidden="true" />
            Predictions lock on the first delivery.
          </div>

          <div className="kb-prediction-rewards">
            <div className="kb-stat">
              <strong className="kb-primary">
                +10
              </strong>

              <div className="kb-small">
                Exact match
              </div>
            </div>

            <div className="kb-stat">
              <strong>+3</strong>

              <div className="kb-small">
                Adjacent
              </div>
            </div>

            <div className="kb-stat">
              <strong>0</strong>

              <div className="kb-small">
                Incorrect
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}