from __future__ import annotations

import re

from financial_intelligence.models import FormulaRegistry


def normalize_identifier(name: str) -> str:
    """
    Convert a business name into a valid Python identifier.
    """

    replacements = {
        "B/F": "BF",
        "(%)": "",
        "%": "",
        "/": "_",
        "-": "_",
        "(": "",
        ")": "",
        " ": "_",
    }

    result = name.strip()

    for old, new in replacements.items():
        result = result.replace(old, new)

    result = re.sub(r"_+", "_", result)

    return result.strip("_")


def normalize_formula_registry(
    registry: FormulaRegistry,
) -> FormulaRegistry:

    for parameter in registry.parameters:

        # Normalize parameter name
        parameter.parameter = normalize_identifier(
            parameter.parameter
        )

        # Normalize variables
        original = parameter.variables_used

        normalized = [
            normalize_identifier(v)
            for v in original
        ]

        # Replace longest variable names first
        replacements = sorted(
            zip(original, normalized),
            key=lambda x: len(x[0]),
            reverse=True,
        )

        formula = parameter.formula

        for old, new in replacements:

            pattern = rf"\b{re.escape(old)}\b"

            formula = re.sub(
                pattern,
                new,
                formula,
            )

        parameter.formula = formula
        parameter.variables_used = normalized

    return registry