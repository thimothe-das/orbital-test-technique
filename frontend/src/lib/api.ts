import type { ConversationDetail, ConversationSummary } from "@/types";

export async function streamChat(
  message: string,
  conversationId: string | null,
  onEvent: (eventType: string, data: Record<string, unknown>) => void,
  onDone: () => void,
  onError: (error: string) => void,
  signal?: AbortSignal,
): Promise<string | null> {
  let response: Response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, conversation_id: conversationId }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return null;
    onError(err instanceof Error ? err.message : "Network error");
    onDone();
    return null;
  }

  if (!response.ok) {
    onError(`HTTP ${response.status}: ${response.statusText}`);
    onDone();
    return null;
  }

  const newConversationId = response.headers.get("X-Conversation-Id");

  if (!response.body) {
    onError("No response body");
    onDone();
    return null;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop()!;

      let currentEvent = "";
      for (const line of lines) {
        if (line.startsWith("event: ")) {
          currentEvent = line.slice(7);
        } else if (line.startsWith("data: ") && currentEvent) {
          try {
            const data = JSON.parse(line.slice(6));
            if (currentEvent === "done") {
              finished = true;
              onDone();
            } else if (currentEvent === "error") {
              onError(data.message);
            } else {
              onEvent(currentEvent, data);
            }
          } catch {
            // skip malformed JSON
          }
          currentEvent = "";
        }
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return newConversationId;
    onError(err instanceof Error ? err.message : "Stream error");
  }

  if (!finished) onDone();
  return newConversationId;
}

export async function fetchDatasets() {
  const response = await fetch("/api/datasets");
  if (!response.ok) throw new Error("Failed to fetch datasets");
  const data = await response.json();
  return data.datasets;
}

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const res = await fetch("/api/conversations");
  if (!res.ok) throw new Error("Failed to fetch conversations");
  const data = await res.json();
  return data.conversations;
}

export async function createConversation(
  title?: string,
): Promise<ConversationSummary> {
  const res = await fetch("/api/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: title || null }),
  });
  if (!res.ok) throw new Error("Failed to create conversation");
  return res.json();
}

export async function fetchConversation(
  id: string,
): Promise<ConversationDetail> {
  const res = await fetch(`/api/conversations/${id}`);
  if (!res.ok) throw new Error("Failed to fetch conversation");
  return res.json();
}

export async function renameConversation(
  id: string,
  title: string,
): Promise<void> {
  const res = await fetch(`/api/conversations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error("Failed to rename conversation");
}

export async function deleteConversation(id: string): Promise<void> {
  const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete conversation");
}
