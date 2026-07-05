# Janus — RBAC-Gated Continuous RAG

An enterprise-style knowledge assistant that answers questions from internal
documents, but only from the documents the asking user is actually
authorized to see — enforced at the retrieval layer, not bolted on
afterward. Documents become searchable automatically the moment they're
uploaded, updates re-embed automatically, deletes remove every trace
(file, metadata, and vectors) together, and every question and every
document action is logged.

The name comes from Janus, the Roman god of gates and thresholds — the one
who decides what passes through.

---

## 1. What is this project?

Janus is a full-stack RAG (Retrieval-Augmented Generation) system built
around one idea: **permission is part of retrieval, not a filter applied
to it afterward.**

Users (seeded with four roles — HR, Employee, Manager, Admin) upload
documents and tag them `public` or `private` with an optional list of
roles allowed to see them. When anyone asks a question, the system:

1. Embeds the question
2. Searches the vector store with a permission filter baked into the
   query itself
3. Generates an answer strictly grounded in the documents that search
   returned
4. Cites only the documents actually used to produce the answer
5. Logs the question, the answer's sources, and the requesting user

If a document isn't in scope for a user's role, it is never a candidate
during search — not shown-then-hidden, not retrieved-then-redacted. It
never surfaces at all.

## 2. How this is different from a normal RAG app

Most "chat with your documents" tutorials and demos stop at: embed
everything into one vector store, retrieve top-k on every question, feed
it to an LLM. That's enough to demo, but it breaks the moment more than
one person with more than one permission level needs to use it.

| Normal RAG                                                                                                                            | Janus                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| One shared index; anyone's question can surface anyone's document                                                                     | Permission check is a clause*inside* the vector query — unauthorized chunks are never candidates, at any similarity score                                       |
| New documents need a manual reindex step                                                                                              | Upload triggers embedding automatically via a background task — searchable within seconds, no reindex                                                             |
| "Delete" often just hides a row; vectors keep floating around and can still be retrieved                                              | One cascade removes the file, the metadata row, and the vectors together — verified with zero orphaned vectors after delete                                       |
| Citations are usually "whatever was in the top-k," including chunks the model never actually used                                     | Citations come from the LLM's own grounding — a document is only cited if it actually backed part of the answer                                                   |
| Follow-up questions ("what about*him*?") break both retrieval and the answer                                                        | A query-condensation step rewrites follow-ups into standalone questions before they're embedded, so conversational context survives retrieval, not just generation |
| A file whose content doesn't lexically resemble the question (e.g. a bare`requirements.txt` package list) is often just never found | Hybrid retrieval: semantic search*plus* an explicit check for whether the question names an authorized file directly                                             |
| No record of who asked what, or who touched which document                                                                            | Every document action and every chat query is written to an audit log, queryable by admins                                                                         |

## 3. What business value this could add

- **Self-service knowledge access without a compliance risk.** Employees
  get direct answers from HR policy, IT runbooks, process docs, etc.,
  without a human in the loop deciding what they're allowed to see each
  time — the system decides correctly by construction.
- **Provable access control for audits.** SOC 2 / ISO 27001-style audits
  ask "who could see what, and who actually did?" — the audit log answers
  both, and the RBAC design means the answer to the first question is
  enforced in code, not policy.
- **No stale knowledge base.** Traditional internal wikis rot because
  updating them is a manual, low-priority chore. Here, uploading a new
  version *is* the update — re-embedding happens automatically.
- **Reduced hallucination risk.** Answers are grounded only in retrieved,
  authorized content, and every answer shows its real sources — which
  matters a great deal in regulated or high-stakes internal use (HR,
  Legal, Finance, IT change management).
- **Lower cost to stand up than a full enterprise search platform**, while
  demonstrating the exact mechanics (permissioned retrieval, citations,
  audit trail) that make such a platform trustworthy enough to deploy.
- **Faster onboarding and policy lookup** — new hires ask instead of
  searching through folders, and get an answer scoped correctly to their
  role from day one.

## 4. Architecture and workflow

### Ingestion path — how a document becomes searchable

