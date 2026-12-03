from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas import DepartmentOut, PersonOut
from app.services import org

router = APIRouter(prefix="/api", tags=["org"])


@router.get("/departments", response_model=list[DepartmentOut])
def list_departments(db: Session = Depends(get_db)):
    return org.list_departments(db)


@router.get("/people/all", response_model=list[PersonOut])
def list_all_people(db: Session = Depends(get_db)):
    return org.list_all_people(db)


@router.get("/people")
def search_people(
    q: str | None = Query(default=None),
    dept_id: str | None = Query(default=None),
    limit: int = Query(default=150, ge=1, le=500),
    db: Session = Depends(get_db),
):
    items, total = org.search_people(db, q=q, dept_id=dept_id, limit=limit)
    return {"items": [PersonOut.model_validate(i).model_dump() for i in items], "total": total}
