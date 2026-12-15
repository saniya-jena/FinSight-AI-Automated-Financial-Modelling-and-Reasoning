"""
FastAPI Application Entrypoint.

Provides FastAPI app instance, CORS middleware, global exception handlers,
and router registration for the Financial Intelligence API.
"""

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.routes import router as api_router
from api.schemas import ErrorResponse
from config import config

app = FastAPI(
    title="Finance Engine API",
    description=(
        "Backend API service for parsing corporate annual reports, "
        "managing assumptions, editing financial formulas, and calculating "
        "three-statement financial outputs."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# CORS Middleware configured strictly for local development frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Global unhandled exception handler ensuring user-friendly formatting without raw stack traces.
    """
    error_msg = str(exc)
    # Sanitize stack traces or internal details
    if "Connection refused" in error_msg or "11434" in error_msg:
        user_message = "LLM service (Ollama) is unavailable or unreachable on local machine."
    elif "Docling" in error_msg or "PDF" in error_msg:
        user_message = "Document parser failed to parse the uploaded PDF file."
    elif "eval" in error_msg or "formula" in error_msg.lower():
        user_message = "Calculator engine encountered an error evaluating financial formulas."
    else:
        user_message = "An unexpected server error occurred during processing."

    error_body = ErrorResponse(
        status="error",
        message=user_message,
        details={"info": error_msg[:200]},
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=jsonable_encoder(error_body),
    )


# Register API routes with /api prefix
app.include_router(api_router, prefix="/api", tags=["Financial Intelligence"])


@app.get("/", tags=["Health"])
def root_health_check():
    """
    Root endpoint verifying service status.
    """
    return {
        "status": "ok",
        "service": "Financial Intelligence API",
        "documentation": "/docs",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host=config.HOST, port=config.PORT, reload=True)

