from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlalchemy import JSON, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class AuditLog(Base):
    """
    document_id: single document an action targeted (upload/update/delete/role change).
    document_ids: documents cited in a chat answer (PRD §6 "documents_used") — a
    chat query can draw on more than one document, so it doesn't fit document_id alone.
    """

    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_logs_user_timestamp", "user_id", "timestamp"),)

    log_id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.user_id"), nullable=False
    )
    action: Mapped[str] = mapped_column(String(50), nullable=False)
    document_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("documents.document_id"), nullable=True
    )
    document_ids: Mapped[Optional[list[str]]] = mapped_column(JSON, nullable=True)
    query_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship(back_populates="audit_logs")
