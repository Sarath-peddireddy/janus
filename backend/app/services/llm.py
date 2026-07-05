import cohere
from cohere.types.document import Document

from app.config import get_settings
from app.schemas.chat import ChatHistoryTurn

settings = get_settings()
_client = cohere.ClientV2(api_key=settings.cohere_api_key)

SYSTEM_PROMPT = (
    "You are an internal knowledge assistant. Answer the user's question using "
    "ONLY the information in the provided documents. If the documents do not "
    "contain enough information to answer, say so plainly instead of guessing."
)

CONDENSE_PROMPT = (
    "Given the conversation so far and the user's latest message, rewrite the "
    "latest message as a standalone question that makes full sense on its own -- "
    "resolve pronouns (he/she/it/they) and implicit references using the "
    "conversation history. Reply with ONLY the rewritten question, nothing else."
)


def _history_messages(history: list[ChatHistoryTurn]) -> list[dict]:
    return [{"role": turn.role, "content": turn.content} for turn in history]


def condense_query(history: list[ChatHistoryTurn], query: str) -> str:
    """Rewrites a follow-up question (e.g. "what he can does?") into a
    standalone question (e.g. "what can the employee role do?") before it's
    used for retrieval. Without this, embedding-searching the raw follow-up
    text alone finds nothing relevant even if generation has full history --
    retrieval and generation are separate steps that both need context."""
    if not history:
        return query

    messages = [{"role": "system", "content": CONDENSE_PROMPT}, *_history_messages(history), {"role": "user", "content": query}]
    response = _client.chat(model=settings.cohere_chat_model, messages=messages)
    rewritten = response.message.content[0].text.strip()
    return rewritten or query


def generate_answer(
    query: str, chunks: list[dict], history: list[ChatHistoryTurn]
) -> tuple[str, set[str]]:
    """Returns (answer_text, cited_document_ids). Uses Cohere's native RAG
    grounding (the `documents` param) rather than stuffing chunks into the
    prompt as a context string -- that's what lets us ask the API which
    chunks it actually drew from, instead of assuming every retrieved chunk
    was used just because it was in top-k."""
    if not chunks:
        return "I don't have any authorized documents that answer this question.", set()

    cohere_docs = []
    chunk_id_to_document_id: dict[str, str] = {}
    for index, chunk in enumerate(chunks):
        chunk_id = f"chunk-{index}"
        chunk_id_to_document_id[chunk_id] = chunk["document_id"]
        cohere_docs.append(Document(id=chunk_id, data={"text": chunk["text"], "filename": chunk["filename"]}))

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        *_history_messages(history),
        {"role": "user", "content": query},
    ]

    response = _client.chat(
        model=settings.cohere_chat_model,
        messages=messages,
        documents=cohere_docs,
    )

    answer = response.message.content[0].text
    cited_document_ids: set[str] = set()
    for citation in response.message.citations or []:
        for source in citation.sources or []:
            document_id = chunk_id_to_document_id.get(source.id)
            if document_id:
                cited_document_ids.add(document_id)

    return answer, cited_document_ids
