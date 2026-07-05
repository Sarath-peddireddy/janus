import { useEffect, useState, type FormEvent } from "react";
import type { Role, Visibility } from "../api/types";
import { useAuth } from "../lib/auth";
import { AccessPicker } from "./AccessPicker";
import { Dialog } from "./Dialog";

interface UploadDialogProps {
  open: boolean;
  onClose: () => void;
  onUpload: (file: File, visibility: Visibility, roles: Role[]) => Promise<void>;
  defaultVisibility?: Visibility;
}

export function UploadDialog({ open, onClose, onUpload, defaultVisibility = "private" }: UploadDialogProps) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [visibility, setVisibility] = useState<Visibility>(defaultVisibility);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setVisibility(defaultVisibility);
    setRoles([]);
    setError(null);
  }, [open, defaultVisibility]);

  function handleClose() {
    if (isSubmitting) return;
    onClose();
  }

  function toggleRole(role: Role) {
    setRoles((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await onUpload(file, visibility, visibility === "private" ? roles : []);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} title="Upload document">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-muted">File</span>
          <input
            type="file"
            required
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink file:mr-3 file:rounded-md file:border-0 file:bg-bg file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-ink-muted"
          />
        </label>

        <AccessPicker
          visibility={visibility}
          roles={roles}
          onVisibilityChange={setVisibility}
          onToggleRole={toggleRole}
          excludeRole={user?.role}
          rolesLabel="Also grant access to"
        />
        {visibility === "private" && (
          <p className="-mt-2.5 text-xs text-ink-faint">You'll always have access as the uploader.</p>
        )}

        {error && <p className="rounded-lg bg-critical-wash px-3 py-2 text-sm text-critical">{error}</p>}

        <button
          type="submit"
          disabled={isSubmitting || !file}
          className="mt-1 rounded-lg bg-accent py-2.5 text-sm font-semibold text-accent-ink disabled:opacity-60"
        >
          {isSubmitting ? "Uploading…" : "Upload"}
        </button>
      </form>
    </Dialog>
  );
}
