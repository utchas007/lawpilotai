from datetime import datetime

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import ChatMessage, ChatSession
from app.schemas import (
    ChatMessageIn,
    ChatMessageOut,
    ChatReplyOut,
    ChatSessionCreate,
    ChatSessionMessagesOut,
    ChatSessionOut,
)

router = APIRouter(prefix='/chat', tags=['chat'])


def _mock_reply(prompt: str) -> str:
    return (
        "I can help with that. Here is a quick legal-study breakdown: "
        "1) Issue, 2) Rule with authority, 3) Application to facts, 4) Conclusion. "
        f"Your prompt was: {prompt[:180]}"
    )


async def _openrouter_reply(prompt: str) -> str:
    settings = get_settings()
    if not settings.openrouter_api_key:
        return _mock_reply(prompt)

    headers = {
        'Authorization': f'Bearer {settings.openrouter_api_key}',
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'LawPilot AI',
    }
    payload = {
        'model': settings.openrouter_model,
        'messages': [
            {
                'role': 'system',
                'content': 'You are a legal study assistant. Be concise, source-first, and structured.',
            },
            {'role': 'user', 'content': prompt},
        ],
        'temperature': 0.3,
    }

    try:
        async with httpx.AsyncClient(timeout=45) as client:
            res = await client.post('https://openrouter.ai/api/v1/chat/completions', json=payload, headers=headers)
            res.raise_for_status()
            data = res.json()
            return data['choices'][0]['message']['content'].strip()
    except Exception:
        return _mock_reply(prompt)


def _session_out(s: ChatSession) -> ChatSessionOut:
    updated = s.updated_at.isoformat() if isinstance(s.updated_at, datetime) else None
    return ChatSessionOut(id=s.id, title=s.title, module_id=s.module_id, updated_at=updated)


@router.get('/sessions', response_model=list[ChatSessionOut])
def list_sessions(module_id: int | None = Query(default=None), db: Session = Depends(get_db)) -> list[ChatSessionOut]:
    query = db.query(ChatSession)
    if module_id is not None:
        query = query.filter(ChatSession.module_id == module_id)
    sessions = query.order_by(ChatSession.updated_at.desc(), ChatSession.id.desc()).all()
    return [_session_out(s) for s in sessions]


@router.post('/sessions', response_model=ChatSessionOut)
def create_session(payload: ChatSessionCreate, db: Session = Depends(get_db)) -> ChatSessionOut:
    s = ChatSession(title=(payload.title or 'New chat')[:120], module_id=payload.module_id)
    db.add(s)
    db.commit()
    db.refresh(s)

    welcome = ChatMessage(session_id=s.id, role='assistant', content='Hi, I am your LawPilot AI assistant. Ask me about cases, module topics, or weekly revision.')
    db.add(welcome)
    db.commit()
    return _session_out(s)


@router.delete('/sessions/{session_id}')
def delete_session(session_id: int, db: Session = Depends(get_db)) -> dict[str, str]:
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')

    db.query(ChatMessage).filter(ChatMessage.session_id == session_id).delete()
    db.delete(session)
    db.commit()
    return {'status': 'deleted'}


@router.get('/sessions/{session_id}/messages', response_model=ChatSessionMessagesOut)
def get_session_messages(session_id: int, db: Session = Depends(get_db)) -> ChatSessionMessagesOut:
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')

    messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.id.asc()).all()
    return ChatSessionMessagesOut(
        session=_session_out(session),
        messages=[ChatMessageOut(id=m.id, role=m.role, content=m.content) for m in messages],
    )


@router.post('/sessions/{session_id}/messages', response_model=ChatReplyOut)
async def send_session_message(session_id: int, payload: ChatMessageIn, db: Session = Depends(get_db)) -> ChatReplyOut:
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')

    text = payload.content.strip()
    db.add(ChatMessage(session_id=session_id, role='user', content=text))

    if session.title == 'New chat':
        session.title = text[:120]

    reply = await _openrouter_reply(text)
    db.add(ChatMessage(session_id=session_id, role='assistant', content=reply))
    session.updated_at = datetime.utcnow()
    db.commit()

    return ChatReplyOut(reply=reply)


@router.post('', response_model=ChatReplyOut)
async def send_chat(payload: ChatMessageIn, db: Session = Depends(get_db)) -> ChatReplyOut:
    # Backward compatibility endpoint
    session = db.query(ChatSession).order_by(ChatSession.updated_at.desc(), ChatSession.id.desc()).first()
    if not session:
        session = ChatSession(title='New chat')
        db.add(session)
        db.commit()
        db.refresh(session)

    return await send_session_message(session.id, payload, db)
