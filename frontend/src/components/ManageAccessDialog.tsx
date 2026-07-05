import { useEffect, useState, type FormEvent } from "react";
import type { DocumentOut, Role, Visibility } from "../api/types";
import { AccessPicker } from "./AccessPicker";
import { Dialog } from "./Dialog";

interface ManageAccessDialogProps {
  document: DocumentOut | null;
  onClose: () => void;
  onSave: (roles: Role[], visibility: Visibility) => Promise<void>;
}

export function ManageAccessDialog({ document, onClose, onSave }: ManageAccessDialogProps) {
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [roles, setRoles] = useState<Role[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (document) {
      setVisibility(document.visibility);
      setRoles(document.roles);
      setError(null);
    }
  }, [document]);

  function toggleRole(role: Role) {
    setRoles((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (visibility === "private" && roles.length === 0) {
      setError("Pick at least one role, or make it public.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onSave(visibility === "private" ? roles : [], visibility);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={document !== null} onClose={onClose} title="Manage access">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="truncate text-sm text-ink-muted">{document?.filename}</p>

        <AccessPicker
          visibility={visibility}
          roles={roles}
          onVisibilityChange={setVisibility}
          onToggleRole={toggleRole}
        />

        {error && <p className="rounded-lg bg-critical-wash px-3 py-2 text-sm text-critical">{error}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 rounded-lg bg-accent py-2.5 text-sm font-semibold text-accent-ink disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Save changes"}
        </button>
      </form>
    </Dialog>
  );
}
