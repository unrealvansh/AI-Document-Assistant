from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import time
import logging
import os
from dotenv import load_dotenv

from .routers import auth, documents, ai_operations
from ..ai_controls.permit_client import permit_client

# SECURITY NOTE:
# API keys (OpenAI/Groq) and Permit.io tokens must remain backend-only.
# The frontend has no direct access to AI services.
load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="AI Document Assistant",
    description="An AI-powered document assistant with robust authorization controls using Permit.io",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],                                      
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(ai_operations.router)

# Mount frontend directory
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()

    response = await call_next(request)

    process_time = time.time() - start_time

    logger.info(
        f"Request {request.method} {request.url.path} completed in {process_time:.4f}s "
        f"with status code {response.status_code}"
    )
    
    return response


@app.get("/api/health")
async def health_check():
    """
    Health check endpoint for monitoring.
    """
    return {
        "status": "healthy",
        "permit_client": permit_client.permit is not None
    } 