```
Upload (multipart: file + visibility + roles)
   │
   ▼
Local disk  +  SQLite metadata row (status = processing)
   │
   ▼   (FastAPI BackgroundTask — no manual step, no queue needed at this scale)
Extract text  →  pypdf (.pdf) · python-docx (.docx) · plain read (.txt/.md)
   │              (.doc legacy binary is explicitly rejected, not silently
   │               mis-read as garbage — see note below)
   ▼
Chunk  →  fixed-size windows, 800 characters, 100 character overlap
   │
   ▼
Embed  →  sentence-transformers `all-MiniLM-L6-v2`, local, 384-dim vectors
   │        (embedding input is "Source: <filename>\n\n<chunk>", not the
   │         bare chunk — so a query that names the file has something to
   │         match against even if the file's own content never mentions
   │         its own name)
   ▼
Upsert into ChromaDB, with per-chunk metadata:
   document_id · filename · owner_id · visibility · role_hr · role_employee ·
   role_manager · role_admin   (booleans, one per role — Chroma metadata
   values must be scalars, so a `roles` list becomes one flag per role)
   │
   ▼
SQLite metadata row → status = ready
```

### Query path — how a question becomes an answer

```
POST /chat  (JWT → user_id, role)
   │
   ▼
Conversation history present?
   │  yes → condense follow-up into a standalone question (Cohere call)
   │  no  → use the question as-is
   ▼
Embed the (condensed) question
   │
   ▼
Chroma query with a `where` clause:
   visibility = "public"  OR  role_<user's role> = true  OR  owner_id = user
   — this is the actual security boundary; it runs inside the similarity
     search, so an unauthorized chunk is never a candidate
   │
   ▼
Hybrid check: does the question name an authorized file by filename?
   → if yes and it wasn't already retrieved, pull its chunks in directly
   ▼
Send chunks to Cohere via the `documents=` grounding parameter
(not stuffed into the prompt as plain text) — the API returns which
chunks backed which part of the answer
   │
   ▼
Build the response: answer text + only the documents actually cited
   │
   ▼
Write an audit_logs row: user, action=chat_query, query text, cited
document_ids, timestamp
```

### Component map

```
┌─────────────┐      ┌─────────────────────────────--─┐      ┌─────────────┐
│   Frontend  │◄────►│           Backend              │◄────►│  Cohere API │
│ React + TS  │ REST │           FastAPI              │ HTTPS│  (LLM +     │
│ Tailwind v4 │      │                                │      │  citations) │
└─────────────┘      │  ┌──────────┐   ┌────────────┐ │      └─────────────┘
                     │  │  SQLite  │   │  ChromaDB  │ │
                     │  │(metadata,│   │  (vectors, │ │
                     │  │ users,   │   │  RBAC      │ │
                     │  │ audit)   │   │  metadata) │ │
                     │  └──────────┘   └────────────┘ │
                     │  ┌──────────────────────────┐  │
                     │  │  Local filesystem (files)│  │
                     │  └──────────────────────────┘  │
                     └──────────────────────────────--┘
```

## 5. Demo tech stack (what's actually built, free/local by design)

| Layer              | Technology                                        | Notes                                                         |
| ------------------ | ------------------------------------------------- | ------------------------------------------------------------- |
| API framework      | FastAPI + Uvicorn                                 | Typed request/response via Pydantic throughout                |
| Metadata DB        | SQLite + SQLAlchemy                               | Single file, zero setup                                       |
| Auth               | JWT (`python-jose`) + `bcrypt`                | Role embedded directly in the token payload                   |
| Vector store       | ChromaDB, persistent local mode                   | In-process, no server to run                                  |
| Embeddings         | `sentence-transformers` — `all-MiniLM-L6-v2` | Local inference, no API cost                                  |
| LLM                | Cohere API —`command-a-03-2025`                | Native RAG grounding + citations                              |
| Text extraction    | `pypdf`, `python-docx`                        | Format-specific; legacy`.doc` rejected rather than mis-read |
| File storage       | Local filesystem                                  | Thin`save/get/delete` adapter interface                     |
| Background jobs    | FastAPI`BackgroundTasks`                        | No message broker at this scale                               |
| Frontend           | React 19 + TypeScript + Vite                      |                                                               |
| Styling            | Tailwind CSS v4                                   | Custom design tokens, light + dark themes                     |
| Routing            | `react-router-dom` v7                           | Layout-route shell with a persistent sidebar                  |
| Markdown rendering | `react-markdown`                                | Renders the LLM's structured answers as real HTML             |
| State              | React Context                                     | One`WorkspaceProvider`, no external state library           |

## 6. Production tech stack (what you'd swap in at real scale)

