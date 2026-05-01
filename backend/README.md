# LawPilot Backend (Python FastAPI)

## Quick Start

1. Create a virtual env and install deps

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

2. Configure env

```powershell
copy .env.example .env
```

3. Run API

```powershell
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## Endpoints

- `GET /health`
- `GET /modules`
- `GET /modules/{module_id}`
- `POST /modules`
- `GET /modules/{module_id}/weeks`
- `POST /modules/weeks`
- `POST /chat`
- `GET /chat/sessions?module_id=<id>`
- `POST /chat/sessions`
- `GET /chat/sessions/{session_id}/messages`
- `POST /chat/sessions/{session_id}/messages`
- `POST /uploads`
- `POST /uploads/module`
- `GET /uploads/module/{module_id}`
- `POST /billing/checkout`

## OpenRouter

Set in `backend/.env`:

- `OPENROUTER_API_KEY=...`
- `OPENROUTER_MODEL=openai/gpt-4o-mini`

If no API key is set, `/chat` returns a structured fallback reply.
