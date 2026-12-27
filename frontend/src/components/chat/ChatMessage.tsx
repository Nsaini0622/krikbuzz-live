import type {
  ChatMessage as ChatMessageType,
} from "../../types/chat";

interface Props {
  message: ChatMessageType;
  own: boolean;
}

export default function ChatMessage({
  message,
  own,
}: Props) {
  const initials =
    message.user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) =>
        word.charAt(0).toUpperCase()
      )
      .join("") || "F";

  const time = new Date(
    message.createdAt
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <article
      className={`kb-chat-message ${
        own ? "kb-chat-message-own" : ""
      }`}
    >
      <div
        className="kb-chat-avatar"
        aria-hidden="true"
      >
        {initials}
      </div>

      <div className="kb-chat-bubble">
        <div className="kb-chat-message-header">
          <span className="kb-chat-name">
            {own ? "You" : message.user.name}
          </span>

          <time dateTime={message.createdAt}>
            {time}
          </time>
        </div>

        <p className="kb-chat-text">
          {message.text}
        </p>
      </div>
    </article>
  );
}