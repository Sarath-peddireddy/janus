import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  deleteDocument,
  listDocuments,
  replaceDocumentFile,
  updateDocumentAccess,
  uploadDocument,
} from "../api/documents";
import type { DocumentOut, Role, Visibility } from "../api/types";
import { createConversation, type ChatMessage, type Conversation } from "./conversation";

const POLL_INTERVAL_MS = 2000;

interface WorkspaceContextValue {
  documents: DocumentOut[] | null;
  filteredDocuments: DocumentOut[];
  mode: Visibility;
  setMode: (mode: Visibility) => void;
  conversations: Conversation[];
  visibleConversations: Conversation[];
  activeId: string;
  activeConversation: Conversation | null;
  setActiveId: (id: string) => void;
  isUploadOpen: boolean;
  setIsUploadOpen: (open: boolean) => void;
  accessTarget: DocumentOut | null;
  setAccessTarget: (doc: DocumentOut | null) => void;
  deleteTarget: DocumentOut | null;
  setDeleteTarget: (doc: DocumentOut | null) => void;
  isDeleting: boolean;
  handleUpload: (file: File, visibility: Visibility, roles: Role[]) => Promise<void>;
  handleReplaceFile: (documentId: string, file: File) => Promise<void>;
  handleSaveAccess: (roles: Role[], visibility: Visibility) => Promise<void>;
  handleConfirmDelete: () => Promise<void>;
  handleNewConversation: () => void;
  handleDeleteConversation: (id: string) => void;
  handleMessagesChange: (conversationId: string, messages: ChatMessage[]) => void;
  handleFirstMessage: (conversationId: string, title: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<DocumentOut[] | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [accessTarget, setAccessTarget] = useState<DocumentOut | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentOut | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const pollRef = useRef<number | null>(null);

  const [mode, setMode] = useState<Visibility>("private");
  const [conversations, setConversations] = useState<Conversation[]>(() => [createConversation("private")]);
  const [activeId, setActiveId] = useState<string>(() => conversations[0].id);
  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  const filteredDocuments = documents?.filter((doc) => doc.visibility === mode) ?? [];
  const visibleConversations = conversations.filter((c) => c.messages.length > 0 && c.visibility === mode);

  const refresh = useCallback(async () => {
    const docs = await listDocuments();
    setDocuments(docs);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const hasProcessing = documents?.some((doc) => doc.status === "processing") ?? false;
    if (hasProcessing && pollRef.current === null) {
      pollRef.current = window.setInterval(refresh, POLL_INTERVAL_MS);
    }
    if (!hasProcessing && pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => {
      if (pollRef.current !== null) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [documents, refresh]);

  // Keep the main chat pane in sync with the active mode: switch to (or create)
  // a draft conversation tagged for this mode rather than leaving a stale
  // conversation from the other mode on screen.
  useEffect(() => {
    setConversations((prev) => {
      if (prev.some((c) => c.id === activeId && c.visibility === mode)) return prev;
      const match = prev.find((c) => c.visibility === mode);
      if (match) {
        setActiveId(match.id);
        return prev;
      }
      const fresh = createConversation(mode);
      setActiveId(fresh.id);
      return [fresh, ...prev];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  async function handleUpload(file: File, visibility: Visibility, roles: Role[]) {
    await uploadDocument(file, visibility, roles);
    await refresh();
  }

  async function handleReplaceFile(documentId: string, file: File) {
    await replaceDocumentFile(documentId, file);
    await refresh();
  }

  async function handleSaveAccess(roles: Role[], visibility: Visibility) {
    if (!accessTarget) return;
    await updateDocumentAccess(accessTarget.document_id, roles, visibility);
    await refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDocument(deleteTarget.document_id);
      setDeleteTarget(null);
      await refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  function handleNewConversation() {
    const conversation = createConversation(mode);
    setConversations((prev) => [conversation, ...prev]);
    setActiveId(conversation.id);
  }

  function handleDeleteConversation(id: string) {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (id !== activeId) return next;
      const replacement = next.find((c) => c.visibility === mode);
      if (replacement) {
        setActiveId(replacement.id);
        return next;
      }
      const fresh = createConversation(mode);
      setActiveId(fresh.id);
      return [fresh, ...next];
    });
  }

  function handleMessagesChange(conversationId: string, messages: ChatMessage[]) {
    setConversations((prev) => prev.map((c) => (c.id === conversationId ? { ...c, messages } : c)));
  }

  function handleFirstMessage(conversationId: string, title: string) {
    setConversations((prev) => prev.map((c) => (c.id === conversationId ? { ...c, title } : c)));
  }

  return (
    <WorkspaceContext.Provider
      value={{
        documents,
        filteredDocuments,
        mode,
        setMode,
        conversations,
        visibleConversations,
        activeId,
        activeConversation,
        setActiveId,
        isUploadOpen,
        setIsUploadOpen,
        accessTarget,
        setAccessTarget,
        deleteTarget,
        setDeleteTarget,
        isDeleting,
        handleUpload,
        handleReplaceFile,
        handleSaveAccess,
        handleConfirmDelete,
        handleNewConversation,
        handleDeleteConversation,
        handleMessagesChange,
        handleFirstMessage,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
