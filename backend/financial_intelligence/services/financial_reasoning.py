from __future__ import annotations

from financial_intelligence.llm import LLMClient
from financial_intelligence.models import (
    ParameterKnowledge,
    ParameterResult,
)
import financial_intelligence.prompts


# ============================================================
# OLLAMA OPTIONS : FINANCIAL REASONING
# ============================================================

FORMULA_OPTIONS = {
    "temperature": 0.0,
    "seed": 42,

    # ParameterKnowledge is small
    "num_ctx": 24576,

    # Formula JSON is short
    "num_predict": -1,

    # Highly deterministic
    "top_k": 10,
    "top_p": 0.5,
    "min_p": 0.05,

    # Strong repetition control
    "repeat_penalty": 1.30,
    "repeat_last_n": 256,
}


class FinancialReasoningService:

    def __init__(self):

        self.llm = LLMClient()

    # ============================================================
    # GENERATE FORMULA
    # ============================================================

    def generate(
        self,
        parameter: ParameterKnowledge,
    ) -> ParameterResult | None:

        print("\n")
        print("=" * 120)
        print(f"FINANCIAL REASONING : {parameter.parameter}")
        print("=" * 120)

        print("\nBuilding Formula Generation prompt...")

        prompt = financial_intelligence.prompts.build_formula_prompt(
            parameter
        )

        print("\nCalling LLM...")

        response = self.llm.generate(
            prompt=prompt,
            schema=ParameterResult.model_json_schema(),
            think=True,
            options=FORMULA_OPTIONS,
        )

        if not response.strip():
            print(f"Skipping '{parameter.parameter}': LLM returned an empty response.")
            return None

        print("\nValidating ParameterResult...")

        try:
            result = ParameterResult.model_validate_json(response)
        except Exception as exc:
            print(f"Skipping '{parameter.parameter}': invalid LLM formula payload ({exc}).")
            return None

        # ========================================================
        # VALIDATE GENERATED RESULT
        # ========================================================

        # Ensure the model returned the correct parameter
        if result.parameter != parameter.parameter:
            raise RuntimeError(
                f"Expected parameter '{parameter.parameter}', "
                f"but model returned '{result.parameter}'."
            )

        # Ensure a formula was generated
        # A malformed LLM result must not abort the remaining parameters.
        # Empty strings inside variables_used are treated the same as no variables.
        result.variables_used = [
            variable.strip()
            for variable in result.variables_used
            if isinstance(variable, str) and variable.strip()
        ]
        if not result.formula.strip() or not result.variables_used:
            print(
                f"Skipping '{parameter.parameter}': formula or variables_used is empty."
            )
            return None

        print(
            f"\nFormula generated successfully for '{parameter.parameter}'."
        )

        return result