| Layer           | Demo                          | Production swap                                                                                             | Why                                                                                                                                                                                                            |
| --------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Metadata DB     | SQLite                        | **PostgreSQL** (managed — RDS / Cloud SQL)                                                           | Concurrent writes, real backups, connection pooling                                                                                                                                                            |
| Vector store    | ChromaDB (local)              | **Qdrant / Pinecone / Weaviate**, or `pgvector` at moderate scale                                   | Horizontal scaling, replication, production SLAs                                                                                                                                                               |
| Embeddings      | Local MiniLM                  | Self-hosted larger model on GPU, or a hosted embeddings API (Cohere Embed v3, OpenAI`text-embedding-3`)   | Better retrieval quality; local MiniLM is a size/quality tradeoff appropriate for MVP scale only                                                                                                               |
| LLM             | Cohere`command-a`           | Same, or GPT-4o / Claude — whichever fits data-processing and compliance agreements                        | Enterprise contracts often dictate model/vendor                                                                                                                                                                |
| File storage    | Local disk                    | **S3 / Azure Blob / GCS**                                                                             | Durability, multi-instance access, lifecycle policies                                                                                                                                                          |
| Background jobs | FastAPI`BackgroundTasks`    | **Kafka / RabbitMQ / SQS** + worker pool                                                              | Retries, backpressure, horizontal scaling of ingestion; the event contract (`DocumentAdded` / `DocumentUpdated` / `DocumentDeleted`) is already defined so this becomes a transport swap, not a redesign |
| Auth            | Seeded users + JWT            | **Enterprise SSO** (Okta, Azure AD, SAML/OIDC)                                                        | Centralized identity, MFA, deprovisioning tied to HR systems                                                                                                                                                   |
| Secrets         | `.env` file                 | **Vault / AWS Secrets Manager**                                                                       | Rotation, access auditing, no secrets in the filesystem                                                                                                                                                        |
| Deployment      | `uvicorn` + `npm run dev` | **Docker + Kubernetes/ECS**, behind a load balancer, autoscaled                                       | Zero-downtime deploys, horizontal scaling under load                                                                                                                                                           |
| Observability   | Logs to stdout                | **Structured logging + OpenTelemetry tracing**, metrics (Prometheus/Grafana), error tracking (Sentry) | Debuggability and SLOs at production scale                                                                                                                                                                     |
| API protection  | None                          | **Rate limiting / API gateway** in front of `/chat`                                                 | LLM calls cost money per request; needs abuse and cost control                                                                                                                                                 |
| Caching         | None                          | **Redis** for repeated queries/embeddings                                                             | Cuts LLM and embedding cost on common questions                                                                                                                                                                |
| CI/CD           | Manual                        | **GitHub Actions** (test → build → deploy)                                                          | Consistent, auditable releases                                                                                                                                                                                 |

## 7. Deploying (Render)

This is a single-service deployment: FastAPI serves both the API (under
`/api/*`) and the built frontend (everything else), so it's one deploy,
one URL, and no CORS to configure in production.

Why not split frontend/backend across two hosts (e.g. Netlify + a
separate API host)? You could, but this backend needs a persistent local
disk for SQLite and ChromaDB, which rules out purely serverless static
hosts for the API half anyway — so a single combined service is both
simpler and avoids paying for two things.

**Steps:**

1. Push this repo to GitHub.
2. In Render, create a new Blueprint from the repo — it will read
   [`render.yaml`](render.yaml) and configure the service automatically
   (build command, start command, and env var placeholders).
3. Set the one secret Render can't generate for you: `COHERE_API_KEY`,
   in the service's **Environment** tab.
4. Deploy. Render builds the frontend, installs backend dependencies, and
   starts `uvicorn` bound to the port Render assigns.

**Two things worth knowing before you rely on this for anything long-lived:**

- **Free-tier disk is ephemeral.** Uploaded documents, the Chroma vector
  store, and the SQLite database all live on local disk — on Render's
  free tier, that disk resets on redeploy and after extended idle. The
  four demo accounts always come back (the app re-seeds them on startup
  if the users table is empty — see `app/services/bootstrap.py`), but
  any documents you uploaded won't survive a reset. For anything beyond
  a demo, add Render's paid persistent disk add-on.
- **Free-tier services spin down when idle** and take 30–60 seconds to
  wake up on the next request — the first login after a period of
  inactivity will be slow, not broken.

---

For the exact schema, API contracts, and phase-by-phase build order, see
[`rbac-continuous-rag-mvp-prd.md`](rbac-continuous-rag-mvp-prd.md)
