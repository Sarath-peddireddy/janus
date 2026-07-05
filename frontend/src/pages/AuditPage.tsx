import { useEffect, useState } from "react";
import { listAuditLogs } from "../api/audit";
import { ApiError } from "../api/client";
import type { AuditLogEntry } from "../api/types";

const ACTION_LABEL: Record<string, string> = {
  document_upload: "Uploaded document",
  document_update: "Replaced file",
  document_roles_update: "Changed access",
  document_delete: "Deleted document",
  chat_query: "Asked a question",
};

const FILTERS: Array<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "document_upload", label: "Uploads" },
  { key: "document_update", label: "Updates" },
  { key: "document_roles_update", label: "Access changes" },
  { key: "document_delete", label: "Deletes" },
  { key: "chat_query", label: "Chats" },
];

export function AuditPage() {
  const [logs, setLogs] = useState<AuditLogEntry[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listAuditLogs()
      .then(setLogs)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load audit log."));
  }, []);

  const filtered = logs?.filter((entry) => filter === "all" || entry.action === filter) ?? [];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl p-6">
        <h1 className="mb-4 text-xs font-bold uppercase tracking-wide text-ink-faint">Audit log</h1>

        <div className="mb-4 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                filter === f.key
                  ? "border-accent bg-accent-wash text-accent"
                  : "border-border bg-surface text-ink-muted"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && <p className="rounded-lg bg-critical-wash px-3 py-2 text-sm text-critical">{error}</p>}
        {logs === null && !error && <p className="text-sm text-ink-muted">Loading…</p>}
        {logs !== null && filtered.length === 0 && (
          <p className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-ink-muted">
            No matching activity.
          </p>
        )}

        {filtered.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-ink-faint">
                  <th className="px-4 py-2.5 font-semibold">When</th>
                  <th className="px-4 py-2.5 font-semibold">Actor</th>
                  <th className="px-4 py-2.5 font-semibold">Action</th>
                  <th className="px-4 py-2.5 font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry) => (
                  <AuditRow key={entry.log_id} entry={entry} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function AuditRow({ entry }: { entry: AuditLogEntry }) {
  const isDelete = entry.action === "document_delete";
  return (
    <tr className="border-b border-border last:border-0">
      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[12px] tabular-nums text-ink-muted">
        {new Date(entry.timestamp).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}
      </td>
      <td className="px-4 py-2.5 font-mono text-[12px] text-ink-muted" title={entry.user_id}>
        {entry.user_id.slice(0, 8)}
      </td>
      <td className="px-4 py-2.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            isDelete ? "bg-critical-wash text-critical" : "border border-border bg-bg text-ink-muted"
          }`}
        >
          {ACTION_LABEL[entry.action] ?? entry.action}
        </span>
      </td>
      <td className="px-4 py-2.5 text-ink">
        {entry.query_text ? (
          <span className="italic text-ink-muted">&ldquo;{entry.query_text}&rdquo;</span>
        ) : entry.document_id ? (
          <span className="font-mono text-[12px] text-ink-muted" title={entry.document_id}>
            doc {entry.document_id.slice(0, 8)}
          </span>
        ) : (
          <span className="text-ink-faint">&mdash;</span>
        )}
      </td>
    </tr>
  );
}
