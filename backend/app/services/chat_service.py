from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.chat import ChatHistoryTurn, ChatResponse, SourceOut
from app.services import audit as audit_service
from app.services.llm import condense_query, generate_answer
from app.services.retrieval import retrieve_chunks


def answer_question(
    db: Session,
    user: User,
    query: str,
    history: list[ChatHistoryTurn],
    top_k: int = 5,
) -> ChatResponse:
    retrieval_query = condense_query(history, query)
    chunks = retrieve_chunks(user, retrieval_query, top_k=top_k)
    answer, cited_document_ids = generate_answer(query, chunks, history)

    seen_documents: set[str] = set()
    sources = []
    for chunk in chunks:
        if chunk["document_id"] not in cited_document_ids:
            continue
        if chunk["document_id"] in seen_documents:
            continue
        seen_documents.add(chunk["document_id"])
        sources.append(SourceOut(document_id=chunk["document_id"], filename=chunk["filename"]))

    audit_service.log_action(
        db,
        user_id=user.user_id,
        action="chat_query",
        document_ids=[source.document_id for source in sources],
        query_text=query,
    )

    return ChatResponse(answer=answer, sources=sources)
