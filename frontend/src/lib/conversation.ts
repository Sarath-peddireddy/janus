import type { ChatSource, Visibility } from "../api/types";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: ChatSource[];
  isError?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  visibility: Visibility;
}

export function createConversation(visibility: Visibility): Conversation {
  const id = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return { id, title: "New chat", messages: [], visibility };
}
