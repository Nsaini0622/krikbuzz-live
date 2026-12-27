export interface ChatUser {
  id: string;
  name: string;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  text: string;
  user: ChatUser;
  createdAt: string;
}

export interface ChatHistoryResponse {
  messages: ChatMessage[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface ChatMessageEvent {
  type: "chat_message";
  matchId: string;
  message: ChatMessage;
}

export interface SendChatResponse {
  message: ChatMessage;
}