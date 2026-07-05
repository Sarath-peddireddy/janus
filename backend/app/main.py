from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.api.routes_audit import router as audit_router
from app.api.routes_auth import router as auth_router
from app.api.routes_chat import router as chat_router
from app.api.routes_documents import router as documents_router
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import AuditLog, Document, User  # noqa: F401 — registers models on Base
from app.services.bootstrap import seed_demo_users_if_empty

Base.metadata.create_all(bind=engine)

_db = SessionLocal()
try:
    seed_demo_users_if_empty(_db)
finally:
    _db.close()

app = FastAPI(title="RBAC Continuous RAG")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api")
app.include_router(documents_router, prefix="/api")
app.include_router(chat_router, prefix="/api")
app.include_router(audit_router, prefix="/api")

# Serve the built frontend (frontend/dist) if present, so one process can
# serve both the API and the SPA -- one deploy, one URL, same-origin (no
# CORS needed in production). Registered last so it never shadows the /api
# routes above. Falls back to index.html for any path that isn't a real
# file, so React Router's client-side routes (e.g. /audit) don't 404 on a
# hard refresh.
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

if FRONTEND_DIST.exists():

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str) -> FileResponse:
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
