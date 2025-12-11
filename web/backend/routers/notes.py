"""
Notes API routes.
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from typing import List
import json

from web.backend.models.schemas import (
    Note,
    NoteSummary,
    NoteCreate,
    NoteUpdate,
    SearchRequest,
    SearchResult
)
from web.backend.services.note_service import NoteService
from web.backend.services.claude_service import ClaudeService

router = APIRouter(prefix="/api/notes", tags=["notes"])

# These will be injected by main.py
note_service: NoteService = None
claude_service: ClaudeService = None


def init_services(notes: NoteService, claude: ClaudeService):
    """Initialize services for this router."""
    global note_service, claude_service
    note_service = notes
    claude_service = claude


@router.get("")
async def list_notes() -> List[NoteSummary]:
    """List all notes."""
    return note_service.list_notes()


@router.get("/{filename}")
async def get_note(filename: str) -> Note:
    """Get a note by filename."""
    note = note_service.get_note(filename)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note


@router.post("")
async def create_note(note: NoteCreate) -> Note:
    """Create a new note."""
    try:
        return note_service.create_note(note.filename, note.content)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{filename}")
async def update_note(filename: str, note: NoteUpdate) -> Note:
    """Update an existing note."""
    updated = note_service.update_note(filename, note.content)
    if not updated:
        raise HTTPException(status_code=404, detail="Note not found")
    return updated


@router.delete("/{filename}")
async def delete_note(filename: str):
    """Delete a note."""
    if not note_service.delete_note(filename):
        raise HTTPException(status_code=404, detail="Note not found")
    return {"status": "deleted"}


@router.post("/search")
async def search_notes(request: SearchRequest) -> List[SearchResult]:
    """Search notes using vector similarity."""
    return note_service.search_notes(request.query, request.top_k)


@router.post("/reindex")
async def reindex_notes():
    """
    Trigger full reindex of notes via Claude CLI.
    Returns streaming progress updates.
    """
    async def generate():
        async for chunk in claude_service.reindex_notes():
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )


@router.post("/{filename}/index")
async def index_note(filename: str):
    """
    Index a specific note via Claude CLI.
    Returns streaming progress updates.
    """
    # Verify note exists
    note = note_service.get_note(filename)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    async def generate():
        async for chunk in claude_service.index_new_note(filename):
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )

