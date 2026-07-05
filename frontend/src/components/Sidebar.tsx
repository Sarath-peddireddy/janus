import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useWorkspace } from "../lib/workspace";
import { CollapsibleSection } from "./CollapsibleSection";
import { ConversationList } from "./ConversationList";
import { DocumentCard } from "./DocumentCard";
import { ProfileMenu } from "./ProfileMenu";
import { VisibilityToggle } from "./VisibilityToggle";

export function Sidebar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    documents,
    filteredDocuments,
    mode,
    setMode,
    visibleConversations,
    activeId,
    setActiveId,
    setIsUploadOpen,
    setAccessTarget,
    setDeleteTarget,
    handleReplaceFile,
    handleNewConversation,
    handleDeleteConversation,
  } = useWorkspace();

  return (
    <div className="flex h-full w-72 shrink-0 flex-col border-r border-border bg-surface">
      <Link to="/" className="flex items-center gap-2.5 px-4 py-4 text-[15px] font-bold text-ink">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-linear-to-br from-[#0B2A9E] via-accent to-[#5B82FF]">
          <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M12 2L4 5.5V11C4 16 7.4 20.4 12 22C16.6 20.4 20 16 20 11V5.5L12 2Z"
              stroke="white"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        Janus
      </Link>

      <div className="flex-1 overflow-y-auto px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            navigate("/");
            handleNewConversation();
          }}
          className="mb-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-ink hover:bg-bg"
        >
          <PlusIcon />
          New chat
        </button>

        <div className="my-3 px-0.5">
          <VisibilityToggle value={mode} onChange={setMode} />
        </div>

        <CollapsibleSection
          title="Documents"
          count={filteredDocuments.length}
          defaultOpen
          action={
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              aria-label="Upload document"
              className="flex h-5 w-5 items-center justify-center rounded text-ink-faint hover:bg-bg hover:text-ink"
            >
              <PlusIcon />
            </button>
          }
        >
          {documents === null && <p className="px-2.5 py-1.5 text-xs text-ink-faint">Loading…</p>}
          {documents !== null && filteredDocuments.length === 0 && (
            <p className="px-2.5 py-1.5 text-xs text-ink-faint">No {mode} documents yet.</p>
          )}
          <div className="flex flex-col gap-0.5">
            {filteredDocuments.map((doc) => (
              <DocumentCard
                key={doc.document_id}
                document={doc}
                canManage={user?.role === "admin" || user?.userId === doc.owner_id}
                onManageAccess={() => setAccessTarget(doc)}
                onReplaceFile={(file) => handleReplaceFile(doc.document_id, file)}
                onDelete={() => setDeleteTarget(doc)}
              />
            ))}
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Recents" defaultOpen>
          <ConversationList
            conversations={visibleConversations}
            activeId={activeId}
            onSelect={(id) => {
              navigate("/");
              setActiveId(id);
            }}
            onDelete={handleDeleteConversation}
          />
        </CollapsibleSection>
      </div>

      <div className="flex items-center gap-1 border-t border-border p-2">
        <ProfileMenu />
        {user?.role === "admin" && (
          <Link
            to="/audit"
            aria-label="Audit log"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-faint hover:bg-bg hover:text-ink"
          >
            <AuditIcon />
          </Link>
        )}
      </div>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function AuditIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 8H16M8 12H16M8 16H12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
