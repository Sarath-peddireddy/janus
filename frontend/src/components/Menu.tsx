import { useEffect, useRef, useState, type ReactNode } from "react";

interface MenuProps {
  trigger: ReactNode;
  children: ReactNode;
  ariaLabel?: string;
  triggerClassName?: string;
  menuClassName?: string;
  align?: "left" | "right";
  placement?: "top" | "bottom";
}

const DEFAULT_TRIGGER_CLASS =
  "flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-ink-muted hover:border-border-strong hover:text-ink";

export function Menu({
  trigger,
  children,
  ariaLabel = "More actions",
  triggerClassName = DEFAULT_TRIGGER_CLASS,
  menuClassName = "w-44",
  align = "right",
  placement = "bottom",
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={ariaLabel} className={triggerClassName}>
        {trigger}
      </button>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className={`absolute z-10 overflow-hidden rounded-lg border border-border bg-surface py-1 shadow-lg ${
            align === "right" ? "right-0" : "left-0"
          } ${placement === "bottom" ? "top-full mt-1" : "bottom-full mb-1"} ${menuClassName}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  onClick,
  danger,
  children,
}: {
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full px-3 py-2 text-left text-[13px] font-medium hover:bg-bg ${danger ? "text-critical" : "text-ink"}`}
    >
      {children}
    </button>
  );
}
