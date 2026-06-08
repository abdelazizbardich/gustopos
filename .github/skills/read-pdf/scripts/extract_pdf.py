"""
extract_pdf.py — Extract text from a PDF file using pdfplumber.
Usage: python extract_pdf.py <path-to-file.pdf>
"""

import sys
import os


def extract_text(pdf_path: str) -> str:
    try:
        import pdfplumber
    except ImportError:
        print("Error: pdfplumber is not installed. Run: pip install pdfplumber", file=sys.stderr)
        sys.exit(1)

    if not os.path.isfile(pdf_path):
        print(f"Error: File not found: {pdf_path}", file=sys.stderr)
        sys.exit(1)

    pages_text = []
    with pdfplumber.open(pdf_path) as pdf:
        for i, page in enumerate(pdf.pages, start=1):
            text = page.extract_text()
            if text:
                pages_text.append(f"--- Page {i} ---\n{text.strip()}")
            else:
                pages_text.append(f"--- Page {i} --- [no extractable text]")

    return "\n\n".join(pages_text)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python extract_pdf.py <path-to-file.pdf>", file=sys.stderr)
        sys.exit(1)

    pdf_path = sys.argv[1]
    content = extract_text(pdf_path)
    print(content)
