from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from engine import AlmostEngine


# =========================================================
# APP
# =========================================================

app = FastAPI(
    title="ALMOST API",
    description="Failure-space exploration engine",
    version="1.0.0",
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# ENGINE
# =========================================================

engine = AlmostEngine()


# =========================================================
# REQUEST MODEL
# =========================================================

class SearchRequest(BaseModel):

    input_data: dict = Field(
        default={"inventory": 1}
    )

    timing_ms: int = Field(
        default=20,
        ge=0,
    )

    execution_order: list[str] = Field(
        default=["CHECK", "PURCHASE"]
    )

    load: int = Field(
        default=1,
        ge=1,
    )


# =========================================================
# ROOT
# =========================================================

@app.get("/")
def root():

    return {
        "name": "ALMOST",
        "status": "online",
        "message": "ALMOST Failure Search Engine API",
    }


# =========================================================
# HEALTH
# =========================================================

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "engine": "ready",
    }


# =========================================================
# SEARCH
# =========================================================

@app.post("/api/search")
def search(request: SearchRequest):

    result = engine.search(
        base_input=request.input_data,
        timing_ms=request.timing_ms,
        execution_order=request.execution_order,
        load=request.load,
    )

    return {
        "status": "completed",
        "result": result,
    }