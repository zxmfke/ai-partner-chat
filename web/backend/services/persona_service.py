"""
Service for managing persona configurations.
"""

from datetime import datetime
from typing import Optional
from pathlib import Path

from web.backend.models.schemas import Persona


class PersonaService:
    """Handle persona file operations."""

    def __init__(self, config_dir: str, templates_dir: str):
        """
        Initialize persona service.

        Args:
            config_dir: Directory containing persona config files
            templates_dir: Directory containing persona templates
        """
        self.config_dir = Path(config_dir)
        self.templates_dir = Path(templates_dir)
        self.config_dir.mkdir(parents=True, exist_ok=True)

    def _get_persona_path(self, persona_type: str) -> Path:
        """Get path to persona file."""
        filename = f"{persona_type}-persona.md"
        return self.config_dir / filename

    def _get_template_path(self, persona_type: str) -> Path:
        """Get path to persona template."""
        filename = f"{persona_type}-persona-template.md"
        return self.templates_dir / filename

    def get_persona(self, persona_type: str) -> Optional[Persona]:
        """
        Get a persona by type.

        Args:
            persona_type: "user" or "ai"

        Returns:
            Persona object or None
        """
        filepath = self._get_persona_path(persona_type)

        # If persona doesn't exist, try to create from template
        if not filepath.exists():
            template_path = self._get_template_path(persona_type)
            if template_path.exists():
                content = template_path.read_text(encoding="utf-8")
                filepath.write_text(content, encoding="utf-8")
            else:
                return None

        content = filepath.read_text(encoding="utf-8")
        return Persona(
            type=persona_type,
            content=content,
            modified_at=datetime.fromtimestamp(filepath.stat().st_mtime),
        )

    def update_persona(self, persona_type: str, content: str) -> Persona:
        """
        Update a persona.

        Args:
            persona_type: "user" or "ai"
            content: New content

        Returns:
            Updated Persona object
        """
        filepath = self._get_persona_path(persona_type)
        filepath.write_text(content, encoding="utf-8")

        return Persona(
            type=persona_type,
            content=content,
            modified_at=datetime.now(),
        )

    def reset_to_template(self, persona_type: str) -> Optional[Persona]:
        """
        Reset persona to template.

        Args:
            persona_type: "user" or "ai"

        Returns:
            Reset Persona object or None if template not found
        """
        template_path = self._get_template_path(persona_type)
        if not template_path.exists():
            return None

        content = template_path.read_text(encoding="utf-8")
        return self.update_persona(persona_type, content)

