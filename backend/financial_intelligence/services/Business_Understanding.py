from __future__ import annotations

import json

from document_model.structured_document import StructuredDocument

from financial_intelligence.llm import LLMClient
from financial_intelligence.models import BusinessKnowledge
from financial_intelligence.prompts import build_business_prompt
from financial_intelligence.utils import OUTPUT_DIR


# ============================================================
# OLLAMA OPTIONS : BUSINESS UNDERSTANDING
# ============================================================

BUSINESS_OPTIONS = {
    "temperature": 0.0,
    "seed": 19,

    # Large annual report
    "num_ctx": 24576,

    # Enough room for all parameter descriptions
    "num_predict": -1,

    # Conservative sampling
    "top_k": 40,
    "top_p": 0.9,
    "min_p": 0.00,

    # Mild repetition penalty
    "repeat_penalty": 1.1,
    "repeat_last_n": 64,
}

class BusinessUnderstandingService:

    def __init__(self):

        self.llm = LLMClient()

    # ============================================================
    # SAVE BUSINESS KNOWLEDGE
    # ============================================================

    def _save_output(
        self,
        knowledge: BusinessKnowledge,
    ) -> None:

        with open(
            OUTPUT_DIR / "business_knowledge.json",
            "w",
            encoding="utf-8",
        ) as f:

            json.dump(
                knowledge.model_dump(),
                f,
                indent=4,
                ensure_ascii=False,
            )

    # ============================================================
    # BUILD BUSINESS KNOWLEDGE
    # ============================================================

    def build(
        self,
        document: StructuredDocument,
    ) -> BusinessKnowledge:

        print("\n")
        print("=" * 120)
        print("BUSINESS UNDERSTANDING")
        print("=" * 120)

        markdown = document.to_markdown()

        if not markdown.strip():
            raise RuntimeError(
                "StructuredDocument is empty. Business Understanding cannot proceed."
            )

        print(
            f"\nStructuredDocument Length : {len(markdown):,} characters"
        )

        print("\nBuilding BusinessKnowledge prompt...")

        prompt = build_business_prompt(markdown)

        print("\nCalling LLM...")

        response = self.llm.generate(
            prompt=prompt,
            schema=BusinessKnowledge.model_json_schema(),
            think=False,
            options=BUSINESS_OPTIONS,
        )

        if not response.strip():
            raise RuntimeError(
                "LLM returned an empty response."
            )

        print("\nValidating BusinessKnowledge...")

        knowledge = BusinessKnowledge.model_validate_json(response)

        # ========================================================
        # VALIDATE EXTRACTED KNOWLEDGE
        # ========================================================

        if not knowledge.parameters:
            raise RuntimeError(
                "Business Understanding failed. "
                "No parameter knowledge was extracted."
            )

        print("\nSaving BusinessKnowledge...")

        self._save_output(knowledge)

        print("\nBusiness knowledge saved successfully.")

        return knowledge