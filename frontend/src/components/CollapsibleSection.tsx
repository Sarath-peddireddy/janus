import { useState, type ReactNode } from "react";

interface CollapsibleSectionProps {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  action?: ReactNode;
  children: ReactNode;
}

export function CollapsibleSection({ title, count, defaultOpen = false, action, children }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="mt-4 first:mt-0">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold tracking-wide text-ink-faint uppercase hover:text-ink-muted"
        >
          <ChevronIcon open={open} />
          <span className="truncate">{title}</span>
          {count !== undefined && <span>({count})</span>}
        </button>
        {action}
      </div>
      {open && <div className="mt-0.5">{children}</div>}
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`h-3.5 w-3.5 shrink-0 text-ink-faint transition-transform ${open ? "rotate-180" : ""}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
