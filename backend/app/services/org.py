"""组织主数据（部门/岗位/人员）查询，供前端可搜索人员选择器。"""

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models import Department, Person, Position
from app.schemas import DepartmentOut, PersonOut, PositionOut


def list_departments(db: Session) -> list[DepartmentOut]:
    depts = db.query(Department).order_by(Department.sort, Department.name).all()
    out: list[DepartmentOut] = []
    for d in depts:
        positions = (
            db.query(Position)
            .filter(Position.department_id == d.id)
            .order_by(Position.sort, Position.name)
            .all()
        )
        out.append(
            DepartmentOut(
                id=d.id,
                name=d.name,
                positions=[PositionOut(id=p.id, name=p.name, department_id=p.department_id) for p in positions],
            )
        )
    return out


def list_all_people(db: Session) -> list[PersonOut]:
    """全量人员（含部门/岗位名），供前端构建 personMap 与本地搜索索引。"""
    rows = (
        db.query(Person, Department.name, Position.name)
        .join(Department, Person.department_id == Department.id)
        .join(Position, Person.position_id == Position.id)
        .order_by(Person.id)
        .all()
    )
    return [
        PersonOut(
            id=p.id,
            name=p.name,
            department_id=p.department_id,
            department_name=dn,
            position_id=p.position_id,
            position_name=pn,
        )
        for p, dn, pn in rows
    ]


def search_people(
    db: Session, q: str | None = None, dept_id: str | None = None, limit: int = 150
) -> tuple[list[PersonOut], int]:
    query = (
        db.query(Person, Department.name, Position.name)
        .join(Department, Person.department_id == Department.id)
        .join(Position, Person.position_id == Position.id)
    )
    if dept_id:
        query = query.filter(Person.department_id == dept_id)
    if q:
        tokens = [t for t in q.lower().split() if t]
        for t in tokens:
            like = f"%{t}%"
            query = query.filter(
                or_(
                    func.lower(Person.name).like(like),
                    func.lower(Department.name).like(like),
                    func.lower(Position.name).like(like),
                    func.lower(Person.id).like(like),
                )
            )
    total = query.count()
    rows = query.order_by(Person.id).limit(limit).all()
    items = [
        PersonOut(
            id=p.id,
            name=p.name,
            department_id=p.department_id,
            department_name=dn,
            position_id=p.position_id,
            position_name=pn,
        )
        for p, dn, pn in rows
    ]
    return items, total
