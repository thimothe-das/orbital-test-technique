import os
import re
from typing import Literal

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import plotly.io as pio
from pydantic_ai import RunContext

from agent.context import AgentContext


async def visualize(
    ctx: RunContext[AgentContext],
    code: str,
    title: str,
    result_type: Literal["figure", "table"],
    description: str,
) -> str:
    """Create a visualization from the last query result.

    Args:
        ctx: Injected context with current DataFrame.
        code: Python code to create the visualization.
              Use `df` for the data, `px` for plotly.express,
              `go` for plotly.graph_objects, `pd` for pandas.
              Must create a `fig` variable (for figures) or `result` variable (for tables).
        title: Title of the visualization.
        result_type: Either "figure" (Plotly chart) or "table" (formatted DataFrame).
        description: Description of what this visualization shows.
    """
    queue = ctx.deps.event_queue

    if queue:
        await queue.put(("tool_call", {
            "tool_name": "visualize",
            "args": {"code": code, "title": title, "result_type": result_type, "description": description},
        }))

    if ctx.deps.current_dataframe is None:
        error = "Error: No data available. Call query_data first."
        if queue:
            await queue.put(("tool_result", {"tool_name": "visualize", "content": error}))
        return error

    df = ctx.deps.current_dataframe

    try:
        namespace = {
            "__builtins__": {},
            "df": df.copy(),
            "pd": pd,
            "px": px,
            "go": go,
        }
        exec(code, namespace)

        safe_title = re.sub(r"[^\w\s-]", "", title).strip().replace(" ", "_").lower()
        os.makedirs("output", exist_ok=True)

        if result_type == "figure":
            fig = namespace.get("fig")
            if fig is None:
                error = "Error: Code must create a 'fig' variable (plotly Figure)."
                if queue:
                    await queue.put(("tool_result", {"tool_name": "visualize", "content": error}))
                return error

            filepath = f"output/{safe_title}.html"
            fig.write_html(filepath)

            if queue:
                plotly_json = pio.to_json(fig)
                await queue.put(("visualization", {
                    "title": title,
                    "plotly_json": plotly_json,
                }))

            summary = (
                f"Figure created: {title}\n"
                f"Saved to: {filepath}\n"
                f"Type: {type(fig).__name__}\n"
                f"Traces: {len(fig.data)}"
            )

            if queue:
                await queue.put(("tool_result", {"tool_name": "visualize", "content": summary}))

            return summary

        elif result_type == "table":
            result = namespace.get("result", df)

            filepath = f"output/{safe_title}.csv"
            result.to_csv(filepath, index=False)

            if queue:
                await queue.put(("table", {
                    "title": title,
                    "columns": result.columns.tolist(),
                    "data": result.head(100).to_dict(orient="records"),
                }))

            summary = (
                f"Table created: {title}\n"
                f"Saved to: {filepath}\n"
                f"Shape: {result.shape[0]} rows x {result.shape[1]} columns\n"
                f"Preview:\n{result.head(10).to_string(index=False)}"
            )

            if queue:
                await queue.put(("tool_result", {"tool_name": "visualize", "content": summary}))

            return summary

        else:
            error = f"Error: Unknown result_type '{result_type}'. Use 'figure' or 'table'."
            if queue:
                await queue.put(("tool_result", {"tool_name": "visualize", "content": error}))
            return error

    except Exception as e:
        error = f"Error creating visualization: {e}"
        if queue:
            await queue.put(("tool_result", {"tool_name": "visualize", "content": error}))
        return error
