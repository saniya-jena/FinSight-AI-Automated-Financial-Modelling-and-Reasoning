from __future__ import annotations

import ollama

from financial_intelligence.utils import OUTPUT_DIR


class LLMClient:

    def __init__(
        self,
        model: str = "qwen3:8b",
    ):
        self.model = model

    # ============================================================
    # SAVE DEBUG FILES
    # ============================================================

    def _save_debug_files(
        self,
        prompt: str,
        response: str,
    ) -> None:

        with open(
            OUTPUT_DIR / "prompt.txt",
            "w",
            encoding="utf-8",
        ) as f:
            f.write(prompt)

        with open(
            OUTPUT_DIR / "raw_response.txt",
            "w",
            encoding="utf-8",
        ) as f:
            f.write(response)

    # ============================================================
    # CALL LLM
    # ============================================================

    def generate(
        self,
        prompt: str,
        schema: dict | None = None,
        think: bool = False,
        options: dict | None = None,
    ) -> str:

        print("\n")
        print("=" * 120)
        print("CALLING OLLAMA")
        print("=" * 120)
        print(f"Model     : {self.model}")
        print(f"Thinking  : {think}")

        if options is None:
            options = {
                "temperature": 0.0,
                "seed": 42,
                "num_ctx": 16384,
                "num_predict": -1,
                "top_k": 15,
                "top_p": 0.75,
                "min_p": 0.08,
                "repeat_penalty": 1.25,
                "repeat_last_n": -1,
            }

        response = ollama.chat(
            model=self.model,
            messages=[
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            stream=False,
            think=think,
            format=schema,
            options=options,
        )

        response_text = response.message.content

        print("\n")
        print("=" * 120)
        print("MODEL RESPONSE")
        print("=" * 120)
        print(response_text)

        self._save_debug_files(
            prompt,
            response_text,
        )

        print("\n")

        if not response_text.strip():
            raise RuntimeError(
                "LLM returned an empty response."
            )

        return response_text