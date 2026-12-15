from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from document_model.section import Section


class StructuredDocument(BaseModel):
    """
    Represents the parsed structure of an Annual Report.
    """

    model_config = ConfigDict(
        validate_assignment=True,
        extra="forbid",
    )

    title: str | None = Field(
        default=None,
        description="Document title."
    )

    sections: list[Section] = Field(
        default_factory=list,
        description="Top-level document sections."
    )

    def to_markdown(self) -> str:
        """
        Convert the entire document to Markdown.
        """

        md = []

        if self.title:
            md.extend([
                f"# {self.title}",
                ""
            ])

        for section in self.sections:

            section_md = section.to_markdown()

            if section_md:
                md.extend([
                    section_md,
                    ""
                ])

        return "\n".join(md).strip()