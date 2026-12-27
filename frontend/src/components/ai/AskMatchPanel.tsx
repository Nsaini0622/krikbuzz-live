import {
  useState,
  type FormEvent,
} from "react";

import VoiceInputButton
  from "../voice/VoiceInputButton";

import SpeakAnswerButton
  from "../voice/SpeakAnswerButton";


import {
  Sparkles,
  Send,
  LoaderCircle,
  ShieldCheck,
  MessageCircle,
} from "lucide-react";

import axios from "axios";

import {
  askMatch,
} from "../../services/ai.service";

import type {
  AskMatchResponse,
} from "../../types/ai";

interface ConversationItem {
  id: string;
  question: string;
  response: AskMatchResponse;
}

const suggestions = [
  "What is the current score?",
  "Who is the top scorer?",
  "What is the current run rate?",
  "What happened on the last ball?",
  "What is the target?",
];

export default function AskMatchPanel({
  matchId = "demo",
}: {
  matchId?: string;
}) {
  const [question, setQuestion] =
    useState("");

  const [history, setHistory] =
    useState<ConversationItem[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function submitQuestion(
    value: string
  ) {
    const text = value.trim();

    if (
      text.length < 3 ||
      text.length > 300 ||
      loading
    ) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await askMatch(
        matchId,
        text
      );

      setHistory(previous => [
        ...previous.slice(-19),
        {
          id: crypto.randomUUID(),
          question: text,
          response,
        },
      ]);

      setQuestion("");
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 429
      ) {
        setError(
          "Too many questions. Please wait a minute."
        );
      } else {
        setError(
          "Unable to answer right now. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    void submitQuestion(question);
  }

  return (
    <section
      id="ask-match"
      className="kb-card kb-ai-panel"
    >
      <div className="kb-ai-header">
        <div className="kb-ai-icon">
          <Sparkles size={23} />
        </div>

        <div>
          <h2 className="kb-heading">
            Ask the Match
          </h2>

          <p className="kb-muted kb-small">
            AI-powered cricket assistant
          </p>
        </div>
      </div>

      <p className="kb-muted kb-small">
        Ask about scores, players, wickets,
        run rates and the current match.
      </p>

      {history.length === 0 && (
        <div className="kb-ai-suggestions">
          {suggestions.map(item => (
            <button
              key={item}
              type="button"
              disabled={loading}
              className="kb-ai-suggestion"
              onClick={() =>
                void submitQuestion(item)
              }
            >
              <MessageCircle size={15} />
              {item}
            </button>
          ))}
        </div>
      )}

      <div
        className="kb-ai-history"
        role="log"
        aria-live="polite"
        aria-label="Match assistant conversation"
      >
        {history.map(item => (
          <div
            key={item.id}
            className="kb-ai-exchange"
          >
            <div className="kb-ai-question">
              {item.question}
            </div>

            <div className="kb-ai-answer">
              <Sparkles size={16} />

              <div>
                <p>{item.response.answer}</p>
                <SpeakAnswerButton
  answer={item.response.answer}
/>
                

                <div className="kb-ai-source">
                  <ShieldCheck size={13} />

                  Match data · Ball #
                  {item.response.asOfSeq}
                </div>
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="kb-ai-loading">
            <LoaderCircle
              size={18}
              className="kb-ai-spin"
            />

            Checking match data...
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="kb-ai-error"
        >
          {error}
        </p>
      )}

      <form
        className="kb-ai-form"
        onSubmit={handleSubmit}
      >
        <input
          type="text"
          value={question}
          maxLength={300}
          aria-label="Ask a match question"
          placeholder="Ask about the match..."
          disabled={loading}
          onChange={event =>
            setQuestion(event.target.value)
          }
        />

        <VoiceInputButton
  disabled={loading}

  onTranscript={(transcript) => {
    setQuestion(transcript);
  }}
/>

        <button
          type="submit"
          aria-label="Send question"
          disabled={
            loading ||
            question.trim().length < 3
          }
        >
          {loading
            ? <LoaderCircle
                size={19}
                className="kb-ai-spin"
              />
            : <Send size={19} />
          }
        </button>
      </form>

      <div className="kb-ai-footer">
        <ShieldCheck size={14} />

        Answers are grounded in stored
        match data.
      </div>
    </section>
  );
}