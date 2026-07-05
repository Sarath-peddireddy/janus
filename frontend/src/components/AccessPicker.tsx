import { ALL_ROLES, ROLE_LABEL, type Role, type Visibility } from "../api/types";

interface AccessPickerProps {
  visibility: Visibility;
  roles: Role[];
  onVisibilityChange: (visibility: Visibility) => void;
  onToggleRole: (role: Role) => void;
  excludeRole?: Role;
  rolesLabel?: string;
}

export function AccessPicker({
  visibility,
  roles,
  onVisibilityChange,
  onToggleRole,
  excludeRole,
  rolesLabel = "Visible to roles",
}: AccessPickerProps) {
  const selectableRoles = excludeRole ? ALL_ROLES.filter((role) => role !== excludeRole) : ALL_ROLES;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-muted">Visibility</span>
        <div className="inline-flex rounded-lg border border-border bg-bg p-1">
          {(["private", "public"] satisfies Visibility[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onVisibilityChange(v)}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                visibility === v ? "bg-surface text-ink shadow-sm" : "text-ink-muted"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {visibility === "private" && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-muted">{rolesLabel}</span>
          <div className="flex flex-wrap gap-1.5">
            {selectableRoles.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => onToggleRole(role)}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  roles.includes(role)
                    ? "border-accent bg-accent-wash text-accent"
                    : "border-border bg-surface text-ink-muted"
                }`}
              >
                {ROLE_LABEL[role]}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
