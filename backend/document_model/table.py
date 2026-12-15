from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class Table(BaseModel):
    """
    Represents a table extracted from an Annual Report.
    """

    model_config = ConfigDict(
        validate_assignment=True,
        extra="forbid",
        str_strip_whitespace=True,
    )

    title: str | None = Field(
        default=None,
        description="Table title."
    )

    headers: list[str] = Field(
        default_factory=list
    )

    rows: list[list[str]] = Field(
        default_factory=list
    )

    def to_markdown(self) -> str:
        """
        Convert the table to Markdown.
        """

        if not self.headers and not self.rows:
            return ""

        md = []

        if self.title:
            md.extend([
                f"**{self.title}**",
                ""
            ])

        if self.headers:

            md.append("| " + " | ".join(self.headers) + " |")
            md.append("| " + " | ".join(["---"] * len(self.headers)) + " |")

            for row in self.rows:

                values = [str(value) for value in row]

                values.extend(
                    [""] * max(0, len(self.headers) - len(values))
                )

                md.append(
                    "| " + " | ".join(values[:len(self.headers)]) + " |"
                )

        else:

            for row in self.rows:
                md.append(" | ".join(str(value) for value in row))

        return "\n".join(md)