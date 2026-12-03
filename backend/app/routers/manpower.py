from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas import ManpowerBatchUpsert, ManpowerEntryOut
from app.services import manpower

router = APIRouter(prefix="/api/stories", tags=["manpower"])


@router.get("/{story_id}/manpower", response_model=list[ManpowerEntryOut])
def get_manpower(story_id: str, db: Session = Depends(get_db)):
    return manpower.get_story_manpower(db, story_id)


@router.get("/{story_id}/roster", response_model=list[str])
def get_roster(story_id: str, db: Session = Depends(get_db)):
    return manpower.get_story_roster(db, story_id)


@router.put("/{story_id}/manpower", response_model=list[ManpowerEntryOut])
def upsert_manpower(story_id: str, body: ManpowerBatchUpsert, db: Session = Depends(get_db)):
    """批量写入该 Story 的人力矩阵单元格（空值删除）。"""
    return manpower.batch_upsert(db, story_id, body)
