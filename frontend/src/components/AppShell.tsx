import { Outlet } from "react-router-dom";
import { WorkspaceProvider } from "../lib/workspace";
import { Sidebar } from "./Sidebar";

export function AppShell() {
  return (
    <WorkspaceProvider>
      <div className="flex h-screen bg-bg">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Outlet />
        </div>
      </div>
    </WorkspaceProvider>
  );
}
