import chromadb

from app.config import get_settings
from app.models.enums import RoleEnum

_ROLE_KEYS = {role.value: f"role_{role.value}" for role in RoleEnum}


class ChromaVectorStore:
    """Chroma persistent-mode adapter. Swapping to Qdrant later means writing
    one new class with the same upsert/query/delete_by_document signatures.

    Chroma metadata values must be scalars (str/int/float/bool), so a
    document's `roles` list can't be stored as-is. Instead every chunk gets
    one boolean field per role (role_hr, role_employee, ...) -- this is what
    lets the RBAC check live in the Chroma `where` clause itself rather than
    a post-query filter.
    """

    def __init__(self, persist_path: str) -> None:
        self._client = chromadb.PersistentClient(path=persist_path)
        self._collection = self._client.get_or_create_collection("documents")

    def upsert(
        self,
        *,
        document_id: str,
        filename: str,
        owner_id: str,
        visibility: str,
        roles: list[str],
        chunks: list[str],
        embeddings: list[list[float]],
    ) -> None:
        role_set = set(roles)
        ids = [f"{document_id}::{i}" for i in range(len(chunks))]
        metadatas = []
        for i in range(len(chunks)):
            metadata = {
                "document_id": document_id,
                "filename": filename,
                "owner_id": owner_id,
                "chunk_index": i,
                "visibility": visibility,
            }
            for role, key in _ROLE_KEYS.items():
                metadata[key] = role in role_set
            metadatas.append(metadata)

        self._collection.upsert(
            ids=ids, embeddings=embeddings, documents=chunks, metadatas=metadatas
        )

    def delete_by_document(self, document_id: str) -> None:
        self._collection.delete(where={"document_id": document_id})

    def query(self, *, query_embedding: list[float], where: dict, top_k: int = 5) -> dict:
        return self._collection.query(
            query_embeddings=[query_embedding], n_results=top_k, where=where
        )

    def get_metadata_for_where(self, where: dict) -> list[dict]:
        """Fetch chunk metadata matching an RBAC where-clause without a
        similarity query -- used to check whether a query names a specific
        authorized file by filename, since pure vector search can miss files
        whose content has no semantic overlap with how someone refers to them."""
        result = self._collection.get(where=where, include=["metadatas"])
        return result.get("metadatas") or []

    def get_by_document(self, document_id: str, where: dict) -> dict:
        """Fetch all chunks for one document. Still scoped by the same RBAC
        where-clause as a defensive check -- never returns chunks the caller
        hasn't already proven the user is authorized to see."""
        combined_where = {"$and": [where, {"document_id": document_id}]}
        return self._collection.get(where=combined_where, include=["documents", "metadatas"])


vector_store = ChromaVectorStore(persist_path=get_settings().chroma_persist_path)
