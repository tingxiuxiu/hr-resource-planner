"""人-月聚合与超额判定（后端统一计算，保证多端一致）。"""

from sqlalchemy import distinct, func
from sqlalchemy.orm import Session

from app.models import ManpowerEntry, Person, WbsNode
from app.schemas import AggregatesOut, MonthOverItem
from app.utils import month_workdays


def _project_entries(db: Session, project_id: str):
    """限定在当前项目下的人力条目（join 到 story 节点）。"""
    return (
        db.query(ManpowerEntry)
        .join(WbsNode, ManpowerEntry.story_id == WbsNode.id)
        .filter(WbsNode.project_id == project_id)
    )


def compute(db: Session, project_id: str, year: int) -> AggregatesOut:
    wd = month_workdays(year)

    month_totals = [0.0] * 12
    for m, s in (
        db.query(ManpowerEntry.month, func.sum(ManpowerEntry.days))
        .join(WbsNode, ManpowerEntry.story_id == WbsNode.id)
        .filter(WbsNode.project_id == project_id)
        .group_by(ManpowerEntry.month)
        .all()
    ):
        month_totals[m - 1] = float(s)

    month_headcount = [0] * 12
    for m, c in (
        db.query(ManpowerEntry.month, func.count(distinct(ManpowerEntry.person_id)))
        .join(WbsNode, ManpowerEntry.story_id == WbsNode.id)
        .filter(WbsNode.project_id == project_id)
        .group_by(ManpowerEntry.month)
        .all()
    ):
        month_headcount[m - 1] = int(c)

    pm_rows = (
        db.query(ManpowerEntry.person_id, ManpowerEntry.month, func.sum(ManpowerEntry.days))
        .join(WbsNode, ManpowerEntry.story_id == WbsNode.id)
        .filter(WbsNode.project_id == project_id)
        .group_by(ManpowerEntry.person_id, ManpowerEntry.month)
        .all()
    )
    person_month: dict[str, float] = {}
    over_list: list[tuple[str, int, float]] = []
    for pid, m, s in pm_rows:
        total = float(s)
        person_month[f"{pid}:{m}"] = total
        if total > wd[m - 1]:
            over_list.append((pid, m, total))

    over_pids = list({pid for pid, _, _ in over_list})
    names: dict[str, str] = {}
    if over_pids:
        names = {p.id: p.name for p in db.query(Person).filter(Person.id.in_(over_pids)).all()}

    month_over: dict[int, list[MonthOverItem]] = {m: [] for m in range(1, 13)}
    for pid, m, total in over_list:
        cap = wd[m - 1]
        month_over[m].append(
            MonthOverItem(
                person_id=pid,
                name=names.get(pid, pid),
                total=total,
                workdays=cap,
                over=round(total - cap, 1),
            )
        )

    return AggregatesOut(
        month_workdays=wd,
        month_totals=month_totals,
        month_headcount=month_headcount,
        person_month=person_month,
        month_over=month_over,
    )
