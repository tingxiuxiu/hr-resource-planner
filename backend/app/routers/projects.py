from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Project, WbsNode, new_id
from app.schemas import ProjectCreate, ProjectOut, WbsTreeNode
from app.services import hierarchy

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.get("", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)):
    return db.query(Project).order_by(Project.created_at).all()


@router.post("", response_model=ProjectOut)
def create_project(body: ProjectCreate, db: Session = Depends(get_db)):
    p = Project(id=new_id(), name=body.name.strip(), source="empty")
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


@router.delete("/{project_id}")
def delete_project(project_id: str, db: Session = Depends(get_db)):
    p = db.get(Project, project_id)
    if p is None:
        raise HTTPException(404, "项目不存在")
    if db.query(Project).count() <= 1:
        raise HTTPException(400, "至少保留一个项目")
    db.delete(p)
    db.commit()
    return {"ok": True}


@router.get("/{project_id}/tree", response_model=list[WbsTreeNode])
def get_project_tree(project_id: str, db: Session = Depends(get_db)):
    if db.get(Project, project_id) is None:
        raise HTTPException(404, "项目不存在")
    return hierarchy.get_tree(db, project_id)


@router.get("/{project_id}/stats")
def get_project_stats(project_id: str, db: Session = Depends(get_db)):
    """顶部统计卡片数据。"""
    if db.get(Project, project_id) is None:
        raise HTTPException(404, "项目不存在")
    from app.models import ManpowerEntry
    from sqlalchemy import distinct, func

    story_count = (
        db.query(WbsNode)
        .filter(WbsNode.project_id == project_id, WbsNode.level == "story")
        .count()
    )
    entry_count = (
        db.query(ManpowerEntry)
        .join(WbsNode, ManpowerEntry.story_id == WbsNode.id)
        .filter(WbsNode.project_id == project_id)
        .count()
    )
    total_days = (
        db.query(func.coalesce(func.sum(ManpowerEntry.days), 0))
        .join(WbsNode, ManpowerEntry.story_id == WbsNode.id)
        .filter(WbsNode.project_id == project_id)
        .scalar()
    )
    people_count = (
        db.query(func.count(distinct(ManpowerEntry.person_id)))
        .join(WbsNode, ManpowerEntry.story_id == WbsNode.id)
        .filter(WbsNode.project_id == project_id)
        .scalar()
    )
    return {
        "story_count": story_count,
        "manpower_count": entry_count,
        "total_days": float(total_days or 0),
        "people_count": int(people_count or 0),
    }
