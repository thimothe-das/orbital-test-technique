import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.routers import chat, conversations, datasets
from backend.services.conversation_store import ConversationStore
from shared.datasets import load_datasets


@asynccontextmanager
async def lifespan(app: FastAPI):
    ds, info = load_datasets()
    app.state.datasets = ds
    app.state.dataset_info = info
    app.state.conversation_store = ConversationStore()
    yield


app = FastAPI(title="Data Analysis Agent API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Conversation-Id"],
)

app.include_router(chat.router, prefix="/api")
app.include_router(conversations.router, prefix="/api")
app.include_router(datasets.router, prefix="/api")
