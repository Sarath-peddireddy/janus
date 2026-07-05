from dataclasses import dataclass


@dataclass(frozen=True)
class DocumentAdded:
    document_id: str
    storage_path: str
    roles: list[str]
    visibility: str


@dataclass(frozen=True)
class DocumentUpdated:
    document_id: str
    storage_path: str
    roles: list[str]
    visibility: str
    version: int


@dataclass(frozen=True)
class DocumentDeleted:
    document_id: str
