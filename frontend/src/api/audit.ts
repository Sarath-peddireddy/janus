import { api } from "./client";
import type { AuditLogEntry } from "./types";

export function listAuditLogs() {
  return api.get<AuditLogEntry[]>("/audit");
}
