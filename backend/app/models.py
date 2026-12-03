import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

# 固定四级层级（需求变更：层级由 Jira 导入，前端不可创建 epic~story）
WBS_LEVELS = ("epic", "capability", "feature", "story")
# 层级深度顺序，用于父子合法性校验
LEVEL_ORDER = {lvl: i for i, lvl in enumerate(WBS_LEVELS)}


def new_id() -> str:
    return uuid.uuid4().hex[:12]


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    source: Mapped[str] = mapped_column(String(32), nullable=False, default="jira-mock")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    nodes: Mapped[list["WbsNode"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )


class WbsNode(Base):
    """四级需求分解节点。只读业务字段，仅能通过 Jira 导入链路写入（见 services.hierarchy）。"""

    __tablename__ = "wbs_nodes"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    parent_id: Mapped[str | None] = mapped_column(
        ForeignKey("wbs_nodes.id", ondelete="CASCADE"), nullable=True
    )
    level: Mapped[str] = mapped_column(String(16), nullable=False)  # epic/capability/feature/story
    name: Mapped[str] = mapped_column(String(256), nullable=False)
    sort: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    jira_key: Mapped[str | None] = mapped_column(String(64), nullable=True)
    jira_issue_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    collapsed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    project: Mapped[Project] = relationship(back_populates="nodes")
    parent: Mapped["WbsNode | None"] = relationship(
        back_populates="children", remote_side="WbsNode.id"
    )
    children: Mapped[list["WbsNode"]] = relationship(
        back_populates="parent", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("ix_wbs_project", "project_id"),
        Index("ix_wbs_parent", "parent_id"),
        Index("ix_wbs_level", "level"),
    )


class Department(Base):
    __tablename__ = "departments"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    sort: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    positions: Mapped[list["Position"]] = relationship(
        back_populates="department", cascade="all, delete-orphan"
    )


class Position(Base):
    __tablename__ = "positions"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    department_id: Mapped[str] = mapped_column(
        ForeignKey("departments.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    sort: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    department: Mapped[Department] = relationship(back_populates="positions")


class Person(Base):
    __tablename__ = "people"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    department_id: Mapped[str] = mapped_column(
        ForeignKey("departments.id", ondelete="CASCADE"), nullable=False
    )
    position_id: Mapped[str] = mapped_column(
        ForeignKey("positions.id", ondelete="CASCADE"), nullable=False
    )

    __table_args__ = (Index("ix_people_dept", "department_id"),)


class ManpowerEntry(Base):
    """一条人力投入：某 Story 下某人某月投入的人天数。矩阵的一个单元格。"""

    __tablename__ = "manpower_entries"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    story_id: Mapped[str] = mapped_column(
        ForeignKey("wbs_nodes.id", ondelete="CASCADE"), nullable=False
    )
    person_id: Mapped[str] = mapped_column(
        ForeignKey("people.id", ondelete="CASCADE"), nullable=False
    )
    month: Mapped[int] = mapped_column(SmallInteger, nullable=False)  # 1..12
    days: Mapped[float] = mapped_column(Numeric(5, 1), nullable=False, default=0)

    __table_args__ = (
        UniqueConstraint("story_id", "person_id", "month", name="uq_story_person_month"),
        Index("ix_mp_story", "story_id"),
        Index("ix_mp_person_month", "person_id", "month"),
    )
