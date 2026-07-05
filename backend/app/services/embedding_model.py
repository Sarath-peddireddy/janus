from sentence_transformers import SentenceTransformer

from app.config import get_settings

_model: SentenceTransformer | None = None


def _get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(get_settings().embedding_model)
    return _model


def embed_texts(texts: list[str]) -> list[list[float]]:
    return _get_model().encode(texts).tolist()
