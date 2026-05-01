from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import get_settings
from app.database import Base, engine
from app.routers import billing, chat, health, modules, uploads

settings = get_settings()

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


@app.on_event('startup')
def startup() -> None:
    Base.metadata.create_all(bind=engine)
    # Lightweight SQLite-safe migration for existing local DB files.
    if settings.database_url.startswith('sqlite'):
        with engine.begin() as conn:
            cols = [row[1] for row in conn.execute(text("PRAGMA table_info('chat_sessions')")).fetchall()]
            if 'module_id' not in cols:
                conn.execute(text('ALTER TABLE chat_sessions ADD COLUMN module_id INTEGER'))


app.include_router(health.router)
app.include_router(modules.router)
app.include_router(chat.router)
app.include_router(uploads.router)
app.include_router(billing.router)
