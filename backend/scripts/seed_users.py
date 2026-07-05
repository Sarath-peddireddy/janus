"""Seed the four demo users (one per role). Safe to re-run -- only acts if
the users table is completely empty (see app.services.bootstrap)."""

from app.database import Base, SessionLocal, engine
from app.models import AuditLog, Document, User  # noqa: F401 — registers models on Base
from app.services.bootstrap import seed_demo_users_if_empty


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        created = seed_demo_users_if_empty(db)
        print(f"Created: {created or '(none — users already exist)'}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
