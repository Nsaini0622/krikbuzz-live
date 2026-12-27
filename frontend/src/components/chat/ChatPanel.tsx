
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  MessagesSquare,
  RefreshCw,
  ArrowDown,
  MessageCircle,
} from "lucide-react";

import {
  useAuthStore,
} from "../../stores/auth.store";

import {
  useChat,
} from "../../hooks/useChat";

import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";

interface Props {
  matchId?: string;
}

export default function ChatPanel({
  matchId = "demo",
}: Props) {
  const user = useAuthStore(
    (state) => state.user
  );

  const chat = useChat(matchId);

  const scrollRef =
    useRef<HTMLDivElement>(null);

  const stickToBottom = useRef(true);

  const [showLatest, setShowLatest] =
    useState(false);

  const connected =
    chat.connectionStatus === "live";

  useEffect(() => {
    const container = scrollRef.current;

    if (
      container &&
      stickToBottom.current
    ) {
      container.scrollTop =
        container.scrollHeight;
    }
  }, [chat.messages]);

  function handleScroll() {
    const container = scrollRef.current;

    if (!container) return;

    const distance =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    stickToBottom.current =
      distance < 80;

    setShowLatest(
      !stickToBottom.current
    );
  }

  function scrollToLatest() {
    const container = scrollRef.current;

    if (!container) return;

    stickToBottom.current = true;

    container.scrollTop =
      container.scrollHeight;

    setShowLatest(false);
  }

  async function handleLoadOlder() {
    const container = scrollRef.current;

    const previousHeight =
      container?.scrollHeight ?? 0;

    const previousTop =
      container?.scrollTop ?? 0;

    stickToBottom.current = false;

    await chat.loadOlder();

    requestAnimationFrame(() => {
      if (container) {
        container.scrollTop =
          previousTop +
          container.scrollHeight -
          previousHeight;
      }
    });
  }

  return (
    <section
      id="fan-chat"
      className="kb-card kb-chat-panel"
      aria-label="Fan chat"
    >
      <header className="kb-chat-header">
        <div className="kb-chat-title">
          <MessagesSquare
            size={23}
            aria-hidden="true"
          />

          <div>
            <h2>Fan Chat</h2>
            <p>Join the conversation</p>
          </div>
        </div>

        <div
          className="kb-chat-status"
          data-live={connected}
          role="status"
        >
          <span aria-hidden="true" />

          {connected
            ? "LIVE"
            : "SYNCING"}
        </div>
      </header>

      {!connected && (
        <div className="kb-chat-notice">
          Connection interrupted.
          Chat will sync automatically.
        </div>
      )}

      {chat.error && (
        <div
          className="kb-chat-error"
          role="alert"
        >
          <span>{chat.error}</span>

          <button
            type="button"
            onClick={chat.retry}
            aria-label="Retry chat history"
            style={{
              minWidth: 44,
              minHeight: 44,
            }}
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
            />
          </button>
        </div>
      )}

      <div className="kb-chat-body">
        <div
          ref={scrollRef}
          className="kb-chat-messages"
          role="log"
          aria-label="Chat messages"
          aria-live="polite"
          tabIndex={0}
          onScroll={handleScroll}
        >
          {chat.hasMore && (
            <button
              type="button"
              className="kb-chat-load-older"
              disabled={chat.loadingOlder}
              onClick={handleLoadOlder}
            >
              {chat.loadingOlder
                ? "Loading..."
                : "Load older messages"}
            </button>
          )}

          {chat.loading && (
            <div className="kb-chat-empty">
              Loading chat...
            </div>
          )}

          {!chat.loading &&
            chat.messages.length === 0 && (
              <div className="kb-chat-empty">
                <MessageCircle
                  size={36}
                  aria-hidden="true"
                />

                <strong>
                  No messages yet
                </strong>

                <p>
                  Start the conversation!
                </p>
              </div>
            )}

          {chat.messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              own={
                message.user.id === user?.id
              }
            />
          ))}
        </div>

        {showLatest && (
          <button
            type="button"
            className="kb-chat-latest"
            onClick={scrollToLatest}
          >
            <ArrowDown
              size={15}
              aria-hidden="true"
            />
            Latest messages
          </button>
        )}
      </div>

      {user ? (
        <ChatInput
          key={user.id}
          disabled={!connected}
          sending={chat.sending}
          error={chat.sendError}
          onSend={chat.send}
        />
      ) : (
        <div className="kb-chat-login">
          <p>Log in to join the fan chat.</p>

          <Link
            to="/login"
            className="kb-chat-login-button"
          >
            Log in
          </Link>
        </div>
      )}
    </section>
  );
}
