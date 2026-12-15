from __future__ import annotations

import re

from financial_intelligence.models import FormulaRegistry


class IdentifierNormalizer:
    """
    Normalizes every business identifier into a valid Python identifier.

    This guarantees that parameter names, formulas, and variables_used
    all use the exact same identifiers throughout the pipeline.
    """

    # ==========================================================
    # NORMALIZE IDENTIFIER
    # ==========================================================

    @staticmethod
    def normalize_identifier(name: str) -> str:
        """
        Convert a business name into a Python-safe identifier.

        Examples
        --------
        Total Operating Costs
            -> Total_Operating_Costs

        Corporate Tax Rate
            -> Corporate_Tax_Rate

        Unabsorbed Depreciation B/F
            -> Unabsorbed_Depreciation_BF

        Salvage Value (%)
            -> Salvage_Value

        SOFR 1 month
            -> SOFR_1_month
        """

        if not name:
            return name

        identifier = name.strip()

        replacements = {
            "B/F": "BF",
            "(%)": "",
            "%": "",
            "/": "_",
            "-": "_",
            "(": "",
            ")": "",
            ",": "",
            ".": "",
            ":": "",
            ";": "",
            " ": "_",
        }

        for old, new in replacements.items():
            identifier = identifier.replace(old, new)

        # remove anything not valid in identifiers
        identifier = re.sub(
            r"[^A-Za-z0-9_]",
            "",
            identifier,
        )

        # collapse repeated underscores
        identifier = re.sub(
            r"_+",
            "_",
            identifier,
        )

        identifier = identifier.strip("_")

        # Python identifiers cannot begin with a digit
        if identifier and identifier[0].isdigit():
            identifier = f"V_{identifier}"

        return identifier

    # ==========================================================
    # NORMALIZE FORMULA
    # ==========================================================

    def normalize_formula(
        self,
        formula: str,
        original_variables: list[str],
    ) -> str:
        """
        Replace every variable inside the formula with its
        normalized identifier.
        """

        normalized = [
            self.normalize_identifier(v)
            for v in original_variables
        ]

        pairs = sorted(
            zip(original_variables, normalized),
            key=lambda x: len(x[0]),
            reverse=True,
        )

        result = formula

        for original, replacement in pairs:

            pattern = (
                r"(?<![A-Za-z0-9_])"
                + re.escape(original)
                + r"(?![A-Za-z0-9_])"
            )

            result = re.sub(
                pattern,
                replacement,
                result,
            )

        return result

    # ==========================================================
    # NORMALIZE REGISTRY
    # ==========================================================

    def normalize_registry(
        self,
        registry: FormulaRegistry,
    ) -> FormulaRegistry:
        """
        Normalize every identifier in the Formula Registry.
        """

        for parameter in registry.parameters:

            original_variables = parameter.variables_used

            parameter.formula = self.normalize_formula(
                parameter.formula,
                original_variables,
            )

            parameter.variables_used = [
                self.normalize_identifier(v)
                for v in original_variables
            ]

            parameter.parameter = (
                self.normalize_identifier(
                    parameter.parameter
                )
            )

        return registry