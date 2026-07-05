# RBAC Continuous RAG — MVP PRD & Architecture (Free-Tier, Local)

**Status:** Finalized for build
**Target environment:** Local machine, no paid infra except LLM inference
**Build tool:** Claude Code

---

## 1. Vision

An enterprise-style RBAC Continuous RAG knowledge assistant that automatically
updates its knowledge when documents are added, updated, or deleted, and only
ever answers using documents the requesting user is authorized to see.

This PRD is a **free-tier MVP** version of a production-grade design. Every
component below is either open-source and self-hosted, or has a genuinely
free local mode. The only paid dependency is the LLM call itself (DeepSeek
API), because generation quality at MVP scope isn't worth faking with a local
model.

## 2. Problem Statement

Traditional RAG systems go stale, ignore permissions, can't truly delete
knowledge (vectors linger), and will happily answer from documents the user
was never authorized to read. This system fixes all four.

## 3. Goals

- Continuous ingestion — new documents become searchable without a manual
  reindex step
- Full document lifecycle — create, update (re-embed), delete (vectors +
  metadata + file all removed together)
- Role-based retrieval — permission filtering happens *before* vector search,
  not after
- Source citations — every answer points back to the document(s) it came from
- Auditability — every query and every document action is logged

## 4. Users

HR, Employees, Managers, Administrators — same four roles as the original
spec. Roles are seeded directly into SQLite for the MVP (no self-serve signup
flow needed yet).

## 5. Tech Stack — Production Spec vs. Free MVP Substitute

