
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database import Base, engine
from app import models
from app.routes import tasks


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="TaskFlow API",
    description="Task management REST API",
    version="1.0.0",
    lifespan=lifespan
)


app.include_router(tasks.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "TaskFlow API"
    }


@app.get("/")
def root():
    return {
        "message": "Welcome to TaskFlow API",
        "docs": "/docs"
    }
