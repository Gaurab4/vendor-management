from io import BytesIO

from PIL import Image
from pypdf import PdfReader
from pypdf.errors import PdfReadError
import pytesseract


class ExtractionService:
    @staticmethod
    def _decode_plain_text(content: bytes) -> str:
        for encoding in ("utf-8", "latin-1"):
            try:
                return content.decode(encoding).strip()
            except UnicodeDecodeError:
                continue
        return ""

    @staticmethod
    def extract_pdf_text(content: bytes) -> str:
        # Some demo/vendor files are text saved with a .pdf extension.
        if not content.lstrip().startswith(b"%PDF"):
            plain = ExtractionService._decode_plain_text(content)
            if plain:
                return plain

        try:
            text_chunks: list[str] = []
            reader = PdfReader(BytesIO(content))
            for page in reader.pages:
                text_chunks.append(page.extract_text() or "")
            return "\n".join(text_chunks).strip()
        except PdfReadError:
            return ExtractionService._decode_plain_text(content)

    @staticmethod
    def extract_image_text(content: bytes) -> str:
        image = Image.open(BytesIO(content))
        return pytesseract.image_to_string(image).strip()

    def extract_text(self, content: bytes, mime_type: str) -> str:
        if "pdf" in mime_type or content.lstrip().startswith(b"%PDF"):
            text = self.extract_pdf_text(content)
            if len(text) < 30:
                return "SCANNED_OR_EMPTY_PDF"
            return text
        if "image" in mime_type:
            try:
                return self.extract_image_text(content)
            except Exception:
                return ""
        if content and not content.startswith(b"\x00"):
            plain = self._decode_plain_text(content)
            if plain:
                return plain
        return ""
