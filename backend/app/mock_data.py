"""Mock 数据：组织主数据（30 部门 × 15 岗位 × 10 人 = 4500）+ 四级示例树。

姓名生成算法与原单文件版保持一致（同一种子），保证演示数据连续。
当前为「先 mock 数据」阶段；后续接入 Jira 时，只需替换 mock_import_nodes 的来源。
"""

DEPT_NAMES = [
    "研发部", "产品部", "设计部", "测试部", "运维部", "数据部", "算法部", "安全部",
    "前端技术部", "后端技术部", "客户端部", "基础架构部", "平台技术部", "业务研发部",
    "用户运营部", "市场部", "销售部", "人力资源部", "财务部", "行政部", "法务部",
    "采购部", "项目管理部", "客户成功部", "质量保障部", "商业化部", "国际化部",
    "增长部", "风控部", "战略部",
]
# 取前 15 个岗位（每部门 15 岗）
POSITION_POOL = [
    "工程师", "高级工程师", "资深工程师", "技术专家", "架构师", "经理", "高级经理",
    "总监", "产品经理", "高级产品经理", "设计师", "高级设计师", "测试工程师",
    "运维工程师", "数据工程师", "数据分析师", "算法工程师", "安全工程师", "专员", "主管",
][:15]
SURNAMES = "赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章"
GIVEN = "伟芳娜敏静丽强磊军洋勇艳杰娟涛明超秀兰霞平刚桂英文华建国建军国强春梅燕玲桂英慧琳佳欣怡睿思远嘉懿子轩浩然雨泽"

MASK32 = 0xFFFFFFFF


def _imul(a: int, b: int) -> int:
    return (a * b) & MASK32


def mulberry32(seed: int):
    a = seed & MASK32
    while True:
        a = (a + 0x6D2B79F5) & MASK32
        t1 = a ^ (a >> 15)
        t = _imul(t1, (1 | a))
        t2 = t ^ (t >> 7)
        t = ((t + _imul(t2, (61 | t))) & MASK32) ^ t
        t = t ^ (t >> 14)
        yield (t & MASK32) / 4294967296.0


def generate_org():
    """返回 (departments, positions, people)，元素为元组。"""
    rng = mulberry32(20261203)
    used = set()
    departments = []
    positions = []
    people = []
    pid = 1
    for di, dname in enumerate(DEPT_NAMES):
        dept_id = f"dept{di}"
        departments.append((dept_id, dname, di))
        for pi, pname in enumerate(POSITION_POOL):
            pos_id = f"{dept_id}_pos{pi}"
            positions.append((pos_id, dept_id, pname, pi))
            for _ in range(10):
                for _guard in range(300):
                    s = SURNAMES[int(next(rng) * len(SURNAMES))]
                    glen = 1 + int(next(rng) * 2)
                    g = "".join(GIVEN[int(next(rng) * len(GIVEN))] for _ in range(glen))
                    name = s + g
                    if name not in used:
                        break
                used.add(name)
                people.append((f"p{pid:05d}", name, dept_id, pos_id))
                pid += 1
    return departments, positions, people


def mock_import_nodes() -> list[dict]:
    """固定四级示例树（Epic→Capability→Feature→Story）。"""
    return [
        {
            "key": "DEMO-E1", "name": "会员中台", "level": "epic", "issue_type": "Epic",
            "children": [
                {
                    "key": "DEMO-C1", "name": "账号与认证", "level": "capability", "issue_type": "Capability",
                    "children": [
                        {
                            "key": "DEMO-F1", "name": "统一登录", "level": "feature", "issue_type": "Feature",
                            "children": [
                                {"key": "DEMO-S1", "name": "手机号验证码登录", "level": "story", "issue_type": "Story"},
                                {"key": "DEMO-S2", "name": "第三方账号登录", "level": "story", "issue_type": "Story"},
                            ],
                        },
                        {
                            "key": "DEMO-F2", "name": "权限管理", "level": "feature", "issue_type": "Feature",
                            "children": [
                                {"key": "DEMO-S3", "name": "角色权限配置", "level": "story", "issue_type": "Story"},
                            ],
                        },
                    ],
                },
                {
                    "key": "DEMO-C2", "name": "会员体系", "level": "capability", "issue_type": "Capability",
                    "children": [
                        {
                            "key": "DEMO-F3", "name": "会员等级", "level": "feature", "issue_type": "Feature",
                            "children": [
                                {"key": "DEMO-S4", "name": "等级成长值计算", "level": "story", "issue_type": "Story"},
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "key": "DEMO-E2", "name": "数据中台", "level": "epic", "issue_type": "Epic",
            "children": [
                {
                    "key": "DEMO-C3", "name": "数据采集", "level": "capability", "issue_type": "Capability",
                    "children": [
                        {
                            "key": "DEMO-F4", "name": "埋点 SDK", "level": "feature", "issue_type": "Feature",
                            "children": [
                                {"key": "DEMO-S5", "name": "前端埋点上报", "level": "story", "issue_type": "Story"},
                            ],
                        },
                    ],
                },
            ],
        },
    ]


# (story_key, person_id, month, days) —— 含一条超额演示：p00004 一月 25 天 > 22 工作日
MOCK_MANPOWER = [
    ("DEMO-S1", "p00001", 1, 12),
    ("DEMO-S1", "p00002", 2, 8),
    ("DEMO-S1", "p00003", 3, 15),
    ("DEMO-S1", "p00004", 1, 25),  # 超额
    ("DEMO-S1", "p00005", 6, 10),
    ("DEMO-S2", "p00006", 1, 6),
    ("DEMO-S4", "p00007", 4, 20),
]
