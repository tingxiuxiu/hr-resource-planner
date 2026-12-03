from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.schemas import AggregatesOut
from app.services import aggregates

router = APIRouter(prefix="/api/projects", tags=["aggregates"])


@router.get("/{project_id}/aggregates", response_model=AggregatesOut)
def get_aggregates(
    project_id: str,
    year: int | None = None,
    db: Session = Depends(get_db),
):
    return aggregates.compute(db, project_id, year or settings.year)
