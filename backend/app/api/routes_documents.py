from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.events import DocumentAdded, DocumentUpdated
from app.models.enums import RoleEnum, VisibilityEnum
from app.models.user import User
from app.schemas.document import DocumentOut, DocumentRolesUpdate
from app.services import documents as documents_service
from app.services.event_handlers import handle_document_added, handle_document_updated

router = APIRouter(tags=["documents"])


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    visibility: VisibilityEnum = Form(VisibilityEnum.PRIVATE),
    roles: str = Form(""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must have a filename")

    try:
        role_list = [RoleEnum(role.strip()) for role in roles.split(",") if role.strip()]
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    content = await file.read()
    document = documents_service.create_document(
        db,
        owner=current_user,
        filename=file.filename,
        content=content,
        visibility=visibility,
        roles=role_list,
    )
    background_tasks.add_task(
        handle_document_added,
        DocumentAdded(
            document_id=document.document_id,
            storage_path=document.storage_path,
            roles=document.roles,
            visibility=document.visibility.value,
        ),
    )
    return DocumentOut.model_validate(document)


@router.get("/documents", response_model=list[DocumentOut])
def list_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentOut]:
    documents = documents_service.list_documents_for_user(db, current_user)
    return [DocumentOut.model_validate(document) for document in documents]


@router.put("/documents/{document_id}", response_model=DocumentOut)
async def update_document(
    document_id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must have a filename")

    content = await file.read()
    document = documents_service.update_document_version(
        db, document_id, current_user, file.filename, content
    )
    background_tasks.add_task(
        handle_document_updated,
        DocumentUpdated(
            document_id=document.document_id,
            storage_path=document.storage_path,
            roles=document.roles,
            visibility=document.visibility.value,
            version=document.version,
        ),
    )
    return DocumentOut.model_validate(document)


@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    documents_service.delete_document(db, document_id, current_user)


@router.patch("/documents/{document_id}/roles", response_model=DocumentOut)
def update_document_roles(
    document_id: str,
    payload: DocumentRolesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    document = documents_service.update_document_roles(
        db,
        document_id,
        current_user,
        roles=payload.roles,
        visibility=payload.visibility,
    )
    return DocumentOut.model_validate(document)
