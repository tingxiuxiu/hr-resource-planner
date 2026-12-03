"""人力条目（可编辑）服务：Story 下的人-月-人天。对应矩阵的单元格。"""

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import ManpowerEntry, WbsNode, new_id
from app.schemas import ManpowerBatchUpsert, ManpowerEntryOut


def get_story_manpower(db: Session, story_id: str) -> list[ManpowerEntryOut]:
    rows = db.query(ManpowerEntry).filter(ManpowerEntry.story_id == story_id).all()
    return [ManpowerEntryOut.model_validate(r) for r in rows]


def get_story_roster(db: Session, story_id: str) -> list[str]:
    rows = (
        db.query(ManpowerEntry.person_id)
        .filter(ManpowerEntry.story_id == story_id)
        .distinct()
        .all()
    )
    return [r[0] for r in rows]


def batch_upsert(db: Session, story_id: str, payload: ManpowerBatchUpsert) -> list[ManpowerEntryOut]:
    story = db.get(WbsNode, story_id)
    if story is None or story.level != "story":
        raise HTTPException(400, "目标节点不是 Story，无法编制人力")

    for cell in payload.cells:
        existing = (
            db.query(ManpowerEntry)
            .filter_by(story_id=story_id, person_id=cell.person_id, month=cell.month)
            .first()
        )
        if cell.days is None:
            # 空值 => 删除该单元格
            if existing is not None:
                db.delete(existing)
        else:
            d = float(cell.days)
            if existing is not None:
                existing.days = d
            else:
                db.add(
                    ManpowerEntry(
                        id=new_id(),
                        story_id=story_id,
                        person_id=cell.person_id,
                        month=cell.month,
                        days=d,
                    )
                )
    db.commit()
    return get_story_manpower(db, story_id)
