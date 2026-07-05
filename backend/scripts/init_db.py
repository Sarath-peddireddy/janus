"""Create all tables from the SQLAlchemy models. Run once to verify/init the schema."""

from app.database import Base, engine
from app.models import AuditLog, Document, User  # noqa: F401 — registers models on Base


def main() -> None:
    Base.metadata.create_all(bind=engine)
    print("Tables created:", list(Base.metadata.tables.keys()))


if __name__ == "__main__":
    main()