| Layer | Original (Production) | MVP (Free, Local) | Why |
|---|---|---|---|
| Frontend | React + Tailwind | React + Tailwind (unchanged) | Already free/OSS |
| Backend | FastAPI | FastAPI (unchanged) | Already free/OSS |
| Auth | JWT | JWT, seeded users/roles in SQLite | Same mechanism, no external IdP |
| File Storage | AWS S3 | Local filesystem (`./storage/documents/`) | Zero cost, same interface can swap to S3 later |
| Metadata DB | PostgreSQL | **SQLite** | Zero setup, single file, fine for MVP scale |
| Vector DB | Qdrant | **ChromaDB (embedded/persistent mode)** | No server/Docker needed, runs in-process |
| Embeddings | OpenAI / Sentence Transformers | **Sentence Transformers, local** (`all-MiniLM-L6-v2`) | Zero cost, zero API dependency |
| LLM | OpenAI GPT | **DeepSeek API** (`deepseek-chat`) | Your paid dependency, cheap and capable |
| Event Queue | RabbitMQ/Kafka | **FastAPI `BackgroundTasks`** | No broker to run; "continuous" behavior comes from triggering the pipeline synchronously-in-background on every write, not from a message bus. Swap to Kafka later without touching business logic if you formalize the event contract now (see §10). |
| Deployment | Docker + Render/AWS | Local: `uvicorn` + `npm run dev`. Docker Compose optional, only for consistency (SQLite + Chroma don't need it) | Nothing to pay for |

**Key implication of ChromaDB + SQLite:** both are embedded/file-based, so
there is no `docker-compose.yml` requirement for this MVP at all. You can
run the entire backend with `python -m venv` + `pip install` + `uvicorn`.
Docker becomes optional polish, not a dependency.

## 6. Architecture

**Ingestion path:**
```
User Upload → Local disk (storage/documents/{document_id}/)
            → Metadata row in SQLite (status=processing)
            → BackgroundTask: chunk → embed (sentence-transformers) → upsert into Chroma collection
            → Metadata row updated (status=ready)
```

**Query path:**
```
User login → JWT issued (contains user_id, role)
User question → JWT validated → role extracted
             → Chroma query with a metadata `where` filter: role ∈ document.roles OR document.visibility == "public"
             → top-k chunks (already permission-filtered, not filtered after the fact)
             → context assembled → DeepSeek chat completion
             → answer + cited source documents returned
             → AuditLog row written (user, question, documents_used, timestamp)
```

The critical RBAC rule: **the role filter is a Chroma `where` clause applied
at query time, not a post-hoc filter on results.** This means a user can
never even retrieve a chunk they're not authorized for — it's excluded from
the similarity search itself.

## 7. Document Metadata Schema

```
document_id      TEXT (uuid, PK)
filename         TEXT
owner_id         TEXT (FK -> users.user_id)
visibility       TEXT   -- "public" | "private"
roles            TEXT   -- JSON array, e.g. ["hr","manager"]
upload_date      DATETIME
version          INTEGER
storage_path     TEXT   -- local path, replaces s3_path
status           TEXT   -- "processing" | "ready" | "failed" | "deleted"
```

## 8. CRUD Operations

- **Create:** upload file → saved to `storage/documents/{id}/{filename}` →
  metadata row inserted → background embed job triggered
- **Read:** list documents visible to the requesting user's role
- **Update:** new file version replaces old → old vectors for that
  `document_id` deleted from Chroma → new chunks re-embedded → version
  incremented. Role/visibility-only updates (`PATCH /documents/{id}/roles`)
  don't require re-embedding, just a metadata write.
- **Delete:** remove file from local disk → delete metadata row (or soft
  delete with `status="deleted"`) → delete all vectors for that
  `document_id` from Chroma by metadata filter. All three must succeed or
  the operation should be retried — a partial delete (e.g. vectors removed
  but metadata row still says "ready") is the exact staleness bug this
  system exists to prevent.

## 9. RBAC Rules

- `visibility="public"` → retrievable by any authenticated user
- `visibility="private"` → retrievable only if the user's role is in the
  document's `roles` array, or the user is the `owner_id`
- Every Chroma chunk stores `document_id`, `roles`, `visibility` as metadata
  so the permission check travels with the chunk, not just the parent
  document row

## 10. Continuous RAG (Event Contract)

Even though there's no message broker in the MVP, define events as real
objects now so swapping in Kafka/RabbitMQ later is a transport change, not a
redesign:

```
DocumentAdded   { document_id, storage_path, roles, visibility }
DocumentUpdated { document_id, storage_path, roles, visibility, version }
DocumentDeleted { document_id }
```

`BackgroundTasks` handlers consume these directly in-process for the MVP.
Later, these become the payloads published to a queue, and a worker consumes
them — the handler logic itself barely changes.

## 11. APIs

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/login` | returns JWT |
| POST | `/upload` | multipart file + roles + visibility |
| GET | `/documents` | filtered to requester's visibility |
| DELETE | `/documents/{id}` | cascading delete (disk + SQLite + Chroma) |
| PATCH | `/documents/{id}/roles` | metadata-only update |
| POST | `/chat` | RBAC-filtered RAG query → DeepSeek → cited answer |
| GET | `/audit` | admin-only, query/action log |

## 12. Query Flow (detailed)

1. JWT validated → `user_id`, `role` extracted
2. Chroma query: embed the question, search with `where` filter on
   `visibility`/`roles`
3. Top-k chunks assembled into context, each tagged with its source
   `document_id`/`filename`
4. Prompt sent to DeepSeek (`deepseek-chat`) with instruction to cite sources
   and only answer from provided context
5. Response + source list returned to frontend
6. Audit log row written

## 13. Database Tables (SQLite)

- `users` (user_id, name, email, hashed_password, role)
- `roles` (role_id, name) — or just an enum if you don't need dynamic roles
  for MVP
- `documents` (see §7)
- `document_permissions` (document_id, role) — only needed if you want
  many-to-many beyond the simple `roles` JSON array; for MVP the JSON array
  on `documents` is enough, add this table only if role assignment needs to
  be queried independently
- `audit_logs` (log_id, user_id, action, document_id, query_text, timestamp)

## 14. Build Order (recommended phases for Claude Code)

1. **Foundation** — SQLite models (SQLAlchemy), seed users/roles, JWT auth
   endpoints
2. **Document lifecycle** — upload → local disk + metadata row, list, delete
   (metadata + disk only, no vectors yet)
3. **Embedding pipeline** — chunking, sentence-transformers embedding, Chroma
   collection setup, wire into upload as a `BackgroundTask`
4. **RBAC-filtered retrieval** — Chroma `where` filter by role/visibility,
   verify a private doc is truly unretrievable by an unauthorized role
5. **Chat endpoint** — retrieval → DeepSeek call → cited answer
6. **Update/delete cascade** — re-embed on version update, full cascade
   delete, verify no orphaned vectors
7. **Audit logging** — log every chat query and every document action
8. **Frontend** — upload UI, document list, chat interface, citations
   displayed, admin audit view

## 15. Environment Variables

```
DEEPSEEK_API_KEY=
JWT_SECRET=
STORAGE_PATH=./storage/documents
CHROMA_PERSIST_PATH=./storage/chroma
SQLITE_PATH=./storage/app.db
EMBEDDING_MODEL=all-MiniLM-L6-v2
```

## 16. Success Metrics (MVP scope)

- Retrieval accuracy: does the top-k context actually contain the answer for
  a set of test questions
- Permission accuracy: zero cross-role leakage — test explicitly with a
  private HR doc queried by an Employee-role user
- Freshness: time from upload to searchable
- Hallucination rate: spot-check whether answers stay grounded in cited
  chunks

## 17. Explicit Non-Goals for MVP

- No Kafka/RabbitMQ — deferred, contract defined in §10 for later swap
- No S3 — deferred, storage abstraction should still be a thin interface
  (`save`, `get`, `delete`) so swapping to S3 later touches one file
- No Postgres — same idea, keep SQLAlchemy models DB-agnostic where trivial,
  but don't over-engineer this for an MVP
- Slack/Confluence integration, versioning UI, notifications, analytics,
  feedback loops — all future features per original PRD, untouched here
