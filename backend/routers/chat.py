import asyncio

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from backend.models.schemas import ChatRequest
from backend.services.streaming import stream_agent_response

router = APIRouter()


@router.post("/chat")
async def chat(request: ChatRequest, raw_request: Request):
    store = raw_request.app.state.conversation_store

    if request.conversation_id:
        conversation_id = request.conversation_id
    else:
        conv = await asyncio.to_thread(store.create_conversation)
        conversation_id = conv["id"]

    return StreamingResponse(
        stream_agent_response(
            question=request.message,
            conversation_id=conversation_id,
            datasets=raw_request.app.state.datasets,
            dataset_info=raw_request.app.state.dataset_info,
            conversation_store=store,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
            "X-Conversation-Id": conversation_id,
        },
    )
