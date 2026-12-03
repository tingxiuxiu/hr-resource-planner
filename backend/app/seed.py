"""启动时灌入 mock 数据：组织主数据 + 示例项目四级树 + 演示人力。"""

from sqlalchemy.orm import Session

from app.db import Base, SessionLocal, engine
from app.models import Department, ManpowerEntry, Person, Position, Project, WbsNode
from app.schemas import ImportPayload
from app.services import hierarchy
from app import mock_data


def seed_org(db: Session) -> None:
    if db.query(Person).count() > 0:
        return
    depts, positions, people = mock_data.generate_org()
    db.add_all([Department(id=d[0], name=d[1], sort=d[2]) for d in depts])
    db.flush()  # 先落部门，满足岗位外键
    db.add_all(
        [Position(id=p[0], department_id=p[1], name=p[2], sort=p[3]) for p in positions]
    )
    db.flush()  # 再落岗位，满足人员外键
    db.add_all(
        [Person(id=p[0], name=p[1], department_id=p[2], position_id=p[3]) for p in people]
    )
    db.commit()


def seed_demo_project(db: Session) -> None:
    if db.query(Project).count() > 0:
        return
    p = Project(id="p_demo", name="智慧零售平台", source="jira-mock")
    db.add(p)
    db.flush()
    payload = ImportPayload(source="jira-mock", nodes=mock_data.mock_import_nodes())
    hierarchy.import_tree(db, p.id, payload)

    stories = {
        n.jira_key: n
        for n in db.query(WbsNode).filter(WbsNode.project_id == p.id).all()
        if n.jira_key
    }
    for skey, pid, month, days in mock_data.MOCK_MANPOWER:
        story = stories.get(skey)
        if story is not None:
            db.add(
                ManpowerEntry(story_id=story.id, person_id=pid, month=month, days=days)
            )
    db.commit()


def seed_demo(force: bool = False) -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if force:
            # 清空业务数据后重灌（保留组织主数据，避免重复生成 4500 人）
            db.query(Project).delete()
            db.query(WbsNode).delete()
            db.query(ManpowerEntry).delete()
            db.commit()
        seed_org(db)
        seed_demo_project(db)
    finally:
        db.close()
