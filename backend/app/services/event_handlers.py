from app.database import SessionLocal
from app.events import DocumentAdded, DocumentUpdated
from app.services.embedding_pipeline import process_document


def handle_document_added(event: DocumentAdded) -> None:
    db = SessionLocal()
    try:
        process_document(db, event.document_id)
    finally:
        db.close()


def handle_document_updated(event: DocumentUpdated) -> None:
    db = SessionLocal()
    try:
        process_document(db, event.document_id)
    finally:
        db.close()
