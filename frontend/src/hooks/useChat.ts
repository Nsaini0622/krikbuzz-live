import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import axios from "axios";

import {
  fetchChatHistory,
  sendChatMessage,
} from "../services/chat.service";

import {
  useMatchStore,
} from "../stores/match.store";

import type {
  ChatMessage,
} from "../types/chat";

const MAX_MESSAGES = 500;

export function mergeChatMessages(
  current: ChatMessage[],
  incoming: ChatMessage[]
): ChatMessage[] {
  const messages = new Map<
    string,
    ChatMessage
  >();

  for (const message of current) {
    messages.set(message.id, message);
  }

  for (const message of incoming) {
    messages.set(message.id, message);
  }

  return [...messages.values()].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) ||
      a.id.localeCompare(b.id)
  );
}

function getChatError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    switch (error.response?.status) {
      case 401:
        return "Please log in to send messages.";

      case 422:
        return "Message rejected. Please keep the chat respectful.";

      case 429:
        return "Too many messages. Please wait a few seconds.";

      case 503:
        return "AI moderation is temporarily unavailable.";

      default:
        return (
          error.response?.data?.message ??
          "Unable to send message."
        );
    }
  }

  return "Something went wrong. Please try again.";
}

export function useChat(matchId = "demo") {
  const connectionStatus = useMatchStore(
    (state) => state.connectionStatus
  );

  const [messages, setMessages] =
    useState<ChatMessage[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [loadingOlder, setLoadingOlder] =
    useState(false);

  const [sending, setSending] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [sendError, setSendError] =
    useState<string | null>(null);

  const [hasMore, setHasMore] =
    useState(false);

  const [nextCursor, setNextCursor] =
    useState<string | null>(null);

  const [revision, setRevision] =
    useState(0);

  const knownMessages =
    useRef<ChatMessage[]>([]);

  const sendLock = useRef(false);

  const olderLock = useRef(false);

  const activeMatch = useRef(matchId);

  const addMessages = useCallback(
    (incoming: ChatMessage[]) => {
      setMessages((current) => {
        const merged = mergeChatMessages(
          current,
          incoming
        ).slice(-MAX_MESSAGES);

        knownMessages.current = merged;

        return merged;
      });
    },
    []
  );

  // useEffect(() => {
  //   activeMatch.current = matchId;

  //   knownMessages.current = [];

  //   setMessages([]);
  //   setHasMore(false);
  //   setNextCursor(null);
  //   setLoading(true);
  //   setError(null);
  //   setSendError(null);
  // }, [matchId]);

  // Subscribe to real-time chat events.
  useEffect(() => {
    function onChatMessage(event: Event) {
      const message = (
        event as CustomEvent<ChatMessage>
      ).detail;

      if (
        message &&
        message.matchId === matchId &&
        typeof message.id === "string"
      ) {
        addMessages([message]);
      }
    }

    window.addEventListener(
      "krikbuzz:chat-message",
      onChatMessage
    );

    return () => {
      window.removeEventListener(
        "krikbuzz:chat-message",
        onChatMessage
      );
    };
  }, [matchId, addMessages]);

  // Initial history and reconnect recovery.
  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let inFlight = false;

    async function syncHistory() {
      if (inFlight) return;

      inFlight = true;

      try {
        const knownIds = new Set(
          knownMessages.current.map(
            (message) => message.id
          )
        );

        const recovered: ChatMessage[] = [];

        let cursor: string | undefined;

        let more = false;

        let next: string | null = null;

        let foundKnown = false;

        for (let page = 0; page < 10; page++) {
          const history =
            await fetchChatHistory(
              matchId,
              cursor,
              controller.signal
            );

          recovered.push(
            ...history.messages
          );

          more = history.hasMore;
          next = history.nextCursor;

          foundKnown = history.messages.some(
            (message) =>
              knownIds.has(message.id)
          );

          if (
            knownIds.size === 0 ||
            foundKnown ||
            !more ||
            !next
          ) {
            break;
          }

          cursor = next;
        }

        if (!active) return;

        addMessages(recovered);

        const oldestRecovered =
          mergeChatMessages([], recovered)[0];

        const oldestKnown =
          knownMessages.current[0];

        if (
          knownIds.size === 0 ||
          !foundKnown ||
          oldestRecovered?.id === oldestKnown?.id
        ) {
          setHasMore(more);
          setNextCursor(next);
        }

        if (
          knownIds.size > 0 &&
          !foundKnown &&
          more
        ) {
          setError(
            "A large chat history gap exists. Older messages may be missing."
          );
        } else {
          setError(null);
        }
      } catch {
        if (
          active &&
          !controller.signal.aborted
        ) {
          setError(
            "Unable to sync chat history."
          );
        }
      } finally {
        inFlight = false;

        if (active) {
          setLoading(false);
        }
      }
    }

    void syncHistory();

    // Periodic recovery if a broadcast was missed.
    const timer = setInterval(() => {
      if (connectionStatus === "live") {
        void syncHistory();
      }
    }, 15_000);

    return () => {
      active = false;

      controller.abort();

      clearInterval(timer);
    };
  }, [
    matchId,
    connectionStatus,
    revision,
    addMessages,
  ]);

  async function send(text: string) {
    if (
      sendLock.current ||
      !text.trim()
    ) {
      return false;
    }

    sendLock.current = true;

    setSending(true);
    setSendError(null);

    try {
      const message =
        await sendChatMessage(
          matchId,
          text.trim()
        );

      if (activeMatch.current === matchId) {
        addMessages([message]);
      }

      return true;
    } catch (error) {
      setSendError(getChatError(error));

      return false;
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  }

  async function loadOlder() {
    if (
      olderLock.current ||
      !hasMore ||
      !nextCursor
    ) {
      return;
    }

    olderLock.current = true;
    setLoadingOlder(true);

    try {
      const history =
        await fetchChatHistory(
          matchId,
          nextCursor
        );

      if (activeMatch.current !== matchId) {
        return;
      }

      setMessages((current) => {
        const merged = mergeChatMessages(
          current,
          history.messages
        ).slice(0, MAX_MESSAGES);

        knownMessages.current = merged;

        return merged;
      });

      setHasMore(history.hasMore);
      setNextCursor(history.nextCursor);
      setError(null);
    } catch {
      setError(
        "Unable to load older messages."
      );
    } finally {
      olderLock.current = false;
      setLoadingOlder(false);
    }
  }

  function retry() {
    setRevision((value) => value + 1);
  }

  return {
    messages,
    loading,
    loadingOlder,
    sending,
    error,
    sendError,
    hasMore,
    connectionStatus,
    send,
    loadOlder,
    retry,
  };
}