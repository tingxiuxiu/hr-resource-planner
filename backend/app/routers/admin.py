from fastapi import APIRouter

from app.seed import seed_demo

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.post("/reseed-demo")
def reseed_demo():
    """清空业务数据并重新灌入 mock 示例（保留组织主数据）。"""
    seed_demo(force=True)
    return {"ok": True}
