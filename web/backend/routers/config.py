"""
Configuration API routes (personas).
"""

from fastapi import APIRouter, HTTPException

from web.backend.models.schemas import Persona, PersonaUpdate
from web.backend.services.persona_service import PersonaService

router = APIRouter(prefix="/api/config", tags=["config"])

# This will be injected by main.py
persona_service: PersonaService = None


def init_services(personas: PersonaService):
    """Initialize services for this router."""
    global persona_service
    persona_service = personas


@router.get("/personas/{persona_type}")
async def get_persona(persona_type: str) -> Persona:
    """
    Get a persona by type.

    Args:
        persona_type: "user" or "ai"
    """
    if persona_type not in ["user", "ai"]:
        raise HTTPException(status_code=400, detail="Invalid persona type")

    persona = persona_service.get_persona(persona_type)
    if not persona:
        raise HTTPException(status_code=404, detail="Persona not found")
    return persona


@router.put("/personas/{persona_type}")
async def update_persona(persona_type: str, update: PersonaUpdate) -> Persona:
    """
    Update a persona.

    Args:
        persona_type: "user" or "ai"
    """
    if persona_type not in ["user", "ai"]:
        raise HTTPException(status_code=400, detail="Invalid persona type")

    return persona_service.update_persona(persona_type, update.content)


@router.post("/personas/{persona_type}/reset")
async def reset_persona(persona_type: str) -> Persona:
    """
    Reset persona to template.

    Args:
        persona_type: "user" or "ai"
    """
    if persona_type not in ["user", "ai"]:
        raise HTTPException(status_code=400, detail="Invalid persona type")

    persona = persona_service.reset_to_template(persona_type)
    if not persona:
        raise HTTPException(status_code=404, detail="Template not found")
    return persona

