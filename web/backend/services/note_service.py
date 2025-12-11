"""
Service for managing notes.
"""

import os
from datetime import datetime
from typing import List, Optional
from pathlib import Path

from web.backend.models.schemas import Note, NoteSummary, NoteCreate, SearchResult


class NoteService:
    """Handle note file operations."""

    def __init__(self, notes_dir: str, vector_db_path: str):
        """
        Initialize note service.

        Args:
            notes_dir: Directory containing note files
            vector_db_path: Path to vector database
        """
        self.notes_dir = Path(notes_dir)
        self.vector_db_path = Path(vector_db_path)
        self.notes_dir.mkdir(parents=True, exist_ok=True)

    def list_notes(self) -> List[NoteSummary]:
        """
        List all notes with previews.

        Returns:
            List of NoteSummary objects
        """
        notes = []
        for filepath in self.notes_dir.glob("**/*.md"):
            try:
                content = filepath.read_text(encoding="utf-8")
                preview = content[:200].replace("\n", " ").strip()
                if len(content) > 200:
                    preview += "..."

                notes.append(NoteSummary(
                    filename=filepath.name,
                    filepath=str(filepath.relative_to(self.notes_dir)),
                    preview=preview,
                    modified_at=datetime.fromtimestamp(filepath.stat().st_mtime),
                ))
            except Exception:
                continue

        # Sort by modified time descending
        notes.sort(key=lambda x: x.modified_at, reverse=True)
        return notes

    def get_note(self, filename: str) -> Optional[Note]:
        """
        Get a note by filename.

        Args:
            filename: Note filename

        Returns:
            Note object or None
        """
        # Search for the file
        matches = list(self.notes_dir.glob(f"**/{filename}"))
        if not matches:
            return None

        filepath = matches[0]
        content = filepath.read_text(encoding="utf-8")

        return Note(
            filename=filepath.name,
            filepath=str(filepath.relative_to(self.notes_dir)),
            content=content,
            modified_at=datetime.fromtimestamp(filepath.stat().st_mtime),
        )

    def create_note(self, filename: str, content: str) -> Note:
        """
        Create a new note.

        Args:
            filename: Note filename
            content: Note content

        Returns:
            Created Note object
        """
        # Ensure .md extension
        if not filename.endswith(".md"):
            filename += ".md"

        filepath = self.notes_dir / filename
        if filepath.exists():
            raise ValueError(f"Note '{filename}' already exists")

        filepath.write_text(content, encoding="utf-8")

        return Note(
            filename=filename,
            filepath=filename,
            content=content,
            modified_at=datetime.now(),
        )

    def update_note(self, filename: str, content: str) -> Optional[Note]:
        """
        Update an existing note.

        Args:
            filename: Note filename
            content: New content

        Returns:
            Updated Note object or None
        """
        matches = list(self.notes_dir.glob(f"**/{filename}"))
        if not matches:
            return None

        filepath = matches[0]
        filepath.write_text(content, encoding="utf-8")

        return Note(
            filename=filepath.name,
            filepath=str(filepath.relative_to(self.notes_dir)),
            content=content,
            modified_at=datetime.now(),
        )

    def delete_note(self, filename: str) -> bool:
        """
        Delete a note.

        Args:
            filename: Note filename

        Returns:
            True if deleted, False if not found
        """
        matches = list(self.notes_dir.glob(f"**/{filename}"))
        if not matches:
            return False

        matches[0].unlink()
        return True

    def search_notes(self, query: str, top_k: int = 5) -> List[SearchResult]:
        """
        Search notes using vector similarity.

        Args:
            query: Search query
            top_k: Number of results

        Returns:
            List of SearchResult objects
        """
        # Import vector utils from the skill
        import sys
        skill_scripts = Path(__file__).parent.parent.parent.parent / "scripts"
        sys.path.insert(0, str(skill_scripts))

        try:
            from vector_utils import get_relevant_notes
            results = get_relevant_notes(
                query=query,
                db_path=str(self.vector_db_path),
                top_k=top_k
            )

            return [
                SearchResult(
                    filename=r.get("filename", ""),
                    filepath=r.get("filepath", ""),
                    content=r.get("content", ""),
                    chunk_type=r.get("chunk_type", ""),
                )
                for r in results
            ]
        except Exception as e:
            # If vector DB not initialized, return empty
            print(f"Vector search error: {e}")
            return []
        finally:
            sys.path.pop(0)

