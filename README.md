<<<<<<< HEAD
# FinSight AI

FinSight AI is a local, AI-assisted financial modelling platform. It turns an annual-report PDF into structured financial intelligence, editable model inputs and formulas, and deterministic financial-statement outputs. The design separates semantic interpretation from calculation: a local LLM discovers company-specific financial relationships, while a Python reasoning engine evaluates formulas deterministically for transparent, reproducible results.

## What it does

- Accepts a PDF annual report and creates an isolated project workspace.
- Parses sections, paragraphs, and tables with Docling into a structured document model.
- Uses a local Qwen model through Ollama to derive business knowledge and a formula registry.
- Identifies permanent and company-specific assumptions required by generated formulas.
- Lets users review and edit assumptions and formulas before recalculation.
- Resolves formula dependencies deterministically and stores an auditable calculation trace.
- Presents Income Statement, Balance Sheet, Cash Flow, and Tax Schedule values, with Excel export.

## Architecture and workflow

```text
PDF annual report
  -> FastAPI project workspace
  -> Docling parser + structured document model
  -> Ollama/Qwen business understanding + formula registry
  -> assumption and internal-formula builders
  -> deterministic financial reasoning evaluators
  -> project JSON artifacts + FastAPI API
  -> React/Vite projects, assumptions, formulas, and financials pages
```

The LLM is used for contextual financial understanding and formula generation. It is not used to calculate final values. Formula evaluation is performed by the deterministic reasoning engine so identical inputs produce identical results.

## Project structure

```text
src/                              React frontend
  components/                     Reusable interface components
  pages/                          Projects, Assumptions, Formula Editor, Financials
  lib/                            API client, browser storage, mapping, Excel export
  styles/                         Application styles
backend/
  api/                            FastAPI routes and Pydantic schemas
  parser/                         Docling conversion and document construction
  document_model/                 Section, paragraph, table, document models
  financial_intelligence/         LLM client, prompts, models, extraction pipeline
    services/                     Business understanding and identifier normalization
  financial_reasoning/            Deterministic dependency and evaluation engine
    builders/                     Assumption and internal-formula generation
    evaluators/                   Internal and statement formula evaluation
    inputs/                       Permanent assumptions and statement formulas
    outputs/                      Generated reasoning artifacts
  projects/                       Per-project uploads and calculated artifacts
  app.py                          FastAPI application
  config.py                       Local runtime configuration
  run_project_calculation.py      Project-scoped calculation bridge
```

`backend/projects/` and the generated `outputs/` directories are runtime data. Keep them when preserving project history and generated artifacts.

## Requirements

- Python 3.10 or later
- Node.js 18 or later
- Ollama running locally
- A locally available Ollama model; the application default is `qwen3:8b`

## Setup

From the repository root:

```powershell
python -m pip install -r backend\requirements.txt
npm install
ollama pull qwen3:8b
```

Start Ollama if it is not already running:

```powershell
ollama serve
```

Optional environment settings can be placed in `.env`:

```env
VITE_API_URL="http://localhost:8000"
OLLAMA_HOST="http://localhost:11434"
OLLAMA_MODEL="qwen3:8b"
```

`VITE_API_URL` may be omitted during development; Vite proxies `/api` requests to the local FastAPI server.

## Run locally

Use two terminals from the project root.

Backend:

```powershell
uvicorn app:app --app-dir backend --host 0.0.0.0 --port 8000 --reload
```

Frontend:

```powershell
npm run dev
```

Open `http://localhost:5173`. Backend API documentation is available at `http://localhost:8000/docs`; health is available at `http://localhost:8000/api/health`.

## User workflow

1. Create a project and upload a PDF annual report (maximum 25 MB).
2. Wait for parsing, financial intelligence extraction, and formula generation.
3. Review and save permanent and internal assumptions.
4. Review or edit business and financial formulas.
5. Recalculate to regenerate dependent values and the financial-statement output.
6. Review financials and export them to Excel when needed.

## API surface

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Verify backend availability |
| `POST` | `/api/analyze` | Upload and analyse a PDF report |
| `GET`, `POST` | `/api/assumptions` | Read or save project assumptions |
| `GET`, `POST` | `/api/formula-editor` | Read or update formulas |
| `POST` | `/api/calculate` | Recalculate a project model |
| `GET` | `/api/financials` | Retrieve calculated financials |
| `DELETE` | `/api/projects/{project_id}` | Delete a project workspace |

## Validation commands

```powershell
npm run lint
npm run build
python -c "import sys; sys.path.insert(0, 'backend'); from fastapi.testclient import TestClient; from app import app; print(TestClient(app).get('/api/health').json())"
```

The standalone deterministic reasoning script requires complete source assumptions for its formula registry:

```powershell
python backend\test_financial_reasoning.py
```
=======
# FinSight-AI-Automated-Financial-Modelling-and-Reasoning
FinSight AI is an intelligent financial modelling platform that converts company annual reports into structured financial statements using locally hosted LLMs and deterministic reasoning. It automates financial intelligence extraction, formula generation, assumption management, dependency resolution, and scenario analysis for financial modelling.
>>>>>>> 25daab68196a06659651d313c4b3530a171c0353
