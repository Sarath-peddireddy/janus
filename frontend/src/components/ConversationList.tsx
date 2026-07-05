import type { Conversation } from "../lib/conversation";

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ConversationList({ conversations, activeId, onSelect, onDelete }: ConversationListProps) {
  if (conversations.length === 0) {
    return <p className="px-2.5 py-1.5 text-xs text-ink-faint">No conversations yet.</p>;
  }

  return (
    <div data-testid="conversation-list" className="flex flex-col gap-0.5">
      {conversations.map((conversation) => (
        <div
          key={conversation.id}
          className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-1.5 text-[13px] ${
            conversation.id === activeId ? "bg-accent-wash font-medium text-accent" : "text-ink-muted hover:bg-bg"
          }`}
        >
          <button
            type="button"
            onClick={() => onSelect(conversation.id)}
            className="min-w-0 flex-1 truncate text-left"
          >
            {conversation.title}
          </button>
          <button
            type="button"
            onClick={() => onDelete(conversation.id)}
            aria-label="Delete conversation"
            className="hidden shrink-0 text-ink-faint hover:text-critical group-hover:block"
          >
            <TrashIcon />
          </button>
        </div>
      ))}
    </div>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M4 7H20M9 7V4.5C9 4 9.4 3.5 10 3.5H14C14.6 3.5 15 4 15 4.5V7M18 7L17.3 19C17.3 19.6 16.7 20 16 20H8C7.3 20 6.7 19.6 6.7 19L6 7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
