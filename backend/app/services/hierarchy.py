"""层级（Epic→Capability→Feature→Story）服务。

需求变更：层级由 Jira 数据导入，前端不可创建/编辑/删除 epic~story。
因此 wbs_nodes 的写入**只有一条链路**：import_tree（Jira 导入）。
不暴露任何节点级 create/update/delete 路由，从数据层固化只读约束。
"""

from fastapi import HTTPException
from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.models import LEVEL_ORDER, WBS_LEVELS, WbsNode, Project, new_id
from app.schemas import ImportPayload, WbsTreeNode
from app.services.manpower import get_story_manpower, get_story_roster


def _validate(nodes: list, parent_level: str | None = None) -> None:
    for n in nodes:
        if n.level not in WBS_LEVELS:
            raise HTTPException(400, f"非法层级: {n.level}，允许: {WBS_LEVELS}")
        if parent_level is not None and LEVEL_ORDER[n.level] != LEVEL_ORDER[parent_level] + 1:
            raise HTTPException(400, f"非法父子层级: {parent_level} -> {n.level}")
        _validate(n.children, n.level)


def get_tree(db: Session, project_id: str) -> list[WbsTreeNode]:
    nodes = (
        db.query(WbsNode)
        .filter(WbsNode.project_id == project_id)
        .order_by(WbsNode.sort, WbsNode.id)
        .all()
    )
    children_map: dict[str | None, list[WbsNode]] = {}
    for n in nodes:
        children_map.setdefault(n.parent_id, []).append(n)

    def build(node: WbsNode) -> WbsTreeNode:
        kids = [build(c) for c in children_map.get(node.id, [])]
        manpower = get_story_manpower(db, node.id) if node.level == "story" else []
        people = get_story_roster(db, node.id) if node.level == "story" else []
        return WbsTreeNode(
            id=node.id,
            project_id=node.project_id,
            parent_id=node.parent_id,
            level=node.level,
            name=node.name,
            sort=node.sort,
            jira_key=node.jira_key,
            collapsed=node.collapsed,
            children=kids,
            manpower=manpower,
            people=people,
        )

    return [build(n) for n in children_map.get(None, [])]


def import_tree(db: Session, project_id: str, payload: ImportPayload) -> list[WbsNode]:
    """层级唯一写入入口：按 Jira key 合并，保留已匹配 Story 的人力排期。"""
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(404, "项目不存在")

    _validate(payload.nodes)

    existing = db.query(WbsNode).filter(WbsNode.project_id == project_id).all()
    by_key = {n.jira_key: n for n in existing if n.jira_key}
    matched_ids: set[str] = set()

    def process(nodes: list, parent_id: str | None) -> None:
        for i, n in enumerate(nodes):
            node = by_key.get(n.key) if n.key else None
            if node is not None:
                node.parent_id = parent_id
                node.name = n.name
                node.level = n.level
                node.sort = i
                node.jira_issue_type = n.issue_type
            else:
                node = WbsNode(
                    id=new_id(),
                    project_id=project_id,
                    parent_id=parent_id,
                    level=n.level,
                    name=n.name,
                    sort=i,
                    jira_key=n.key,
                    jira_issue_type=n.issue_type,
                    collapsed=False,
                )
                db.add(node)
            db.flush()
            matched_ids.add(node.id)
            process(n.children, node.id)

    process(payload.nodes, None)
    project.source = payload.source

    # 删除导入中未出现的节点（其人力条目级联删除）
    if matched_ids:
        db.query(WbsNode).filter(
            and_(WbsNode.project_id == project_id, WbsNode.id.notin_(matched_ids))
        ).delete(synchronize_session=False)
    else:
        db.query(WbsNode).filter(WbsNode.project_id == project_id).delete(
            synchronize_session=False
        )

    db.commit()
    db.refresh(project)
    return db.query(WbsNode).filter(WbsNode.project_id == project_id).all()
