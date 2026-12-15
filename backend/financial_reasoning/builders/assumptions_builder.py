from __future__ import annotations
import json
import re
from pathlib import Path

from financial_reasoning.formula_utils import dependencies

class AssumptionsBuilder:
    """
    Rebuilds internal_assumptions.json from the current formula registry.

    The output is intentionally replaced on every build so removed formulas cannot
    leave obsolete variables behind.
    """

    def __init__(
        self,
        assumptions_file: Path,
        formula_registry_file: Path,
    ) -> None:
        self.assumptions_file = assumptions_file
        self.formula_registry_file = formula_registry_file

    # ==========================================================
    # PUBLIC
    # ==========================================================

    def build(self) -> None:

        registry_variables = self._extract_registry_variables()
        assumptions = {
            "assumptions": [
                {"name": variable, "value": None}
                for variable in sorted(registry_variables)
            ]
        }
        self._save_assumptions(assumptions)
        print(f"Rebuilt {len(registry_variables)} internal assumptions.")

    # ==========================================================
    # LOAD
    # ==========================================================

    def _load_assumptions(self) -> dict:
        if not self.assumptions_file.exists():
            return {"assumptions": []}
        try:
            with open(self.assumptions_file, "r", encoding="utf-8") as f:
                data = json.load(f)
        except json.JSONDecodeError:
            data = {"assumptions": []}
        data.setdefault("assumptions", [])
        return data

    # ==========================================================
    # EXTRACT VARIABLES
    # ==========================================================

    def _extract_registry_variables(self) -> set[str]:

        with open(self.formula_registry_file, "r", encoding="utf-8") as f:
            registry = json.load(f)

        variables = set()

        for parameter in registry.get("parameters", []):

            formula = parameter.get("formula", "")
            variables.update(self._extract_formula_variables(formula))

        return variables

    def _extract_formula_variables(
        self,
        formula: str,
    ) -> set[str]:

        variables = set()

        if not formula:
            return variables

        try:

            variables.update(dependencies(formula))

        except SyntaxError:

            print(f"Skipping invalid formula: {formula}")

        return variables

    # ==========================================================
    # NORMALIZATION
    # ==========================================================

    def _normalize_variable(
        self,
        variable: str,
    ) -> str:

        variable = variable.strip()

        # Remove commas
        variable = variable.replace(",", "")

        # Replace spaces and hyphens
        variable = variable.replace(" ", "_")
        variable = variable.replace("-", "_")

        # Remove invalid characters
        variable = re.sub(r"[^\w]", "_", variable)

        # Collapse multiple underscores
        variable = re.sub(r"_+", "_", variable)

        # Remove leading/trailing underscores
        variable = variable.strip("_")

        return variable

    # ==========================================================
    # SAVE
    # ==========================================================

    def _save_assumptions(
        self,
        assumptions: dict,
    ) -> None:

        with open(self.assumptions_file, "w", encoding="utf-8") as f:

            json.dump(
                assumptions,
                f,
                indent=4,
                ensure_ascii=False,
            )
