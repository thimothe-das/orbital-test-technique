import asyncio
import json
import time
import uuid
from collections.abc import AsyncIterator
from datetime import datetime, timezone

import pandas as pd

from agent.agent import create_agent
from agent.context import AgentContext
from backend.services.conversation_store import ConversationStore
from shared.parsing import parse_thinking


def format_sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, default=str)}\n\n"


async def stream_agent_response(
    question: str,
    conversation_id: str,
    datasets: dict[str, pd.DataFrame],
    dataset_info: str,
    conversation_store: ConversationStore,
) -> AsyncIterator[str]:
    queue: asyncio.Queue = asyncio.Queue(maxsize=100)
    context = AgentContext(
        datasets=datasets,
        dataset_info=dataset_info,
        event_queue=queue,
    )

    agent = create_agent(dataset_info)
    message_history = await asyncio.to_thread(
        conversation_store.get_agent_history, conversation_id
    )

    # Load existing display messages to append to
    conv_data = await asyncio.to_thread(
        conversation_store.get_conversation, conversation_id
    )
    existing_display_messages: list[dict] = (
        conv_data.get("display_messages", []) if conv_data else []
    )
    is_first_message = len(existing_display_messages) == 0

    # Build display messages for this turn
    now = datetime.now(timezone.utc).isoformat()

    user_display_msg = {
        "id": str(uuid.uuid4()),
        "role": "user",
        "content": question,
        "thinking": "",
        "toolCalls": [],
        "visualizations": [],
        "tables": [],
        "isStreaming": False,
        "timestamp": now,
    }

    assistant_display_msg = {
        "id": str(uuid.uuid4()),
        "role": "assistant",
        "content": "",
        "thinking": "",
        "toolCalls": [],
        "visualizations": [],
        "tables": [],
        "isStreaming": False,
        "timestamp": now,
        "thinkingDuration": None,
    }

    stream_start_time = time.monotonic()

    async def run_agent():
        try:
            result = await agent.run(
                question,
                deps=context,
                message_history=message_history or None,
            )

            # Parse only NEW messages (skip history) for thinking and text
            from pydantic_ai.messages import ModelResponse, TextPart

            all_messages = result.all_messages()
            new_messages = all_messages[len(message_history):]

            for msg in new_messages:
                if isinstance(msg, ModelResponse):
                    for part in msg.parts:
                        if isinstance(part, TextPart) and part.content.strip():
                            thinking, text = parse_thinking(part.content)
                            if thinking:
                                await queue.put(("thinking", thinking))
                            if text:
                                await queue.put(("text_delta", text))

            # Compute thinking duration
            assistant_display_msg["thinkingDuration"] = round(
                time.monotonic() - stream_start_time
            )

            # Save messages to persistent store
            all_display = existing_display_messages + [
                user_display_msg,
                assistant_display_msg,
            ]
            await asyncio.to_thread(
                conversation_store.save_messages,
                conversation_id,
                all_messages,
                all_display,
            )

            # Auto-title on first message
            if is_first_message:
                auto_title = question[:50].strip()
                if len(question) > 50:
                    auto_title += "..."
                await asyncio.to_thread(
                    conversation_store.update_title, conversation_id, auto_title
                )
                await queue.put(("title_update", auto_title))

        except Exception as e:
            await queue.put(("error", str(e)))
        finally:
            await queue.put(("done", None))

    task = asyncio.create_task(run_agent())

    try:
        while True:
            event_type, data = await queue.get()

            if event_type == "done":
                yield format_sse("done", {})
                break
            elif event_type == "error":
                yield format_sse("error", {"message": data})
            elif event_type == "thinking":
                assistant_display_msg["thinking"] = (
                    (assistant_display_msg["thinking"] + "\n" + data).strip()
                )
                yield format_sse("thinking", {"content": data})
            elif event_type == "text_delta":
                assistant_display_msg["content"] = (
                    (assistant_display_msg["content"] + data).strip()
                )
                yield format_sse("text", {"content": data})
            elif event_type == "tool_call":
                assistant_display_msg["toolCalls"].append(
                    {"toolName": data.get("tool_name", ""), "args": data.get("args", {})}
                )
                yield format_sse("tool_call", data)
            elif event_type == "tool_result":
                # Update the last tool call with its result
                for tc in reversed(assistant_display_msg["toolCalls"]):
                    if tc["toolName"] == data.get("tool_name") and "result" not in tc:
                        tc["result"] = data.get("content", "")
                        break
                yield format_sse("tool_result", data)
            elif event_type == "visualization":
                assistant_display_msg["visualizations"].append(
                    {"title": data.get("title", ""), "plotlyJson": data.get("plotly_json", "")}
                )
                yield format_sse("visualization", data)
            elif event_type == "table":
                assistant_display_msg["tables"].append(
                    {
                        "title": data.get("title", ""),
                        "columns": data.get("columns", []),
                        "data": data.get("data", []),
                    }
                )
                yield format_sse("table", data)
            elif event_type == "title_update":
                yield format_sse("title_update", {"title": data})
    finally:
        if not task.done():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
