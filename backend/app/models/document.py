import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import JSON, ForeignKey, Index
from sqlalchemy import Enum as SAEnum
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.enums import DocumentStatusEnum, VisibilityEnum

if TYPE_CHECKING:
    from app.models.user import User


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (
        Index("ix_documents_visibility_status", "visibility", "status"),
    )

    document_id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    owner_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.user_id"), nullable=False
    )
    visibility: Mapped[VisibilityEnum] = mapped_column(
        SAEnum(VisibilityEnum), nullable=False, default=VisibilityEnum.PRIVATE
    )
    roles: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    upload_date: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc)
    )
    version: Mapped[int] = mapped_column(default=1, nullable=False)
    storage_path: Mapped[str] = mapped_column(String(500), nullable=False)
    status: Mapped[DocumentStatusEnum] = mapped_column(
        SAEnum(DocumentStatusEnum), nullable=False, default=DocumentStatusEnum.PROCESSING
    )
    updated_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    owner: Mapped["User"] = relationship(back_populates="documents")
