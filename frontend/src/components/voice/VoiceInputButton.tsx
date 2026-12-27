import {
  useState,
} from "react";

import {
  Mic,
  MicOff,
} from "lucide-react";

import {
  useVoiceRecognition,
} from "../../hooks/useVoiceRecognition";

interface Props {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

export default function VoiceInputButton({
  onTranscript,
  disabled = false,
}: Props) {
  const [language, setLanguage] =
    useState("en-IN");

  const {
    supported,
    listening,
    error,
    start,
    stop,
  } = useVoiceRecognition(
    onTranscript
  );

  if (!supported) {
    return (
      <p className="kb-small kb-muted">
        Voice input is unavailable.
        You can still type your question.
      </p>
    );
  }

  return (
    <div className="kb-stack">
      <div className="kb-row kb-wrap">
        <select
          className="kb-voice-select"
          aria-label="Voice input language"

          value={language}

          disabled={listening}

          onChange={event => {
            setLanguage(
              event.target.value
            );
          }}
        >
          <option value="en-IN">
            English
          </option>

          <option value="hi-IN">
            Hindi
          </option>
        </select>

        <button
          type="button"

          className={
            listening
              ? "kb-pwa-button kb-listening"
              : "kb-pwa-button"
          }

          // aria-label={
          //   listening
          //     ? "Stop listening"
          //     : "Start voice input"
          // }

          aria-pressed={listening}

          disabled={
            disabled && !listening
          }

          onClick={() => {
            if (listening) {
              stop();
            } else {
              start(language);
            }
          }}
        >
          {listening ? (
            <MicOff size={18} />
          ) : (
            <Mic size={18} />
          )}

          {listening
            ? "Stop"
            : "Speak"}
        </button>
      </div>

      {listening && (
        <p
          role="status"
          className="kb-primary kb-small"
        >
          Listening to your question...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="kb-danger kb-small"
        >
          {error}
        </p>
      )}
    </div>
  );
}