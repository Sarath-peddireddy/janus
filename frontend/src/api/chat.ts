import { api } from "./client";
import type { ChatHistoryTurn, ChatResponse } from "./types";

export function sendChatMessage(query: string, history: ChatHistoryTurn[], topK = 5) {
  return api.post<ChatResponse>("/chat", { query, history, top_k: topK });
}
