from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas import ImportPayload, WbsTreeNode
from app.services import hierarchy

router = APIRouter(prefix="/api/projects", tags=["jira-import"])


@router.post("/{project_id}/import", response_model=list[WbsTreeNode])
def import_jira_tree(project_id: str, payload: ImportPayload, db: Session = Depends(get_db)):
    """层级唯一写入入口：导入（mock 或 Jira 适配后的）四级树。返回最新嵌套树。"""
    hierarchy.import_tree(db, project_id, payload)
    return hierarchy.get_tree(db, project_id)
