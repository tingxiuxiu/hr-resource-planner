from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# ---------- 组织主数据 ----------
class PersonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    department_id: str
    department_name: str = ""
    position_id: str
    position_name: str = ""


class PositionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    department_id: str


class DepartmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    positions: list[PositionOut] = []


# ---------- 项目与层级 ----------
class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    source: str
    created_at: datetime | None = None


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=128)


class ManpowerEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    story_id: str
    person_id: str
    month: int
    days: float


class WbsTreeNode(BaseModel):
    """嵌套层级节点；story 节点额外携带其人力条目与人员名册（由条目推导）。"""

    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    parent_id: str | None = None
    level: str
    name: str
    sort: int = 0
    jira_key: str | None = None
    collapsed: bool = False
    children: list["WbsTreeNode"] = []
    # 仅 story 有意义，其它层级恒为空数组（读端可稳定依赖）
    manpower: list[ManpowerEntryOut] = []
    people: list[str] = []


# ---------- Jira 导入（层级唯一写入入口） ----------
class ImportNode(BaseModel):
    key: str | None = None
    name: str
    level: str  # epic / capability / feature / story
    issue_type: str | None = None
    children: list["ImportNode"] = []


class ImportPayload(BaseModel):
    source: str = "jira-mock"
    nodes: list[ImportNode]


# ---------- 人力（可编辑） ----------
class ManpowerCell(BaseModel):
    person_id: str
    month: int = Field(ge=1, le=12)
    days: float | None = None  # None / 空 => 删除该单元格


class ManpowerBatchUpsert(BaseModel):
    cells: list[ManpowerCell]


# ---------- 聚合 ----------
class MonthOverItem(BaseModel):
    person_id: str
    name: str
    total: float
    workdays: int
    over: float


class AggregatesOut(BaseModel):
    month_workdays: list[int]            # 12 个月工作日
    month_totals: list[float]            # 每月已安排人天
    month_headcount: list[int]           # 每月参与人数
    person_month: dict[str, float]       # "personId:month" -> 累计工天
    month_over: dict[int, list[MonthOverItem]]  # 当月超额人员明细


# ---------- 元信息 ----------
class MetaOut(BaseModel):
    year: int
    month_workdays: list[int]
    wbs_levels: list[str]


WbsTreeNode.model_rebuild()
ImportNode.model_rebuild()
