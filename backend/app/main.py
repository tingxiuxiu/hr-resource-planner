from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db import Base, engine
from app.routers import admin, aggregates, jira, manpower, meta, org, projects
from app.seed import seed_demo


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    if settings.seed_demo_on_startup:
        seed_demo()
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (
    projects.router,
    jira.router,
    manpower.router,
    aggregates.router,
    org.router,
    meta.router,
    admin.router,
):
    app.include_router(r)


@app.get("/api/health")
def health():
    return {"ok": True, "app": settings.app_name}
