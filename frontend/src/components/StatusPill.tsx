import type { DocumentStatus } from "../api/types";

const STATUS_CONFIG: Record<DocumentStatus, { label: string; dot: string; text: string; bg: string }> = {
  ready: { label: "Ready", dot: "bg-success", text: "text-success", bg: "bg-success-wash" },
  processing: { label: "Embedding…", dot: "bg-warning", text: "text-warning", bg: "bg-warning-wash" },
  failed: { label: "Failed", dot: "bg-critical", text: "text-critical", bg: "bg-critical-wash" },
  deleted: { label: "Deleted", dot: "bg-ink-faint", text: "text-ink-faint", bg: "bg-bg" },
};

export function StatusPill({ status }: { status: DocumentStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${config.bg} ${config.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
