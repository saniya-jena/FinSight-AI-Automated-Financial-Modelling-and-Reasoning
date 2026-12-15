from __future__ import annotations

import logging
import time
from pathlib import Path
from typing import Optional
import sys
from docling.datamodel.base_models import InputFormat
from docling.datamodel.document import ConversionResult
from docling.datamodel.pipeline_options import (
    PdfPipelineOptions,
    TableStructureOptions,
)
from docling.document_converter import (
    DocumentConverter,
    PdfFormatOption,
)
from docling_core.types.doc.document import DoclingDocument


logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)


class DoclingParser:

    def __init__(self) -> None:

        logger.info("Initializing Docling Parser...")

        pipeline_options = PdfPipelineOptions()
        pipeline_options.do_ocr = False
        pipeline_options.do_table_structure = True
        pipeline_options.table_structure_options = TableStructureOptions(
            do_cell_matching=True
        )

        self.converter = DocumentConverter(
            format_options={
                InputFormat.PDF: PdfFormatOption(
                    pipeline_options=pipeline_options
                )
            }
        )

        logger.info("Docling Parser initialized successfully.")

    def _validate_pdf(self, pdf_path: Path) -> None:

        if not pdf_path.exists():
            raise FileNotFoundError(f"PDF not found:\n{pdf_path}")

        if not pdf_path.is_file():
            raise ValueError("Input path is not a file.")

        if pdf_path.suffix.lower() != ".pdf":
            raise ValueError("Input must be a PDF.")

        if pdf_path.stat().st_size == 0:
            raise ValueError("PDF is empty.")

    def parse(
        self,
        pdf_path: str | Path,
        max_pages: Optional[int] = None,
    ) -> DoclingDocument:

        pdf_path = Path(pdf_path)

        self._validate_pdf(pdf_path)

        logger.info("Starting Docling conversion...")

        start_time = time.perf_counter()

        if max_pages is None:

            page_range = (
                1,
                max_pages if max_pages else sys.maxsize,
            )

            logger.info("Parsing complete document...")

        else:

            page_range = (
                1,
                max_pages,
            )

            logger.info(
                "Parsing first %d page(s)...",
                max_pages,
            )

        try:

            result: ConversionResult = self.converter.convert(
                source=pdf_path,
                page_range=page_range,
            )

        except Exception as e:

            logger.exception("Docling conversion failed.")

            raise RuntimeError(
                f"Unable to parse document.\n{e}"
            ) from e

        elapsed_time = time.perf_counter() - start_time

        logger.info(
            "Parsing completed in %.2f seconds.",
            elapsed_time,
        )

        if result is None:
            raise RuntimeError("Docling returned None.")

        if result.document is None:
            raise RuntimeError("DoclingDocument is missing.")

        logger.info(
            "Conversion Status: %s",
            result.status,
        )

        if result.has_errors:

            logger.warning("Conversion completed with errors.")

            for error in result.errors:
                logger.warning(error)

        document: DoclingDocument = result.document

        if (
            len(document.texts) == 0
            and len(document.tables) == 0
        ):
            logger.warning(
                "Parsed document contains no extracted content."
            )

        logger.info(
            "Texts: %d",
            len(document.texts),
        )

        logger.info(
            "Tables: %d",
            len(document.tables),
        )

        return document