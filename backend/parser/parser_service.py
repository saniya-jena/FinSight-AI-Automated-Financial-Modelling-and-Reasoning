from __future__ import annotations

import logging
import time
from pathlib import Path

from document_model.structured_document import StructuredDocument
from parser.docling_parser import DoclingParser
from parser.document_builder import DocumentBuilder

logger = logging.getLogger(__name__)


class ParserService:

    def __init__(self):

        self.parser = DoclingParser()
        self.builder = DocumentBuilder()

        logger.info("ParserService initialized.")

    def parse(
        self,
        pdf_path: str | Path,
    ) -> StructuredDocument:

        pdf_path = Path(pdf_path)

        logger.info(
            "Parsing document: %s",
            pdf_path.name,
        )

        start = time.perf_counter()

        docling_document = self.parser.parse(pdf_path)

        structured_document = self.builder.build(
            document=docling_document,
        )

        elapsed = time.perf_counter() - start

        logger.info(
            "Document parsed successfully in %.2f seconds.",
            elapsed,
        )

        return structured_document