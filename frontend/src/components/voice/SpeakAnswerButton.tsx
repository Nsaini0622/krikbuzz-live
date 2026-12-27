import {
  useEffect,
  useState,
} from "react";

import {
  Volume2,
  VolumeX,
} from "lucide-react";

interface Props {
  answer: string;
}

export default function SpeakAnswerButton({
  answer,
}: Props) {
  const [speaking, setSpeaking] =
    useState(false);

  const supported =
    "speechSynthesis" in window;

  useEffect(() => {
    return () => {
      if (
        "speechSynthesis" in window
      ) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!supported) {
    return null;
  }

  function speak() {
    const synthesis =
      window.speechSynthesis;

    if (speaking) {
      synthesis.cancel();
      setSpeaking(false);
      return;
    }

    synthesis.cancel();

    const utterance =
      new SpeechSynthesisUtterance(
        answer
      );

    utterance.lang =
      /[\u0900-\u097F]/.test(answer)
        ? "hi-IN"
        : "en-IN";

    utterance.rate = 0.95;
    utterance.pitch = 1;

    utterance.onend = () => {
      setSpeaking(false);
    };

    utterance.onerror = () => {
      setSpeaking(false);
    };

    setSpeaking(true);

    synthesis.speak(utterance);
  }

  return (
    <button
      type="button"
      className="kb-pwa-button"

      aria-label={
        speaking
          ? "Stop reading answer"
          : "Read answer aloud"
      }

      onClick={speak}
    >
      {speaking ? (
        <VolumeX size={16} />
      ) : (
        <Volume2 size={16} />
      )}

      {speaking
        ? "Stop"
        : "Listen"}
    </button>
  );
}