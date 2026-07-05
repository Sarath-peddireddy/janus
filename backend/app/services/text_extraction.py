from pathlib import Path

MIN_PRINTABLE_RATIO = 0.85


def extract_text(storage_path: str, filename: str) -> str:
    suffix = Path(filename).suffix.lower()

    if suffix == ".pdf":
        return _extract_pdf(storage_path)
    if suffix == ".docx":
        return _extract_docx(storage_path)
    if suffix == ".doc":
        raise ValueError(
            "Legacy .doc format is not supported (no reliable parser for the old binary "
            "Word format) -- convert to .docx, .pdf, or .txt and re-upload."
        )

    text = Path(storage_path).read_text(encoding="utf-8", errors="ignore")
    _assert_looks_like_text(text, filename)
    return text


def _extract_pdf(storage_path: str) -> str:
    from pypdf import PdfReader

    reader = PdfReader(storage_path)
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def _extract_docx(storage_path: str) -> str:
    from docx import Document

    document = Document(storage_path)
    return "\n".join(paragraph.text for paragraph in document.paragraphs)


def _assert_looks_like_text(text: str, filename: str) -> None:
    """Guards the plain-text fallback path: reading an unsupported binary format
    (e.g. .xlsx, .pptx, a renamed .doc) as UTF-8 with errors=ignore doesn't raise --
    it silently produces garbage that still chunks and embeds successfully. Without
    this check that garbage gets marked "ready" instead of "failed"."""
    if not text.strip():
        return
    printable = sum(1 for ch in text if ch.isprintable() or ch.isspace())
    if printable / len(text) < MIN_PRINTABLE_RATIO:
        raise ValueError(f"{filename} does not look like a supported text format (binary content detected).")
