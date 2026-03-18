# Data Analysis Agent — Web Application

A full-stack web application that lets users explore CSV datasets through natural language. An AI agent writes SQL queries, generates interactive visualizations, and explains its reasoning — all streamed in real time.

Built on top of a PydanticAI CLI agent, transformed into a complete web experience with streaming, conversation history, and dual chart rendering.

## Features

- **Real-time streaming** — Agent thinking, tool calls, and responses appear as they happen via Server-Sent Events
- **SQL query execution** — The agent writes and runs SQL (DuckDB) against loaded CSV datasets
- **Interactive visualizations** — Plotly charts with an alternative Recharts "Enhanced" rendering mode
- **Data tables** — Tabular results displayed inline
- **Conversation history** — SQLite-backed persistence with create, rename, and delete
- **Two display modes** — Classic (inline collapsible) and Timeline (side panel with execution steps)
- **Suggestion prompts** — Guided starting questions for new users

## Tech Stack

| Layer        | Technology                                  |
| ------------ | ------------------------------------------- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS 4  |
| **UI**       | Radix UI, Recharts, Plotly.js, Lucide icons |
| **Backend**  | FastAPI, Uvicorn                            |
| **AI**       | PydanticAI (Anthropic / OpenAI)             |
| **Data**     | DuckDB (in-memory SQL), Pandas              |
| **Storage**  | SQLite (conversations)                      |
| **Infra**    | Docker, Docker Compose                      |

## Quick Start

### Prerequisites

- Python 3.12+
- Node.js 20+
- An API key (Anthropic or OpenAI)

### Setup

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env with your API key

# 2. Install backend dependencies
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 3. Install frontend dependencies
cd frontend && npm install && cd ..

# 4. Add CSV files to data/ (some are included)
```

### Run (development)

```bash
# Both backend + frontend concurrently
npm run dev

# Or separately:
npm run dev:back   # Backend on :8000
npm run dev:front  # Frontend on :5173
```

Open [http://localhost:5173](http://localhost:5173).

### Run (Docker)

```bash
docker compose up --build
```

### Run (CLI only)

The original CLI agent is still available:

```bash
python main.py
```

## Architecture

```text
Browser ──► Vite dev server ──► FastAPI ──► PydanticAI Agent
               (proxy /api)       │              │
                                  │         ┌────┴────┐
                                  │         │ Tools   │
                                  │         │ ─────── │
                                  │         │ query   │──► DuckDB
                                  │         │ visualize──► Plotly
                                  │         └─────────┘
                                  │
                                  └──► SQLite (conversations)
```

### Streaming Flow

1. **POST /api/chat** — Client sends a message
2. **Agent runs** in a background task, tools emit events to an async queue
3. **SSE stream** — Events are formatted and yielded to the client as they arrive:
   - `thinking` — Agent reasoning
   - `tool_call` / `tool_result` — Tool execution
   - `visualization` / `table` — Generated outputs
   - `text` — Final response
   - `title_update` — Auto-generated conversation title
4. **Persistence** — Messages saved to SQLite after the agent completes

### Project Structure

```text
├── agent/                  # PydanticAI agent (shared between CLI and web)
│   ├── agent.py            # Agent factory
│   ├── context.py          # Dependency injection context
│   ├── prompt.py           # System prompt
│   └── tools/              # query_data, visualize
├── backend/                # FastAPI application
│   ├── app.py              # App setup, CORS, lifespan
│   ├── models/schemas.py   # Request/response models
│   ├── routers/            # chat, conversations, datasets
│   └── services/           # conversation_store, streaming
├── frontend/               # React + TypeScript (Vite)
│   └── src/
│       ├── components/     # UI components
│       ├── hooks/          # useChat, useConversations
│       ├── lib/            # API client, chart converter, utilities
│       └── types/          # TypeScript interfaces
├── shared/                 # Shared utilities (datasets, parsing)
├── data/                   # CSV datasets
├── main.py                 # CLI entry point
├── Dockerfile              # Backend image
├── docker-compose.yml      # Full stack orchestration
└── .env.example            # Environment template
```

## Environment Variables

| Variable            | Description                      | Default                               |
| ------------------- | -------------------------------- | ------------------------------------- |
| `MODEL`             | PydanticAI model identifier      | `anthropic:claude-haiku-4-5-20251001` |
| `ANTHROPIC_API_KEY` | Anthropic API key                | —                                     |
| `OPENAI_API_KEY`    | OpenAI API key (if using OpenAI) | —                                     |
| `CORS_ORIGINS`      | Comma-separated allowed origins  | `http://localhost:5173`               |
