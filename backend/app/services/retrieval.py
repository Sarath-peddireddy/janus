from pathlib import Path

from app.models.user import User
from app.services.embedding_model import embed_texts
from app.storage.vector_store import vector_store


def _build_where(user: User) -> dict:
    """The RBAC gate: this `where` clause is what Chroma applies during the
    similarity search itself, so an unauthorized chunk is never a candidate
    in the first place -- not filtered out of a result set after the fact."""
    return {
        "$or": [
            {"visibility": "public"},
            {f"role_{user.role.value}": True},
            {"owner_id": user.user_id},
        ]
    }


def _chunk_dict(text: str, metadata: dict, distance: float | None) -> dict:
    return {
        "text": text,
        "document_id": metadata["document_id"],
        "filename": metadata["filename"],
        "distance": distance,
    }


def _find_named_documents(query: str, where: dict) -> set[str]:
    """If the query mentions a specific authorized file by name (or its
    filename minus extension), return that file's document_id. Pure vector
    search can miss files whose content shares no semantic overlap with how
    someone refers to them -- e.g. a bare requirements.txt package list has
    nothing in common with the word "requirements"."""
    query_lower = query.lower()
    matched_document_ids: set[str] = set()
    seen_filenames: set[str] = set()

    for metadata in vector_store.get_metadata_for_where(where):
        filename = metadata.get("filename", "")
        if not filename or filename in seen_filenames:
            continue
        seen_filenames.add(filename)
        stem = Path(filename).stem
        if filename.lower() in query_lower or (stem and stem.lower() in query_lower):
            matched_document_ids.add(metadata["document_id"])

    return matched_document_ids


def retrieve_chunks(user: User, query: str, top_k: int = 5) -> list[dict]:
    where = _build_where(user)
    query_embedding = embed_texts([query])[0]
    result = vector_store.query(query_embedding=query_embedding, where=where, top_k=top_k)

    documents = result.get("documents") or [[]]
    metadatas = result.get("metadatas") or [[]]
    distances = result.get("distances") or [[]]

    chunks = [
        _chunk_dict(text, metadata, distance)
        for text, metadata, distance in zip(documents[0], metadatas[0], distances[0])
    ]

    already_included = {chunk["document_id"] for chunk in chunks}
    named_document_ids = _find_named_documents(query, where) - already_included
    for document_id in named_document_ids:
        named_result = vector_store.get_by_document(document_id, where)
        for text, metadata in zip(named_result.get("documents") or [], named_result.get("metadatas") or []):
            chunks.append(_chunk_dict(text, metadata, None))

    return chunks
