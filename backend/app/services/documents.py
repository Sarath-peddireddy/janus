import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.enums import DocumentStatusEnum, RoleEnum, VisibilityEnum
from app.models.user import User
from app.services import audit as audit_service
from app.storage.file_store import file_store
from app.storage.vector_store import vector_store


def create_document(
    db: Session,
    *,
    owner: User,
    filename: str,
    content: bytes,
    visibility: VisibilityEnum,
    roles: list[RoleEnum],
) -> Document:
    duplicate = (
        db.query(Document)
        .filter(
            Document.owner_id == owner.user_id,
            Document.filename == filename,
            Document.status != DocumentStatusEnum.DELETED,
        )
        .first()
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"You've already uploaded a file named \"{filename}\". Delete it first or rename the new file.",
        )

    document_id = str(uuid.uuid4())
    storage_path = file_store.save(document_id, filename, content)
    document = Document(
        document_id=document_id,
        filename=filename,
        owner_id=owner.user_id,
        visibility=visibility,
        roles=[role.value for role in roles],
        storage_path=storage_path,
        status=DocumentStatusEnum.PROCESSING,
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    audit_service.log_action(
        db, user_id=owner.user_id, action="document_upload", document_id=document.document_id
    )
    return document


def _can_view(document: Document, user: User) -> bool:
    if document.visibility == VisibilityEnum.PUBLIC:
        return True
    return user.role.value in document.roles or document.owner_id == user.user_id


def list_documents_for_user(db: Session, user: User) -> list[Document]:
    documents = (
        db.query(Document)
        .filter(Document.status != DocumentStatusEnum.DELETED)
        .all()
    )
    return [document for document in documents if _can_view(document, user)]


def get_document_or_404(db: Session, document_id: str) -> Document:
    document = db.get(Document, document_id)
    if document is None or document.status == DocumentStatusEnum.DELETED:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Document not found"
        )
    return document


def _assert_can_manage(document: Document, user: User) -> None:
    if document.owner_id != user.user_id and user.role != RoleEnum.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to manage this document",
        )


def delete_document(db: Session, document_id: str, user: User) -> None:
    document = get_document_or_404(db, document_id)
    _assert_can_manage(document, user)
    file_store.delete(document.storage_path)
    vector_store.delete_by_document(document_id)
    # Soft delete, not a row removal: AuditLog.document_id has a real FK to
    # this table, so hard-deleting would either violate that FK (once an
    # audit row references this document) or silently orphan the audit trail.
    document.status = DocumentStatusEnum.DELETED
    db.commit()
    audit_service.log_action(
        db, user_id=user.user_id, action="document_delete", document_id=document_id
    )


def update_document_version(
    db: Session,
    document_id: str,
    user: User,
    filename: str,
    content: bytes,
) -> Document:
    document = get_document_or_404(db, document_id)
    _assert_can_manage(document, user)

    vector_store.delete_by_document(document_id)
    file_store.delete(document.storage_path)
    document.storage_path = file_store.save(document_id, filename, content)
    document.filename = filename
    document.version += 1
    document.status = DocumentStatusEnum.PROCESSING
    db.commit()
    db.refresh(document)
    audit_service.log_action(
        db, user_id=user.user_id, action="document_update", document_id=document_id
    )
    return document


def update_document_roles(
    db: Session,
    document_id: str,
    user: User,
    roles: list[RoleEnum] | None,
    visibility: VisibilityEnum | None,
) -> Document:
    document = get_document_or_404(db, document_id)
    _assert_can_manage(document, user)
    if roles is not None:
        document.roles = [role.value for role in roles]
    if visibility is not None:
        document.visibility = visibility
    db.commit()
    db.refresh(document)
    audit_service.log_action(
        db, user_id=user.user_id, action="document_roles_update", document_id=document_id
    )
    return document
