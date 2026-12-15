from __future__ import annotations

import json
from pathlib import Path


class InternalFormulaBuilder:
    """
    Builds internal_formulas.json from formula_registry.json.
    """

    def __init__(
        self,
        formula_registry_file: Path,
        output_file: Path,
    ) -> None:

        self.formula_registry_file = formula_registry_file
        self.output_file = output_file

    # ==========================================================
    # PUBLIC
    # ==========================================================

    def build(self) -> None:

        registry = self._load_registry()

        formulas = []

        for item in registry.get("parameters", []):
            parameter = item.get("parameter", "")
            formula = item.get("formula", "")
            if not parameter or not isinstance(formula, str) or not formula.strip():
                print(f"Skipping incomplete internal formula: {parameter or '<unnamed>'}")
                continue

            formulas.append(
                {
                    "parameter": parameter,
                    "formula": formula,
                }
            )

        self._save(formulas)

        print(f"Generated {len(formulas)} internal formulas.")

    # ==========================================================
    # PRIVATE
    # ==========================================================

    def _load_registry(self) -> dict:

        with open(self.formula_registry_file, "r", encoding="utf-8") as f:
            return json.load(f)

    def _save(self, formulas: list[dict]) -> None:

        output = {
            "formulas": formulas
        }

        with open(self.output_file, "w", encoding="utf-8") as f:
            json.dump(
                output,
                f,
                indent=4,
                ensure_ascii=False,
            )
