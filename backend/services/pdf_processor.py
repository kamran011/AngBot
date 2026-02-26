"""PDF text extraction using PyPDF2 and pdfplumber."""
from pathlib import Path
from typing import List

import pdfplumber
from pypdf import PdfReader


class PdfProcessor:
    """Extract text from PDF files."""

    def extract_text(self, file_path: str) -> List[str]:
        """
        Extract text per page. Returns list of strings, one per page.
        Tries pdfplumber first, falls back to PyPDF2.
        """
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"PDF not found: {file_path}")

        # Prefer pdfplumber for better table/text extraction
        try:
            return self._extract_with_pdfplumber(file_path)
        except Exception:
            pass
        return self._extract_with_pypdf(file_path)

    def _extract_with_pdfplumber(self, file_path: str) -> List[str]:
        pages = []
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                pages.append(text or "")
        return pages

    def _extract_with_pypdf(self, file_path: str) -> List[str]:
        reader = PdfReader(file_path)
        return [page.extract_text() or "" for page in reader.pages]
