from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', extra='ignore')

    app_name: str = Field(default='LawPilot API', alias='APP_NAME')
    app_env: str = Field(default='development', alias='APP_ENV')
    frontend_origin: str = Field(default='http://localhost:5173', alias='FRONTEND_ORIGIN')
    database_url: str = Field(default='sqlite:///./lawpilot.db', alias='DATABASE_URL')

    openrouter_api_key: str | None = Field(default=None, alias='OPENROUTER_API_KEY')
    openrouter_model: str = Field(default='openai/gpt-4o-mini', alias='OPENROUTER_MODEL')
    stripe_test_publishable_key: str | None = Field(default=None, alias='STRIPE_TEST_PUBLISHABLE_KEY')
    stripe_test_secret_key: str | None = Field(default=None, alias='STRIPE_TEST_SECRET_KEY')
    stripe_live_secret_key: str | None = Field(default=None, alias='STRIPE_LIVE_SECRET_KEY')
    stripe_success_url: str = Field(default='http://localhost:5173/billing/success', alias='STRIPE_SUCCESS_URL')
    stripe_cancel_url: str = Field(default='http://localhost:5173/billing/cancel', alias='STRIPE_CANCEL_URL')


@lru_cache
def get_settings() -> Settings:
    return Settings()
