from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import require_roles
from app.database import get_db
from app.models.enums import RoleEnum
from app.schemas.audit import AuditLogOut
from app.services import audit as audit_service

router = APIRouter(tags=["audit"])


@router.get("/audit", response_model=list[AuditLogOut], dependencies=[Depends(require_roles(RoleEnum.ADMIN))])
def get_audit_log(db: Session = Depends(get_db)) -> list[AuditLogOut]:
    logs = audit_service.list_audit_logs(db)
    return [AuditLogOut.model_validate(log) for log in logs]
