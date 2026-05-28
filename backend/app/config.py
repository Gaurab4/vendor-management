from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    backend_cors_origins: str = "http://localhost:5173"
    database_url: str
    direct_url: str

    supabase_url: str
    supabase_service_role_key: str
    supabase_storage_bucket: str = "vendor-docs"

    google_client_id: str
    google_client_secret: str
    google_redirect_uri: str
    google_project_id: str = ""

    gemini_api_key: str
    gemini_model: str = "gemini-2.5-flash"
    gemini_requests_per_minute: int = 2
    gemini_max_retries: int = 4

    sync_lookback_days: int = 14
    sync_max_emails_per_run: int = 5
    low_confidence_threshold: float = 0.7


settings = Settings()
