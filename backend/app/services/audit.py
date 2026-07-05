from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog


def log_action(
    db: Session,
    *,
    user_id: str,
    action: str,
    document_id: str | None = None,
    document_ids: list[str] | None = None,
    query_text: str | None = None,
) -> AuditLog:
    entry = AuditLog(
        user_id=user_id,
        action=action,
        document_id=document_id,
        document_ids=document_ids,
        query_text=query_text,
    )
    db.add(entry)
    db.commit()
    return entry


def list_audit_logs(db: Session, limit: int = 200) -> list[AuditLog]:
    return (
        db.query(AuditLog)
        .order_by(AuditLog.timestamp.desc())
        .limit(limit)
        .all()
    )
