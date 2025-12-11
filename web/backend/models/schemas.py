"""
Pydantic schemas for API request/response models.
"""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# Chat schemas
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    timestamp: datetime


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None


class Conversation(BaseModel):
    id: str
    title: str
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ConversationSummary(BaseModel):
    id: str
    title: str
    message_count: int
    created_at: datetime
    updated_at: datetime


# Note schemas
class NoteCreate(BaseModel):
    filename: str
    content: str


class NoteUpdate(BaseModel):
    content: str


class Note(BaseModel):
    filename: str
    filepath: str
    content: str
    modified_at: datetime


class NoteSummary(BaseModel):
    filename: str
    filepath: str
    preview: str
    modified_at: datetime


class SearchRequest(BaseModel):
    query: str
    top_k: int = 5


class SearchResult(BaseModel):
    filename: str
    filepath: str
    content: str
    chunk_type: str
    score: Optional[float] = None


# Persona schemas
class PersonaUpdate(BaseModel):
    content: str


class Persona(BaseModel):
    type: str  # "user" or "ai"
    content: str
    modified_at: datetime

