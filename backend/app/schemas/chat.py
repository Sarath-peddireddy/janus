from typing import Literal

from pydantic import BaseModel


class ChatHistoryTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    query: str
    top_k: int = 5
    history: list[ChatHistoryTurn] = []


class SourceOut(BaseModel):
    document_id: str
    filename: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceOut]
