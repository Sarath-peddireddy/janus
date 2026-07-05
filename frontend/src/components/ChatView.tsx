import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { sendChatMessage } from "../api/chat";
import { ApiError } from "../api/client";
import type { ChatHistoryTurn, DocumentOut, Visibility } from "../api/types";
import type { ChatMessage, Conversation } from "../lib/conversation";
import { MarkdownMessage } from "./MarkdownMessage";

const HISTORY_WINDOW = 6;
const SCROLL_BUTTON_THRESHOLD = 150;
const TEXTAREA_MAX_HEIGHT = 160;

interface ChatViewProps {
  conversation: Conversation | null;
  documents: DocumentOut[];
  mode: Visibility;
  onMessagesChange: (conversationId: string, messages: ChatMessage[]) => void;
  onFirstMessage: (conversationId: string, title: string) => void;
}

function buildHistory(messages: ChatMessage[]): ChatHistoryTurn[] {
  return messages
    .filter((message) => !message.isError)
    .slice(-HISTORY_WINDOW)
    .map((message) => ({ role: message.role, content: message.text }));
}

export function ChatView({ conversation, documents, mode, onMessagesChange, onFirstMessage }: ChatViewProps) {
  const [query, setQuery] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const idCounter = useRef(0);
  const logEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const messages = conversation?.messages ?? [];

  function nextId(): string {
    idCounter.current += 1;
    return `msg-${idCounter.current}`;
  }

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    logEndRef.current?.scrollIntoView({ behavior });
  }

  useEffect(() => {
    requestAnimationFrame(() => scrollToBottom());
  }, [messages.length, isSending]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    function handleScroll() {
      if (!container) return;
      const distance = container.scrollHeight - container.scrollTop - container.clientHeight;
      setShowScrollButton(distance > SCROLL_BUTTON_THRESHOLD);
    }
    container.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => container.removeEventListener("scroll", handleScroll);
  }, [conversation?.id]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, TEXTAREA_MAX_HEIGHT)}px`;
  }, [query]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isSending || !conversation) return;

    const isFirstMessage = conversation.messages.length === 0;
    const history = buildHistory(conversation.messages);
    const withUser = [...conversation.messages, { id: nextId(), role: "user" as const, text: trimmed }];
    onMessagesChange(conversation.id, withUser);
    if (isFirstMessage) onFirstMessage(conversation.id, trimmed.slice(0, 60));
    setQuery("");
    setIsSending(true);

    try {
      const response = await sendChatMessage(trimmed, history);
      onMessagesChange(conversation.id, [
        ...withUser,
        { id: nextId(), role: "assistant", text: response.answer, sources: response.sources },
      ]);
    } catch (err) {
      onMessagesChange(conversation.id, [
        ...withUser,
        {
          id: nextId(),
          role: "assistant",
          text: err instanceof ApiError ? err.message : "Something went wrong. Try again.",
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="relative flex h-full flex-col">
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-10">
          {messages.length === 0 && <EmptyState mode={mode} documents={documents} onPickExample={setQuery} />}
          {messages.map((message) => (
            <ChatTurn key={message.id} message={message} />
          ))}
          {isSending && <TypingIndicator />}
          <div ref={logEndRef} />
        </div>
      </div>

      {showScrollButton && (
        <button
          type="button"
          onClick={() => scrollToBottom()}
          aria-label="Scroll to latest message"
          className="absolute bottom-28 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-surface text-ink-muted shadow-md hover:text-ink"
        >
          <ArrowDownIcon />
        </button>
      )}

      <div className="border-t border-border p-4">
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-2xl flex-col gap-1.5 rounded-3xl border border-border bg-surface p-3 shadow-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-accent-wash"
        >
          <textarea
            ref={textareaRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask about a ${mode} document…`}
            disabled={!conversation}
            rows={1}
            className="max-h-40 resize-none bg-transparent px-1.5 py-1 text-sm text-ink outline-none placeholder:text-ink-faint"
          />
          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={isSending || !query.trim() || !conversation}
              aria-label="Send"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink disabled:opacity-40"
            >
              <SendIcon />
            </button>
          </div>
        </form>
        <p className="mt-2 text-center text-[11px] text-ink-faint">
          Janus is AI and can make mistakes. Always verify important answers.
        </p>
      </div>
    </div>
  );
}

function EmptyState({
  mode,
  documents,
  onPickExample,
}: {
  mode: Visibility;
  documents: DocumentOut[];
  onPickExample: (text: string) => void;
}) {
  const hasDocuments = documents.length > 0;

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-linear-to-br from-[#0B2A9E] via-accent to-[#5B82FF] opacity-40 blur-lg" />
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-[#0B2A9E] via-accent to-[#5B82FF]">
          <JanusIcon />
        </span>
      </div>

      <div>
        <h2 className="mb-1.5 text-lg font-semibold text-ink">
          {hasDocuments ? `Ask about your ${mode} documents` : `No ${mode} documents yet`}
        </h2>
        <p className="max-w-sm text-sm text-ink-muted">
          {hasDocuments
            ? "Answers are grounded only in documents you're authorized to see."
            : `Upload a ${mode} document from the sidebar to start asking questions.`}
        </p>
      </div>

      {hasDocuments && (
        <div className="flex flex-wrap justify-center gap-2">
          {documents.slice(0, 3).map((doc) => (
            <button
              key={doc.document_id}
              type="button"
              onClick={() => onPickExample(`What's in ${doc.filename}?`)}
              className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-accent hover:text-accent"
            >
              What's in {doc.filename}?
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ChatTurn({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div
          data-testid="user-message"
          className="max-w-[80%] rounded-2xl bg-accent px-4 py-2.5 text-[14px] leading-relaxed text-accent-ink"
        >
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div
        data-testid="assistant-message"
        className={`max-w-full text-[14px] leading-relaxed ${
          message.isError ? "rounded-xl bg-critical-wash px-4 py-2.5 text-critical" : "text-ink"
        }`}
      >
        {message.isError ? message.text : <MarkdownMessage text={message.text} />}
      </div>
      {message.sources && message.sources.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {message.sources.map((source) => (
            <span
              key={source.document_id}
              data-testid="citation"
              className="inline-flex items-center gap-1 rounded-full border border-border-strong bg-surface px-2 py-1 text-[11px] font-semibold text-ink-muted"
            >
              <FileIcon />
              {source.filename}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 py-1">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.2s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.1s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-faint" />
    </div>
  );
}

function JanusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 2L4 5.5V11C4 16 7.4 20.4 12 22C16.6 20.4 20 16 20 11V5.5L12 2Z"
        stroke="white"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-2.5 w-2.5" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 2H14L19 7V22H6V2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 12L20 4L13 20L11 13L4 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowDownIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 4V20M12 20L6 14M12 20L18 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
