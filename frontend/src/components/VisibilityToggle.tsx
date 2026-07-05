import type { Visibility } from "../api/types";

interface VisibilityToggleProps {
  value: Visibility;
  onChange: (value: Visibility) => void;
}

export function VisibilityToggle({ value, onChange }: VisibilityToggleProps) {
  return (
    <div className="inline-flex w-full rounded-lg border border-border bg-bg p-1">
      {(["private", "public"] satisfies Visibility[]).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
            value === option ? "bg-surface text-ink shadow-sm" : "text-ink-muted"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
