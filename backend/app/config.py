from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Azure AD / Microsoft Graph API settings
    azure_tenant_id: str = ""
    azure_client_id: str = ""
    azure_client_secret: str = ""

    # Graph API scope
    graph_api_scope: str = "https://graph.microsoft.com/.default"
    graph_api_base_url: str = "https://graph.microsoft.com/v1.0"

    # Application settings
    app_name: str = "Meeting Room Usage Analyzer"
    debug: bool = False

    # Cache settings (in seconds)
    cache_ttl: int = 300  # 5 minutes

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
