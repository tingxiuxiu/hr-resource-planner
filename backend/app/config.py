from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "HR Planner API"
    database_url: str = "postgresql+psycopg://hr_planner:hrpass@127.0.0.1:5432/hr_planner"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    year: int = 2026
    # 启动时若库为空则灌入 mock 数据（含四级层级 + 组织主数据）
    seed_demo_on_startup: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
