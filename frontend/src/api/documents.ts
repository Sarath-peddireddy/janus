import { api } from "./client";
import type { DocumentOut, Role, Visibility } from "./types";

export function listDocuments() {
  return api.get<DocumentOut[]>("/documents");
}

export function uploadDocument(file: File, visibility: Visibility, roles: Role[]) {
  const form = new FormData();
  form.append("file", file);
  form.append("visibility", visibility);
  form.append("roles", roles.join(","));
  return api.postForm<DocumentOut>("/upload", form);
}

export function replaceDocumentFile(documentId: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  return api.putForm<DocumentOut>(`/documents/${documentId}`, form);
}

export function updateDocumentAccess(documentId: string, roles: Role[], visibility: Visibility) {
  return api.patch<DocumentOut>(`/documents/${documentId}/roles`, { roles, visibility });
}

export function deleteDocument(documentId: string) {
  return api.delete<void>(`/documents/${documentId}`);
}
