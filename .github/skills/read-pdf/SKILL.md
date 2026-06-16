---
name: read-pdf
description: 'Read and summarize PDF files. Use when asked to open, read, analyze, extract text from, or summarize a PDF document or file. Invokes a Python extraction script and then summarizes the content.'
argument-hint: 'Path to the PDF file you want to read or summarize'
---

# Read PDF

Extracts text from a PDF file and summarizes its content.

## When to Use

- User asks to "read", "open", "summarize", or "analyze" a PDF file
- User provides a `.pdf` file path and wants to know what it contains
- User needs to extract specific information from a PDF document

## Procedure

1. **Identify the PDF path** — use the argument provided, or ask the user for the file path if missing.

2. **Extract the text** — run the extraction script:
   ```
   python .github/skills/read-pdf/scripts/extract_pdf.py "<path-to-file.pdf>"
   ```
   The script prints the extracted text to stdout. Capture and use that output.

3. **Handle extraction errors** — if the script fails:
   - Check that the path is correct and the file exists.
   - Suggest the user install dependencies: `pip install pdfplumber`
   - If the PDF is scanned/image-based, warn the user that OCR is required.

4. **Summarize** — produce a concise summary of the extracted text:
   - Start with a one-sentence overview of the document's topic.
   - List the main sections or key points as bullet items.
   - Highlight any figures, tables, or important data mentioned.
   - Keep the summary under 300 words unless the user asks for more detail.

5. **Offer follow-up** — after summarizing, ask if the user wants to:
   - Get a deeper dive into a specific section
   - Answer a question about the document
   - Extract structured data (tables, names, dates, etc.)

## Dependencies

The extraction script requires Python 3 and `pdfplumber`:

```bash
pip install pdfplumber
```

## Resources

- [Extraction script](./scripts/extract_pdf.py)
