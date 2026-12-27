import {
  useEffect,
  useRef,
  useState,
} from "react";

type RecognitionConstructor =
  new () => SpeechRecognition;

function getRecognitionConstructor():
  RecognitionConstructor | undefined {
  const browser = window as Window & {
    SpeechRecognition?:
      RecognitionConstructor;

    webkitSpeechRecognition?:
      RecognitionConstructor;
  };

  return (
    browser.SpeechRecognition ||
    browser.webkitSpeechRecognition
  );
}

export function useVoiceRecognition(
  onTranscript: (text: string) => void
) {
  const recognitionRef =
    useRef<SpeechRecognition | null>(
      null
    );

  const [listening, setListening] =
    useState(false);

  const [error, setError] =
    useState("");

  const supported =
    !!getRecognitionConstructor();

  useEffect(() => {
    return () => {
      const recognition =
        recognitionRef.current;

      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.onstart = null;

        recognition.abort();
      }

      recognitionRef.current = null;
    };
  }, []);

  function start(
    language = "en-IN"
  ) {
    if (recognitionRef.current) {
      return;
    }

    const Recognition =
      getRecognitionConstructor();

    if (!Recognition) {
      setError(
        "Voice recognition is not supported in this browser."
      );

      return;
    }

    setError("");

    const recognition =
      new Recognition();

    recognition.lang = language;

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
    };

recognition.onresult = (
  event: SpeechRecognitionEvent
) => {
  const transcript =
        event.results[
          event.resultIndex
        ][0].transcript.trim();

      if (transcript) {
        onTranscript(
          transcript.slice(0, 300)
        );
      }
    };

recognition.onerror = (
  event: SpeechRecognitionErrorEvent
) => {
  const messages:
        Record<string, string> = {
          "not-allowed":
            "Microphone permission denied.",

          "no-speech":
            "No speech detected. Try again.",

          "audio-capture":
            "Microphone is unavailable.",

          network:
            "Voice recognition requires an available network service.",
        };

      if (event.error !== "aborted") {
        setError(
          messages[event.error] ||
          "Voice recognition failed."
        );
      }

      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current =
      recognition;

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;

      setListening(false);

      setError(
        "Unable to start microphone."
      );
    }
  }

  function stop() {
    recognitionRef.current?.stop();
  }

  return {
    supported,
    listening,
    error,
    start,
    stop,
  };
}