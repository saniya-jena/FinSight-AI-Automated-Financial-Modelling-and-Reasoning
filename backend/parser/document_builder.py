from __future__ import annotations

from docling_core.types.doc.document import DoclingDocument
from docling_core.types.doc.items.text import (
    TextItem,
    SectionHeaderItem,
)
from docling_core.types.doc.items.table.table import TableItem
from document_model.section import Section
from document_model.paragraph import Paragraph
from document_model.table import Table
from document_model.structured_document import StructuredDocument


class DocumentBuilder:
    """
    Converts a DoclingDocument into a StructuredDocument while preserving
    the document hierarchy.
    """

    def build(
        self,
        document: DoclingDocument,
    ) -> StructuredDocument:

        sections = self._build_document(document)

        return StructuredDocument(
            sections=sections,
        )

    def _build_document(
        self,
        document: DoclingDocument,
    ) -> list[Section]:

        root_sections: list[Section] = []

        # Maintains current hierarchy
        section_stack: list[Section] = []

        current_section: Section | None = None

        for item, _ in document.iterate_items():

            # ==========================================================
            # SECTION HEADERS
            # ==========================================================

            if isinstance(item, SectionHeaderItem):

                title = item.text.strip()

                if not title:
                    continue

                try:
                    level = int(getattr(item, "level", 1))
                except Exception:
                    level = 1

                section = Section(
                    title=title,
                    level=level,
                    paragraphs=[],
                    tables=[],
                    subsections=[],
                )

                # Move back until parent level is found
                while (
                    section_stack
                    and section_stack[-1].level >= level
                ):
                    section_stack.pop()

                # Root section
                if not section_stack:
                    root_sections.append(section)

                # Child section
                else:
                    section_stack[-1].subsections.append(section)

                section_stack.append(section)
                current_section = section

                continue

            # Ignore everything before the first heading
            if current_section is None:
                continue

            # ==========================================================
            # TEXT
            # ==========================================================

            if isinstance(item, TextItem):

                label = getattr(item, "label", None)

                label_name = getattr(label, "name", str(label))

                if label_name in ("PARAGRAPH", "TEXT"):

                    text = " ".join(item.text.split())

                    if not text:
                        continue

                    if text:

                        current_section.paragraphs.append(
                            Paragraph(
                                text=text,
                            )
                        )

                continue

            # ==========================================================
            # TABLES
            # ==========================================================

            if isinstance(item, TableItem):

                try:
                    df = item.export_to_dataframe(doc=document)
                except TypeError:
                    df = item.export_to_dataframe()

                headers = [
                    str(col).strip()
                    for col in df.columns.tolist()
                ]

                headers = [header if header else f"Column {i + 1}"
                    for i, header in enumerate(headers)]
                
                
                rows = []

                for row in df.values.tolist():

                    clean_row = [
                        ""
                        if value is None
                        else str(value).strip()
                        for value in row
                    ]

                    if any(cell != "" for cell in clean_row):
                        rows.append(clean_row)

                title = ""

                try:
                    title = item.caption_text(document).strip()

                except Exception:

                    try:
                        if getattr(item, "captions", None):
                            title = " ".join(
                                getattr(caption, "text", "")
                                for caption in item.captions
                            ).strip()
                    except Exception:
                        title = ""
                        
                if not headers and not rows:
                    continue

                current_section.tables.append(
                    Table(
                        title=title,
                        headers=headers,
                        rows=rows,
                    )
                )

                continue

        return root_sections