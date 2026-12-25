import { AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  message: string;
  onRetry: () => void;
}

export default function ErrorState({
  message,
  onRetry,
}: Props) {
  return (
    <div className="kb-card kb-stack" role="alert">
      <AlertCircle
        size={36}
        className="kb-danger"
        aria-hidden="true"
      />

      <h2 className="kb-heading">
        Unable to load information
      </h2>

      <p className="kb-muted">{message}</p>

      <div>
        <button
          className="kb-button kb-row"
          onClick={onRetry}
        >
          <RefreshCw size={17} aria-hidden="true" />
          Try again
        </button>
      </div>
    </div>
  );
}