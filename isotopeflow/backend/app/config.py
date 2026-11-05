"""
Application configuration loaded from environment variables.
Uses pydantic-settings so every field is validated at startup.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Database
    database_url: str = "postgresql://isotopeflow:changeme@localhost:5432/isotopeflow"

    # JWT
    secret_key: str = "dev-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # Environment
    env: str = "development"
    project_name: str = "IsotopeFlow"
    version: str = "0.1.0"

    @property
    def is_production(self) -> bool:
        return self.env == "production"


settings = Settings()
