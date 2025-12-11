"""
Chat API routes.
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from typing import List
import json

from web.backend.models.schemas import (
    ChatRequest,
    Conversation,
    ConversationSummary,
    ChatMessage
)
from web.backend.services.claude_service import ClaudeService
from web.backend.services.chat_history import ChatHistoryService

router = APIRouter(prefix="/api/chat", tags=["chat"])

# These will be injected by main.py
claude_service: ClaudeService = None
chat_history_service: ChatHistoryService = None


def init_services(claude: ClaudeService, history: ChatHistoryService):
    """Initialize services for this router."""
    global claude_service, chat_history_service
    claude_service = claude
    chat_history_service = history


@router.post("/conversations")
async def create_conversation() -> Conversation:
    """Create a new conversation."""
    return chat_history_service.create_conversation()


@router.get("/conversations")
async def list_conversations() -> List[ConversationSummary]:
    """List all conversations."""
    return chat_history_service.list_conversations()


@router.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str) -> Conversation:
    """Get a conversation by ID."""
    conversation = chat_history_service.get_conversation(conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """Delete a conversation."""
    if not chat_history_service.delete_conversation(conversation_id):
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"status": "deleted"}


@router.post("/conversations/{conversation_id}/messages")
async def send_message(conversation_id: str, request: ChatRequest):
    """
    Send a message and get streaming response.
    """
    # Verify conversation exists
    conversation = chat_history_service.get_conversation(conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # Save user message
    chat_history_service.add_message(
        conversation_id=conversation_id,
        role="user",
        content=request.message
    )

    async def generate():
        """Generate streaming response."""
        full_response = []

        async for chunk in claude_service.chat(request.message):
            full_response.append(chunk)
            # Send chunk as SSE
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"

        # Save assistant response
        assistant_content = "".join(full_response)
        chat_history_service.add_message(
            conversation_id=conversation_id,
            role="assistant",
            content=assistant_content
        )

        # Send completion signal
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )


@router.get("/status")
async def get_status():
    """Check if Claude CLI is available."""
    available = claude_service.check_claude_available()
    return {
        "claude_available": available,
        "message": "Claude CLI is ready" if available else "Claude CLI not found"
    }

