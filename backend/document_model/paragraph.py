"""
===============================================================================
File: paragraph.py

Stage 1 – Document Parsing

Represents a paragraph extracted from an Annual Report.
===============================================================================
"""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class Paragraph(BaseModel):
    """
    Represents a semantic paragraph extracted from an Annual Report.
    """

    model_config = ConfigDict(
        validate_assignment=True,
        extra="forbid",
        str_strip_whitespace=True,
    )

    # -------------------------------------------------------------------------
    # Paragraph Content
    # -------------------------------------------------------------------------

    text: str = Field(
        ...,
        description="Paragraph text."
    )

    # -------------------------------------------------------------------------
    # String Representation
    # -------------------------------------------------------------------------

    def __str__(self) -> str:
        return self.text