import {
  useState,
  type FormEvent,
} from "react";

import {
  Send,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

interface Props {
  disabled: boolean;
  sending: boolean;
  error: string | null;

  onSend: (
    text: string
  ) => Promise<boolean>;
}

const MAX_LENGTH = 300;

export default function ChatInput({
  disabled,
  sending,
  error,
  onSend,
}: Props) {
  const [text, setText] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      disabled ||
      sending ||
      !text.trim()
    ) {
      return;
    }

    const success = await onSend(
      text.trim()
    );

    if (success) {
      setText("");
    }
  }

  return (
    <form
      className="kb-chat-form"
      onSubmit={handleSubmit}
    >
      {error && (
        <div
          className="kb-chat-error"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="kb-chat-input-row">
        <input
          type="text"
          aria-label="Chat message"
          placeholder="Share your thoughts..."
          maxLength={MAX_LENGTH}
          value={text}
          disabled={disabled || sending}
          onChange={(event) =>
            setText(event.target.value)
          }
          autoComplete="off"
        />

        <button
          type="submit"
          className="kb-chat-send"
          aria-label="Send message"
          disabled={
            disabled ||
            sending ||
            !text.trim()
          }
        >
          {sending ? (
            <LoaderCircle
              size={20}
              className="kb-chat-spinner"
            />
          ) : (
            <Send size={20} />
          )}
        </button>
      </div>

      <div className="kb-chat-input-footer">
        <span>
          <ShieldCheck size={14} />
          AI-moderated chat
        </span>

        <span>
          {text.length}/{MAX_LENGTH}
        </span>
      </div>
    </form>
  );
}