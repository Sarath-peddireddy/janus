import { ChatView } from "../components/ChatView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ManageAccessDialog } from "../components/ManageAccessDialog";
import { UploadDialog } from "../components/UploadDialog";
import { useWorkspace } from "../lib/workspace";

export function DashboardPage() {
  const {
    mode,
    filteredDocuments,
    activeConversation,
    isUploadOpen,
    setIsUploadOpen,
    accessTarget,
    setAccessTarget,
    deleteTarget,
    setDeleteTarget,
    isDeleting,
    handleUpload,
    handleSaveAccess,
    handleConfirmDelete,
    handleMessagesChange,
    handleFirstMessage,
  } = useWorkspace();

  const title = activeConversation?.messages.length ? activeConversation.title : "New chat";

  return (
    <>
      <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
        <h1 className="truncate text-sm font-semibold text-ink">{title}</h1>
        <span className="rounded-full bg-accent-wash px-2 py-0.5 text-[11px] font-semibold text-accent capitalize">
          {mode}
        </span>
      </div>

      <div className="min-h-0 flex-1">
        <ChatView
          conversation={activeConversation}
          documents={filteredDocuments}
          mode={mode}
          onMessagesChange={handleMessagesChange}
          onFirstMessage={handleFirstMessage}
        />
      </div>

      <UploadDialog
        open={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={handleUpload}
        defaultVisibility={mode}
      />
      <ManageAccessDialog document={accessTarget} onClose={() => setAccessTarget(null)} onSave={handleSaveAccess} />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete document"
        message={`Delete "${deleteTarget?.filename}"? This removes the file and its vectors immediately.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        isBusy={isDeleting}
      />
    </>
  );
}
