"""
Service for interacting with Claude Code CLI.
"""

import asyncio
import subprocess
import os
from typing import AsyncGenerator, Optional
from pathlib import Path


class ClaudeService:
    """Handle interactions with Claude Code CLI."""

    def __init__(self, project_root: str):
        """
        Initialize Claude service.

        Args:
            project_root: Root directory of the project (where SKILL.md is located)
        """
        self.project_root = Path(project_root).resolve()
        self.skill_prefix = "遵循 ai-partner-chat 对话\n\n"

    async def chat(
        self,
        message: str,
        include_skill_prefix: bool = True
    ) -> AsyncGenerator[str, None]:
        """
        Send a message to Claude Code CLI and stream the response.

        Args:
            message: User's message
            include_skill_prefix: Whether to include the skill activation prefix

        Yields:
            Chunks of the response text
        """
        # Construct the full prompt
        prompt = f"{self.skill_prefix}{message}" if include_skill_prefix else message

        # Create subprocess
        process = await asyncio.create_subprocess_exec(
            "claude",
            "-p", prompt,
            "--no-input",
            cwd=str(self.project_root),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )

        # Stream stdout
        if process.stdout:
            while True:
                chunk = await process.stdout.read(100)
                if not chunk:
                    break
                yield chunk.decode("utf-8", errors="replace")

        # Wait for process to complete
        await process.wait()

        # Check for errors
        if process.returncode != 0 and process.stderr:
            error = await process.stderr.read()
            error_msg = error.decode("utf-8", errors="replace")
            if error_msg.strip():
                yield f"\n\n[Error: {error_msg}]"

    async def execute_command(self, command: str) -> str:
        """
        Execute a command through Claude Code CLI.

        Args:
            command: Command to execute (e.g., "请更新向量数据库")

        Returns:
            Full response text
        """
        full_response = []
        async for chunk in self.chat(command, include_skill_prefix=True):
            full_response.append(chunk)
        return "".join(full_response)

    async def reindex_notes(self) -> AsyncGenerator[str, None]:
        """
        Trigger note reindexing through Claude Code.

        Yields:
            Progress updates
        """
        command = "请重新初始化向量数据库，索引 notes 目录下的所有笔记"
        async for chunk in self.chat(command, include_skill_prefix=True):
            yield chunk

    async def index_new_note(self, filename: str) -> AsyncGenerator[str, None]:
        """
        Index a specific new note.

        Args:
            filename: Name of the new note file

        Yields:
            Progress updates
        """
        command = f"我刚刚在 notes 里添加了新笔记 {filename}，请更新向量数据库"
        async for chunk in self.chat(command, include_skill_prefix=True):
            yield chunk

    def check_claude_available(self) -> bool:
        """Check if claude CLI is available."""
        try:
            result = subprocess.run(
                ["claude", "--version"],
                capture_output=True,
                timeout=5
            )
            return result.returncode == 0
        except (subprocess.TimeoutExpired, FileNotFoundError):
            return False

