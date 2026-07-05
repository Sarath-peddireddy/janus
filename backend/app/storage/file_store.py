import shutil
from pathlib import Path

from app.config import get_settings


class LocalFileStore:
    """Local-disk file storage. Swapping to S3 later means writing one new
    class with the same save/get/delete signatures -- callers never change."""

    def __init__(self, base_path: str) -> None:
        self._base_path = Path(base_path)
        self._base_path.mkdir(parents=True, exist_ok=True)

    def save(self, document_id: str, filename: str, content: bytes) -> str:
        doc_dir = self._base_path / document_id
        doc_dir.mkdir(parents=True, exist_ok=True)
        path = doc_dir / filename
        path.write_bytes(content)
        return str(path)

    def get(self, storage_path: str) -> bytes:
        return Path(storage_path).read_bytes()

    def delete(self, storage_path: str) -> None:
        doc_dir = Path(storage_path).parent
        if doc_dir.exists():
            shutil.rmtree(doc_dir)


file_store = LocalFileStore(base_path=get_settings().storage_path)
