"""
Service for managing chat history.
"""

import json
import os
from datetime import datetime
from typing import List, Optional
from pathlib import Path
import uuid

from web.backend.models.schemas import ChatMessage, Conversation, ConversationSummary


class ChatHistoryService:
    """Handle chat history storage and retrieval."""

    def __init__(self, storage_path: str):
        """
        Initialize chat history service.

        Args:
            storage_path: Directory to store chat history files
        """
        self.storage_path = Path(storage_path)
        self.storage_path.mkdir(parents=True, exist_ok=True)

    def _get_conversation_file(self, conversation_id: str) -> Path:
        """Get path to conversation file."""
        return self.storage_path / f"{conversation_id}.json"

    def _load_conversation(self, conversation_id: str) -> Optional[dict]:
        """Load conversation from file."""
        filepath = self._get_conversation_file(conversation_id)
        if not filepath.exists():
            return None
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)

    def _save_conversation(self, conversation: dict) -> None:
        """Save conversation to file."""
        filepath = self._get_conversation_file(conversation["id"])
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(conversation, f, ensure_ascii=False, indent=2, default=str)

    def create_conversation(self, title: Optional[str] = None) -> Conversation:
        """
        Create a new conversation.

        Args:
            title: Optional title for the conversation

        Returns:
            New Conversation object
        """
        now = datetime.now()
        conversation = {
            "id": str(uuid.uuid4()),
            "title": title or f"对话 {now.strftime('%Y-%m-%d %H:%M')}",
            "messages": [],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat(),
        }
        self._save_conversation(conversation)
        return Conversation(**{
            **conversation,
            "created_at": now,
            "updated_at": now,
            "messages": []
        })

    def get_conversation(self, conversation_id: str) -> Optional[Conversation]:
        """
        Get a conversation by ID.

        Args:
            conversation_id: Conversation ID

        Returns:
            Conversation object or None
        """
        data = self._load_conversation(conversation_id)
        if not data:
            return None
        return Conversation(
            id=data["id"],
            title=data["title"],
            messages=[
                ChatMessage(
                    role=m["role"],
                    content=m["content"],
                    timestamp=datetime.fromisoformat(m["timestamp"])
                )
                for m in data["messages"]
            ],
            created_at=datetime.fromisoformat(data["created_at"]),
            updated_at=datetime.fromisoformat(data["updated_at"]),
        )

    def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str
    ) -> ChatMessage:
        """
        Add a message to a conversation.

        Args:
            conversation_id: Conversation ID
            role: Message role ("user" or "assistant")
            content: Message content

        Returns:
            The created ChatMessage
        """
        data = self._load_conversation(conversation_id)
        if not data:
            raise ValueError(f"Conversation {conversation_id} not found")

        now = datetime.now()
        message = {
            "role": role,
            "content": content,
            "timestamp": now.isoformat(),
        }
        data["messages"].append(message)
        data["updated_at"] = now.isoformat()

        # Update title based on first user message
        if len(data["messages"]) == 1 and role == "user":
            data["title"] = content[:50] + ("..." if len(content) > 50 else "")

        self._save_conversation(data)
        return ChatMessage(role=role, content=content, timestamp=now)

    def list_conversations(self) -> List[ConversationSummary]:
        """
        List all conversations.

        Returns:
            List of ConversationSummary objects
        """
        summaries = []
        for filepath in self.storage_path.glob("*.json"):
            try:
                with open(filepath, "r", encoding="utf-8") as f:
                    data = json.load(f)
                summaries.append(ConversationSummary(
                    id=data["id"],
                    title=data["title"],
                    message_count=len(data["messages"]),
                    created_at=datetime.fromisoformat(data["created_at"]),
                    updated_at=datetime.fromisoformat(data["updated_at"]),
                ))
            except (json.JSONDecodeError, KeyError):
                continue

        # Sort by updated_at descending
        summaries.sort(key=lambda x: x.updated_at, reverse=True)
        return summaries

    def delete_conversation(self, conversation_id: str) -> bool:
        """
        Delete a conversation.

        Args:
            conversation_id: Conversation ID

        Returns:
            True if deleted, False if not found
        """
        filepath = self._get_conversation_file(conversation_id)
        if filepath.exists():
            filepath.unlink()
            return True
        return False

    def clear_all(self) -> int:
        """
        Delete all conversations.

        Returns:
            Number of conversations deleted
        """
        count = 0
        for filepath in self.storage_path.glob("*.json"):
            filepath.unlink()
            count += 1
        return count

