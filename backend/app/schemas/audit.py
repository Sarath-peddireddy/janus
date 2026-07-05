from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    log_id: int
    user_id: str
    action: str
    document_id: str | None
    document_ids: list[str] | None
    query_text: str | None
    timestamp: datetime
