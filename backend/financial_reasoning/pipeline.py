from __future__ import annotations

from pathlib import Path

from financial_reasoning.builders.assumptions_input import AssumptionsInput
from financial_reasoning.builders.assumptions_builder import AssumptionsBuilder
from financial_reasoning.builders.internal_formula_builder import (
    InternalFormulaBuilder,
)
from financial_reasoning.evaluators.internal_formula_evaluator import (
    InternalFormulaEvaluator,
)
from financial_reasoning.evaluators.financial_statement_evaluator import (
    FinancialStatementEvaluator,
)


# ==========================================================
# PATHS
# ==========================================================

BASE_DIR = Path(__file__).resolve().parent

INPUT_DIR = BASE_DIR / "inputs"
OUTPUT_DIR = BASE_DIR / "outputs"

PROJECT_OUTPUTS = BASE_DIR.parent / "outputs"

FORMULA_REGISTRY = PROJECT_OUTPUTS / "formula_registry.json"

ASSUMPTIONS_TEMPLATE = (
    INPUT_DIR / "assumptions_permanent.json"
)

ASSUMPTIONS_FILLED = (
    OUTPUT_DIR / "assumptions_filled.json"
)

INTERNAL_ASSUMPTIONS = OUTPUT_DIR / "internal_assumptions.json"

INTERNAL_FORMULAS = (
    OUTPUT_DIR / "internal_formulas.json"
)

INTERNAL_RESULTS = (
    OUTPUT_DIR / "internal_results.json"
)

FINANCIAL_STATEMENT_FORMULAS = (
    INPUT_DIR / "financial_statement_formulas.json"
)

FINANCIAL_STATEMENT_RESULTS = (
    OUTPUT_DIR / "financial_statement_results.json"
)


# ==========================================================
# PIPELINE
# ==========================================================

class FinancialReasoningPipeline:
    """
    Executes the complete Financial Reasoning pipeline.
    """

    def prepare(self) -> None:

        # --------------------------------------------------
        # Step 1 : Collect Assumptions
        # --------------------------------------------------

        print("\n[1/4] Collecting assumptions...")

        AssumptionsBuilder(
            assumptions_file=INTERNAL_ASSUMPTIONS,
            formula_registry_file=FORMULA_REGISTRY,
        ).build()

        AssumptionsInput(
            template_file=ASSUMPTIONS_TEMPLATE,
            internal_assumptions_file=INTERNAL_ASSUMPTIONS,
            output_file=ASSUMPTIONS_FILLED,
        ).collect()

        # --------------------------------------------------
        # Step 2 : Build Internal Formulas
        # --------------------------------------------------

        print("\n[2/4] Building internal formulas...")

        InternalFormulaBuilder(
            formula_registry_file=FORMULA_REGISTRY,
            output_file=INTERNAL_FORMULAS,
        ).build()

    def rebuild_formula_dependencies(self) -> None:
        """Regenerate every artifact derived from the current formula registry."""
        AssumptionsBuilder(
            assumptions_file=INTERNAL_ASSUMPTIONS,
            formula_registry_file=FORMULA_REGISTRY,
        ).build()
        InternalFormulaBuilder(
            formula_registry_file=FORMULA_REGISTRY,
            output_file=INTERNAL_FORMULAS,
        ).build()

    def calculate(self) -> None:

        # --------------------------------------------------
        # Step 3 : Evaluate Internal Formulas
        # --------------------------------------------------

        print("\n[3/4] Evaluating internal formulas...")

        InternalFormulaEvaluator(
            assumptions_file=ASSUMPTIONS_FILLED,
            formulas_file=INTERNAL_FORMULAS,
            output_file=INTERNAL_RESULTS,
        ).evaluate()

        # --------------------------------------------------
        # Step 4 : Evaluate Financial Statements
        # --------------------------------------------------

        print("\n[4/4] Evaluating financial statements...")

        FinancialStatementEvaluator(
            model_inputs_file=ASSUMPTIONS_FILLED,
            internal_results_file=INTERNAL_RESULTS,
            formulas_file=FINANCIAL_STATEMENT_FORMULAS,
            output_file=FINANCIAL_STATEMENT_RESULTS,
        ).evaluate()

        print("\nFinancial Reasoning completed successfully.")

    def run(self) -> None:

        print("=" * 70)
        print("FINANCIAL REASONING")
        print("=" * 70)

        self.prepare()
        self.calculate()


# ==========================================================
# MAIN
# ==========================================================

if __name__ == "__main__":
    FinancialReasoningPipeline().run()
