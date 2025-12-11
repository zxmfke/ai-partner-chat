"""
AI Partner Chat - Web Backend

FastAPI application that provides:
- Chat interface via Claude CLI
- Note management
- Persona configuration
"""

import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from web.backend.routers import chat, notes, config
from web.backend.services.claude_service import ClaudeService
from web.backend.services.chat_history import ChatHistoryService
from web.backend.services.note_service import NoteService
from web.backend.services.persona_service import PersonaService

# Determine project root (parent of web directory)
BACKEND_DIR = Path(__file__).parent
WEB_DIR = BACKEND_DIR.parent
PROJECT_ROOT = WEB_DIR.parent

# Configuration paths
NOTES_DIR = PROJECT_ROOT / "notes"
CONFIG_DIR = PROJECT_ROOT / "config"
VECTOR_DB_DIR = PROJECT_ROOT / "vector_db"
CHAT_HISTORY_DIR = PROJECT_ROOT / "chat_history"
TEMPLATES_DIR = PROJECT_ROOT / "assets"

# Create FastAPI app
app = FastAPI(
    title="AI Partner Chat",
    description="个性化 AI 对话伙伴",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
claude_service = ClaudeService(project_root=str(PROJECT_ROOT))
chat_history_service = ChatHistoryService(storage_path=str(CHAT_HISTORY_DIR))
note_service = NoteService(notes_dir=str(NOTES_DIR), vector_db_path=str(VECTOR_DB_DIR))
persona_service = PersonaService(config_dir=str(CONFIG_DIR), templates_dir=str(TEMPLATES_DIR))

# Initialize router services
chat.init_services(claude=claude_service, history=chat_history_service)
notes.init_services(notes=note_service, claude=claude_service)
config.init_services(personas=persona_service)

# Include routers
app.include_router(chat.router)
app.include_router(notes.router)
app.include_router(config.router)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "AI Partner Chat",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "chat": "/api/chat",
            "notes": "/api/notes",
            "config": "/api/config",
        }
    }


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "claude_available": claude_service.check_claude_available(),
        "paths": {
            "project_root": str(PROJECT_ROOT),
            "notes_dir": str(NOTES_DIR),
            "config_dir": str(CONFIG_DIR),
            "vector_db": str(VECTOR_DB_DIR),
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

