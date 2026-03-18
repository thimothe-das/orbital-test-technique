import asyncio

from fastapi import APIRouter, HTTPException, Request

from backend.models.schemas import CreateConversationRequest, RenameConversationRequest

router = APIRouter()


@router.get("/conversations")
async def list_conversations(req: Request):
    store = req.app.state.conversation_store
    convs = await asyncio.to_thread(store.list_conversations)
    return {"conversations": convs}


@router.post("/conversations")
async def create_conversation(body: CreateConversationRequest, req: Request):
    store = req.app.state.conversation_store
    conv = await asyncio.to_thread(store.create_conversation, body.title or "New conversation")
    return conv


@router.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str, req: Request):
    store = req.app.state.conversation_store
    conv = await asyncio.to_thread(store.get_conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.patch("/conversations/{conversation_id}")
async def rename_conversation(conversation_id: str, body: RenameConversationRequest, req: Request):
    store = req.app.state.conversation_store
    await asyncio.to_thread(store.update_title, conversation_id, body.title)
    return {"success": True}


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str, req: Request):
    store = req.app.state.conversation_store
    await asyncio.to_thread(store.delete_conversation, conversation_id)
    return {"success": True}
