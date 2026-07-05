export type Visibility = "public" | "private";
export type DocumentStatus = "processing" | "ready" | "failed" | "deleted";
export type Role = "hr" | "employee" | "manager" | "admin";

export interface DocumentOut {
  document_id: string;
  filename: string;
  owner_id: string;
  visibility: Visibility;
  roles: Role[];
  upload_date: string;
  version: number;
  status: DocumentStatus;
}

export interface ChatSource {
  document_id: string;
  filename: string;
}

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  answer: string;
  sources: ChatSource[];
}

export interface AuditLogEntry {
  log_id: number;
  user_id: string;
  action: string;
  document_id: string | null;
  document_ids: string[] | null;
  query_text: string | null;
  timestamp: string;
}

export const ALL_ROLES: Role[] = ["hr", "employee", "manager", "admin"];

export const ROLE_LABEL: Record<Role, string> = {
  hr: "HR",
  employee: "Employee",
  manager: "Manager",
  admin: "Admin",
};
