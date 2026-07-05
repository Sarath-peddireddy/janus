from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import DocumentStatusEnum, RoleEnum, VisibilityEnum


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    document_id: str
    filename: str
    owner_id: str
    visibility: VisibilityEnum
    roles: list[str]
    upload_date: datetime
    version: int
    status: DocumentStatusEnum


class DocumentRolesUpdate(BaseModel):
    roles: list[RoleEnum] | None = None
    visibility: VisibilityEnum | None = None
