from __future__ import annotations
from financial_intelligence.services.identifier_normalizer import (
    IdentifierNormalizer,
)
import json

from document_model.structured_document import StructuredDocument

from financial_intelligence.models import (
    FormulaRegistry,
    PipelineArtifacts,
)
from financial_intelligence.services.Business_Understanding import (
    BusinessUnderstandingService,
)
from financial_intelligence.services.financial_reasoning import (
    FinancialReasoningService,
)
from financial_intelligence.utils import OUTPUT_DIR

from financial_reasoning.utils.normalizer import (
    normalize_formula_registry,
)

class FinancialIntelligencePipeline:

    def __init__(self):

        self.business_understanding = (
            BusinessUnderstandingService()
        )
        self.identifier_normalizer = (
            IdentifierNormalizer()
        )
        self.financial_reasoning = (
            FinancialReasoningService()
        )

    # ============================================================
    # SAVE FORMULA REGISTRY
    # ============================================================

    def _save_formula_registry(
        self,
        registry: FormulaRegistry,
    ) -> None:

        with open(
            OUTPUT_DIR / "formula_registry.json",
            "w",
            encoding="utf-8",
        ) as f:

            json.dump(
                registry.model_dump(),
                f,
                indent=4,
                ensure_ascii=False,
            )

    # ============================================================
    # RUN PIPELINE
    # ============================================================

    def run(
        self,
        document: StructuredDocument,
    ) -> PipelineArtifacts:

        print("\n")
        print("=" * 120)
        print("FINANCIAL INTELLIGENCE PIPELINE")
        print("=" * 120)

        try:

            # ====================================================
            # STAGE 1
            # ====================================================

            print("\nStage 1 : Business Understanding")

            business_knowledge = (
                self.business_understanding.build(
                    document
                )
            )

            print("\n✓ Business Understanding completed.")

            # ====================================================
            # STAGE 2
            # ====================================================

            print("\nStage 2 : Parameter Chunking")

            parameter_results = []

            total_parameters = len(
                business_knowledge.parameters
            )

            for index, parameter in enumerate(
                business_knowledge.parameters,
                start=1,
            ):

                print(
                    f"\nProcessing Parameter {index}/{total_parameters} : "
                    f"{parameter.parameter}"
                )

                result = (
                    self.financial_reasoning.generate(
                        parameter
                    )
                )

                if result is not None:
                    parameter_results.append(result)

            print("\n✓ Parameter Chunking completed.")

            # ====================================================
            # STAGE 3
            # ====================================================

            print("\nStage 3 : Formula Registry Construction")

            formula_registry = FormulaRegistry(
                parameters=parameter_results
            )

            formula_registry = (
                self.identifier_normalizer.normalize_registry(
                    formula_registry
                )
            )

            self._save_formula_registry(
                formula_registry
            )

            self._save_formula_registry(
                formula_registry
            )

            print("\n✓ Formula Registry saved.")

        except Exception as e:

            print("\n")
            print("=" * 120)
            print("PIPELINE TERMINATED")
            print("=" * 120)

            print(f"\nReason : {e}")

            raise

        artifacts = PipelineArtifacts(
            business_knowledge=business_knowledge,
            formula_registry=formula_registry,
        )

        print("\n")
        print("=" * 120)
        print("PIPELINE COMPLETED")
        print("=" * 120)

        return artifacts
