from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Module(Base):
    __tablename__ = 'modules'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    university: Mapped[str | None] = mapped_column(String(180), nullable=True)
    assessment: Mapped[str | None] = mapped_column(String(180), nullable=True)
    weeks_total: Mapped[int] = mapped_column(Integer, default=12)
    weeks_completed: Mapped[int] = mapped_column(Integer, default=0)
    topics_csv: Mapped[str] = mapped_column(Text, default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    weeks: Mapped[list['ModuleWeek']] = relationship('ModuleWeek', back_populates='module', cascade='all, delete-orphan')
    uploads: Mapped[list['ModuleUpload']] = relationship('ModuleUpload', back_populates='module', cascade='all, delete-orphan')
    chat_sessions: Mapped[list['ChatSession']] = relationship('ChatSession', back_populates='module')


class ModuleWeek(Base):
    __tablename__ = 'module_weeks'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    module_id: Mapped[int] = mapped_column(ForeignKey('modules.id'), index=True)
    week_number: Mapped[int] = mapped_column(Integer, default=1)
    title: Mapped[str] = mapped_column(String(180), default='Week topic')
    status: Mapped[str] = mapped_column(String(40), default='Not started')
    topic: Mapped[str] = mapped_column(String(240), default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    module: Mapped['Module'] = relationship('Module', back_populates='weeks')


class ModuleUpload(Base):
    __tablename__ = 'module_uploads'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    module_id: Mapped[int] = mapped_column(ForeignKey('modules.id'), index=True)
    week_number: Mapped[int] = mapped_column(Integer, default=1)
    upload_type: Mapped[str] = mapped_column(String(40), default='reading')
    original_filename: Mapped[str] = mapped_column(String(255), default='unknown')
    saved_as: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    module: Mapped['Module'] = relationship('Module', back_populates='uploads')


class ChatMessage(Base):
    __tablename__ = 'chat_messages'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int | None] = mapped_column(ForeignKey('chat_sessions.id'), nullable=True, index=True)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ChatSession(Base):
    __tablename__ = 'chat_sessions'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    module_id: Mapped[int | None] = mapped_column(ForeignKey('modules.id'), nullable=True, index=True)
    title: Mapped[str] = mapped_column(String(120), default='New chat')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    module: Mapped[Module | None] = relationship('Module', back_populates='chat_sessions')
