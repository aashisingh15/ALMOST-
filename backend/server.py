from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from engine import AlmostEngine


# =========================================================
# APP
# =========================================================

app = FastAPI(
    title="ALMOST API",
    description="Intelligent Failure Search Engine",
    version="2.0.0",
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

    target_url: str

    input_data: dict = Field(
        default_factory=dict
    )

    timing_ms: int = Field(
        default=20,
        ge=0,
    )

    execution_order: list[str] = Field(
        default_factory=lambda: [
            "CHECK",
            "PURCHASE",
        ]
    )

    load: int = Field(
        default=2,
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
        "version": "2.0.0",
        "message": "Intelligent Failure Search Engine API",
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
        target_url=request.target_url,
    )

    return {
        "status": "completed",
        "result": result,
    }


# =========================================================
# RUN SERVER
# =========================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000,
    )