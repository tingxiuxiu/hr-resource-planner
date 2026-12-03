from fastapi import APIRouter

from app.config import settings
from app.models import WBS_LEVELS
from app.schemas import MetaOut
from app.utils import month_workdays

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/meta", response_model=MetaOut)
def get_meta():
    return MetaOut(
        year=settings.year,
        month_workdays=month_workdays(settings.year),
        wbs_levels=list(WBS_LEVELS),
    )
