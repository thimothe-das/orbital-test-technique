import duckdb
from pydantic_ai import RunContext

from agent.context import AgentContext


async def query_data(
    ctx: RunContext[AgentContext],
    sql: str,
    description: str,
) -> str:
    """Execute a SQL query against the loaded datasets.

    Args:
        ctx: Injected context with loaded datasets.
        sql: SQL query to execute. Table names correspond to dataset names.
        description: Short description of what this query does.
    """
    queue = ctx.deps.event_queue

    if queue:
        await queue.put(("tool_call", {
            "tool_name": "query_data",
            "args": {"sql": sql, "description": description},
        }))

    if not ctx.deps.datasets:
        error = "Error: No datasets loaded."
        if queue:
            await queue.put(("tool_result", {"tool_name": "query_data", "content": error}))
        return error

    try:
        with duckdb.connect(database=":memory:") as conn:
            for name, df in ctx.deps.datasets.items():
                conn.register(name, df)
            result_df = conn.execute(sql).fetchdf()

        MAX_RESULT_ROWS = 50_000
        if len(result_df) > MAX_RESULT_ROWS:
            result_df = result_df.head(MAX_RESULT_ROWS)

        ctx.deps.current_dataframe = result_df

        preview = result_df.head(5).to_string(index=False)
        summary = (
            f"Query executed successfully.\n"
            f"Result: {result_df.shape[0]} rows x {result_df.shape[1]} columns\n"
            f"Columns: {', '.join(result_df.columns.tolist())}\n"
            f"Preview:\n{preview}"
        )

        if queue:
            await queue.put(("tool_result", {"tool_name": "query_data", "content": summary}))

        return summary

    except Exception as e:
        error = f"Error executing SQL query: {e}"
        if queue:
            await queue.put(("tool_result", {"tool_name": "query_data", "content": error}))
        return error
