from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from document_model.paragraph import Paragraph
from document_model.table import Table


class Section(BaseModel):
    """
    Represents a section in the parsed Annual Report.
    """

    model_config = ConfigDict(
        validate_assignment=True,
        extra="forbid",
        str_strip_whitespace=True,
    )

    title: str = Field(
        ...,
        description="Section title."
    )

    level: int = Field(
        default=1,
        ge=1,
        description="Section hierarchy level."
    )
    
    paragraphs: list[Paragraph] = Field(
        default_factory=list
    )

    tables: list[Table] = Field(
        default_factory=list
    )

    subsections: list["Section"] = Field(
        default_factory=list
    )

    def to_markdown(self) -> str:
        """
        Convert the section and all nested content to Markdown.
        """

        md = [
            f'{"#" * self.level} {self.title}',
            ""
        ]

        for paragraph in self.paragraphs:
            md.append(paragraph.text)
            md.append("")

        for table in self.tables:
            table_md = table.to_markdown()
            if table_md:
                md.append(table_md)
                md.append("")

        for subsection in self.subsections:
            md.append(subsection.to_markdown())

        return "\n".join(md)


Section.model_rebuild()