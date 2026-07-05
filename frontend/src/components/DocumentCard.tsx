import { useRef } from "react";
import type { DocumentOut } from "../api/types";
import { Menu, MenuItem } from "./Menu";
import { StatusPill } from "./StatusPill";

interface DocumentCardProps {
  document: DocumentOut;
  canManage: boolean;
  onManageAccess: () => void;
  onReplaceFile: (file: File) => void;
  onDelete: () => void;
}

export function DocumentCard({ document, canManage, onManageAccess, onReplaceFile, onDelete }: DocumentCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="group flex items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-bg">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center text-ink-faint">
        <FileIcon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] text-ink" title={document.filename}>
          {document.filename}
        </p>
        <StatusPill status={document.status} />
      </div>

      {canManage && (
        <>
          <Menu
            trigger={<DotsIcon />}
            triggerClassName="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-faint hover:bg-surface hover:text-ink group-hover:flex"
          >
            <MenuItem onClick={onManageAccess}>Manage access</MenuItem>
            <MenuItem onClick={() => fileInputRef.current?.click()}>Replace file</MenuItem>
            <MenuItem onClick={onDelete} danger>
              Delete
            </MenuItem>
          </Menu>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onReplaceFile(file);
              event.target.value = "";
            }}
          />
        </>
      )}
    </div>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 2H14L19 7V22H6V2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M14 2V7H19" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function DotsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="5" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="12" cy="19" r="1.6" fill="currentColor" />
    </svg>
  );
}
