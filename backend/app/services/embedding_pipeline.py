from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.enums import DocumentStatusEnum
from app.services.chunking import chunk_text
from app.services.embedding_model import embed_texts
from app.services.text_extraction import extract_text
from app.storage.vector_store import vector_store


def process_document(db: Session, document_id: str) -> None:
    document = db.get(Document, document_id)
    if document is None:
        return

    try:
        text = extract_text(document.storage_path, document.filename)
        chunks = chunk_text(text)
        if not chunks:
            raise ValueError("no extractable text")

        # Embed "Source: <filename>" + chunk, not the bare chunk. A query that
        # names the file (e.g. "what's in requirements.txt?") has nothing to
        # match against otherwise -- the filename never appears in the file's
        # own content. The stored chunk text passed to the LLM stays clean;
        # only the embedding input gets the filename hint.
        embedding_inputs = [f"Source: {document.filename}\n\n{chunk}" for chunk in chunks]
        embeddings = embed_texts(embedding_inputs)
        vector_store.upsert(
            document_id=document.document_id,
            filename=document.filename,
            owner_id=document.owner_id,
            visibility=document.visibility.value,
            roles=document.roles,
            chunks=chunks,
            embeddings=embeddings,
        )
        document.status = DocumentStatusEnum.READY
        db.commit()
    except Exception:
        document.status = DocumentStatusEnum.FAILED
        db.commit()
        raise
