import { useAuth } from "../lib/auth";
import { Menu, MenuItem } from "./Menu";

const ROLE_LABEL: Record<string, string> = {
  hr: "HR",
  employee: "Employee",
  manager: "Manager",
  admin: "Admin",
};

export function ProfileMenu() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const initials = user.email.slice(0, 2).toUpperCase();

  return (
    <Menu
      ariaLabel="Account menu"
      align="left"
      placement="top"
      triggerClassName="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-bg"
      menuClassName="w-56"
      trigger={
        <>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-surface">
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-ink">{user.email}</span>
            <span className="block text-xs text-ink-faint">{ROLE_LABEL[user.role] ?? user.role}</span>
          </span>
        </>
      }
    >
      <MenuItem onClick={logout} danger>
        Log out
      </MenuItem>
    </Menu>
  );
}
