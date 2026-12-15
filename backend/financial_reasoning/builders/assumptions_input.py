from __future__ import annotations

import json
import re
from pathlib import Path

class AssumptionsInput:
    """
    Collect user inputs for all assumptions required by the
    Financial Reasoning Engine.

    Sources:
        1. Permanent modelling assumptions
        2. Variables extracted from the Formula Registry

    Output:
        assumptions_filled.json
    """

    def __init__(
        self,
        template_file: Path,
        internal_assumptions_file: Path,
        output_file: Path,
    ) -> None:

        self.template_file = template_file
        self.internal_assumptions_file = internal_assumptions_file
        self.output_file = output_file

    # ==========================================================
    # PUBLIC
    # ==========================================================

    def collect(self, interactive: bool = False) -> None:

        assumptions = self._load_permanent_assumptions()
        assumptions = self._merge_internal_assumptions(assumptions)

        if interactive:
            print("\n" + "=" * 70)
            print("ENTER ASSUMPTION VALUES")
            print("=" * 70)

            for assumption in assumptions:
                assumption["value"] = self._read_value(
                    assumption["name"]
                )

        self._save(assumptions)

        print(
            f"\nSaved assumptions to:\n{self.output_file}"
        )

    # ==========================================================
    # PRIVATE
    # ==========================================================

    def _load_permanent_assumptions(self) -> list[dict]:

        with open(
            self.template_file,
            "r",
            encoding="utf-8",
        ) as f:

            data = json.load(f)

        return data["assumptions"]

    def _merge_internal_assumptions(
        self,
        assumptions: list[dict],
    ) -> list[dict]:

        with open(
            self.internal_assumptions_file,
            "r",
            encoding="utf-8",
        ) as f:

            internal_assumptions = json.load(f)

        existing = {
            item["name"]
            for item in assumptions
        }

        for item in internal_assumptions.get("assumptions", []):
            name = item.get("name")
            if name and name not in existing:
                assumptions.append({"name": name, "value": item.get("value")})
                existing.add(name)

        return assumptions

    def _read_value(
        self,
        name: str,
    ):

        while True:

            value = input(f"{name}: ").strip()

            if value == "":

                print("Value cannot be empty.")
                continue

            try:

                value = value.replace(",", "")

                if "." in value:

                    return float(value)

                return int(value)

            except ValueError:

                print(
                    "Invalid number. Please try again."
                )

    def _save(
        self,
        assumptions: list[dict],
    ) -> None:

        self.output_file.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        with open(
            self.output_file,
            "w",
            encoding="utf-8",
        ) as f:

            json.dump(
                {
                    "assumptions": assumptions,
                },
                f,
                indent=4,
                ensure_ascii=False,
            )
            
    def _load_permanent_assumptions(self) -> list[dict]:

        with open(
            self.template_file,
            "r",
            encoding="utf-8",
        ) as f:

            data = json.load(f)

        unique_assumptions = []
        seen = set()
        for assumption in data["assumptions"]:
            name = assumption["name"].strip().replace("B/F", "BF")
            name = re.sub(r"[^A-Za-z0-9_]", "_", name)
            name = re.sub(r"_+", "_", name).strip("_")
            name = f"V_{name}" if name and name[0].isdigit() else name
            if name not in seen:
                unique_assumptions.append({"name": name, "value": assumption.get("value")})
                seen.add(name)

        return unique_assumptions
