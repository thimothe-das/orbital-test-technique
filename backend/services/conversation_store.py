import json
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pydantic import TypeAdapter
from pydantic_ai.messages import ModelMessage

_message_ta = TypeAdapter(list[ModelMessage])


class ConversationStore:
    def __init__(self, db_path: str = "data/conversations.db"):
        self._db_path = db_path
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _get_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        return conn

    def _init_db(self):
        with self._get_conn() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS conversations (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL DEFAULT 'New conversation',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    agent_messages TEXT NOT NULL DEFAULT '[]',
                    display_messages TEXT NOT NULL DEFAULT '[]'
                )
            """)
            conn.execute("""
                CREATE INDEX IF NOT EXISTS idx_conversations_updated_at
                ON conversations(updated_at DESC)
            """)

    def create_conversation(self, title: str = "New conversation") -> dict:
        conv_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        with self._get_conn() as conn:
            conn.execute(
                "INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
                (conv_id, title, now, now),
            )
        return {"id": conv_id, "title": title, "created_at": now, "updated_at": now}

    def list_conversations(self) -> list[dict]:
        with self._get_conn() as conn:
            rows = conn.execute(
                "SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC"
            ).fetchall()
        return [dict(r) for r in rows]

    def get_conversation(self, conv_id: str) -> dict | None:
        with self._get_conn() as conn:
            row = conn.execute(
                "SELECT id, title, created_at, updated_at, display_messages FROM conversations WHERE id = ?",
                (conv_id,),
            ).fetchone()
        if not row:
            return None
        result = dict(row)
        result["display_messages"] = json.loads(result["display_messages"])
        return result

    def get_agent_history(self, conv_id: str) -> list[ModelMessage]:
        with self._get_conn() as conn:
            row = conn.execute(
                "SELECT agent_messages FROM conversations WHERE id = ?", (conv_id,)
            ).fetchone()
        if not row or not row["agent_messages"]:
            return []
        return _message_ta.validate_json(row["agent_messages"])

    def save_messages(
        self,
        conv_id: str,
        agent_messages: list[ModelMessage],
        display_messages: list[dict[str, Any]],
    ):
        now = datetime.now(timezone.utc).isoformat()
        agent_json = _message_ta.dump_json(agent_messages).decode()
        display_json = json.dumps(display_messages, default=str)
        with self._get_conn() as conn:
            conn.execute(
                "UPDATE conversations SET agent_messages = ?, display_messages = ?, updated_at = ? WHERE id = ?",
                (agent_json, display_json, now, conv_id),
            )

    def update_title(self, conv_id: str, title: str):
        now = datetime.now(timezone.utc).isoformat()
        with self._get_conn() as conn:
            conn.execute(
                "UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?",
                (title, now, conv_id),
            )

    def delete_conversation(self, conv_id: str):
        with self._get_conn() as conn:
            conn.execute("DELETE FROM conversations WHERE id = ?", (conv_id,))
