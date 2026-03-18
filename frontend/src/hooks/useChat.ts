import { useCallback, useEffect, useReducer, useRef } from "react";
import { streamChat, fetchConversation } from "@/lib/api";
import type {
  ChatMessage,
  ToolCallDisplay,
  VisualizationData,
  TableData,
} from "@/types";

interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
}

type ChatAction =
  | { type: "ADD_USER_MESSAGE"; message: string; id: string }
  | { type: "START_ASSISTANT"; id: string }
  | { type: "APPEND_THINKING"; content: string }
  | { type: "APPEND_TEXT"; content: string }
  | { type: "ADD_TOOL_CALL"; toolCall: ToolCallDisplay }
  | { type: "SET_TOOL_RESULT"; toolName: string; content: string }
  | { type: "ADD_VISUALIZATION"; vis: VisualizationData }
  | { type: "ADD_TABLE"; table: TableData }
  | { type: "FINISH_STREAM"; duration: number }
  | { type: "SET_ERROR"; message: string }
  | { type: "REMOVE_LAST_ASSISTANT" }
  | { type: "LOAD_MESSAGES"; messages: ChatMessage[] }
  | { type: "RESET" };

function parseThinking(rawText: string): { thinking: string; clean: string } {
  const pattern = /<thinking>([\s\S]*?)<\/thinking>/g;
  const thinkingParts: string[] = [];
  let match;
  while ((match = pattern.exec(rawText)) !== null) {
    thinkingParts.push(match[1].trim());
  }
  const clean = rawText.replace(/<thinking>[\s\S]*?<\/thinking>/g, "").trim();
  return { thinking: thinkingParts.join("\n"), clean };
}

function parseErrorMessage(raw: string): string {
  const messageMatch = raw.match(/'message':\s*'([^']+)'/);
  if (messageMatch) return messageMatch[1];
  const jsonMatch = raw.match(/"message":\s*"([^"]+)"/);
  if (jsonMatch) return jsonMatch[1];
  return raw;
}

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  const msgs = [...state.messages];
  const last = () => msgs[msgs.length - 1];

  switch (action.type) {
    case "LOAD_MESSAGES":
      return { messages: action.messages, isLoading: false };

    case "RESET":
      return { messages: [], isLoading: false };

    case "ADD_USER_MESSAGE":
      msgs.push({
        id: action.id,
        role: "user",
        content: action.message,
        thinking: "",
        toolCalls: [],
        visualizations: [],
        tables: [],
        isStreaming: false,
        timestamp: new Date().toISOString(),
      });
      return { ...state, messages: msgs };

    case "START_ASSISTANT":
      msgs.push({
        id: action.id,
        role: "assistant",
        content: "",
        thinking: "",
        toolCalls: [],
        visualizations: [],
        tables: [],
        isStreaming: true,
        timestamp: new Date().toISOString(),
        thinkingDuration: null,
      });
      return { ...state, messages: msgs, isLoading: true };

    case "APPEND_THINKING": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return state;
      msgs[msgs.length - 1] = {
        ...msg,
        thinking: msg.thinking ? msg.thinking + "\n" + action.content : action.content,
      };
      return { ...state, messages: msgs };
    }

    case "APPEND_TEXT": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return state;
      const rawText = msg.content + action.content;
      const { thinking, clean } = parseThinking(rawText);
      msgs[msgs.length - 1] = {
        ...msg,
        content: clean,
        thinking: thinking ? (msg.thinking ? msg.thinking + "\n" + thinking : thinking) : msg.thinking,
      };
      return { ...state, messages: msgs };
    }

    case "ADD_TOOL_CALL": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return state;
      msgs[msgs.length - 1] = {
        ...msg,
        toolCalls: [...msg.toolCalls, action.toolCall],
      };
      return { ...state, messages: msgs };
    }

    case "SET_TOOL_RESULT": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return state;
      const toolCalls = msg.toolCalls.map((tc) =>
        tc.toolName === action.toolName && !tc.result
          ? { ...tc, result: action.content }
          : tc,
      );
      msgs[msgs.length - 1] = { ...msg, toolCalls };
      return { ...state, messages: msgs };
    }

    case "ADD_VISUALIZATION": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return state;
      msgs[msgs.length - 1] = {
        ...msg,
        visualizations: [...msg.visualizations, action.vis],
      };
      return { ...state, messages: msgs };
    }

    case "ADD_TABLE": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return state;
      msgs[msgs.length - 1] = {
        ...msg,
        tables: [...msg.tables, action.table],
      };
      return { ...state, messages: msgs };
    }

    case "FINISH_STREAM": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return state;
      const { thinking, clean } = parseThinking(msg.content);
      msgs[msgs.length - 1] = {
        ...msg,
        content: clean,
        thinking: thinking || msg.thinking,
        isStreaming: false,
        thinkingDuration: action.duration,
      };
      return { ...state, messages: msgs, isLoading: false };
    }

    case "SET_ERROR": {
      const msg = last();
      if (!msg || msg.role !== "assistant") return { ...state, isLoading: false };
      msgs[msgs.length - 1] = {
        ...msg,
        error: parseErrorMessage(action.message),
        isStreaming: false,
      };
      return { ...state, messages: msgs, isLoading: false };
    }

    case "REMOVE_LAST_ASSISTANT": {
      const filtered = msgs.filter((_, i) => i !== msgs.length - 1 || msgs[i].role !== "assistant");
      return { ...state, messages: filtered };
    }

    default:
      return state;
  }
}

export function useChat(
  conversationId: string | null,
  onTitleUpdate?: (title: string) => void,
  onConversationCreated?: (id: string) => void,
) {
  const [state, dispatch] = useReducer(chatReducer, {
    messages: [],
    isLoading: false,
  });

  const conversationIdRef = useRef<string | null>(conversationId);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamStartTimeRef = useRef<number>(0);
  const onTitleUpdateRef = useRef(onTitleUpdate);
  const onConversationCreatedRef = useRef(onConversationCreated);
  onTitleUpdateRef.current = onTitleUpdate;
  onConversationCreatedRef.current = onConversationCreated;

  // Sync ref with prop
  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  // Load messages when conversationId changes
  useEffect(() => {
    // Cancel any in-flight stream
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    if (!conversationId) {
      dispatch({ type: "RESET" });
      return;
    }

    fetchConversation(conversationId)
      .then((conv) => {
        dispatch({ type: "LOAD_MESSAGES", messages: conv.display_messages });
      })
      .catch(() => {
        dispatch({ type: "RESET" });
      });
  }, [conversationId]);

  const handleEvents = useCallback(
    (eventType: string, data: Record<string, unknown>) => {
      switch (eventType) {
        case "thinking":
          dispatch({
            type: "APPEND_THINKING",
            content: (data as { content: string }).content,
          });
          break;
        case "text":
          dispatch({
            type: "APPEND_TEXT",
            content: (data as { content: string }).content,
          });
          break;
        case "tool_call":
          dispatch({
            type: "ADD_TOOL_CALL",
            toolCall: {
              toolName: (data as { tool_name: string }).tool_name,
              args: (data as { args: Record<string, unknown> }).args,
            },
          });
          break;
        case "tool_result":
          dispatch({
            type: "SET_TOOL_RESULT",
            toolName: (data as { tool_name: string }).tool_name,
            content: (data as { content: string }).content,
          });
          break;
        case "visualization":
          dispatch({
            type: "ADD_VISUALIZATION",
            vis: {
              title: (data as { title: string }).title,
              plotlyJson: (data as { plotly_json: string }).plotly_json,
            },
          });
          break;
        case "table":
          dispatch({
            type: "ADD_TABLE",
            table: {
              title: (data as { title: string }).title,
              columns: (data as { columns: string[] }).columns,
              data: (data as { data: Record<string, unknown>[] }).data,
            },
          });
          break;
        case "title_update":
          onTitleUpdateRef.current?.((data as { title: string }).title);
          break;
      }
    },
    [],
  );

  const sendMessage = useCallback(
    async (message: string) => {
      const userMsgId = crypto.randomUUID();
      const assistantMsgId = crypto.randomUUID();

      dispatch({ type: "ADD_USER_MESSAGE", message, id: userMsgId });
      dispatch({ type: "START_ASSISTANT", id: assistantMsgId });
      streamStartTimeRef.current = Date.now();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const newConversationId = await streamChat(
        message,
        conversationIdRef.current,
        handleEvents,
        () => {
          const duration = Math.round((Date.now() - streamStartTimeRef.current) / 1000);
          dispatch({ type: "FINISH_STREAM", duration });
        },
        (error) => dispatch({ type: "SET_ERROR", message: error }),
        controller.signal,
      );

      if (newConversationId && !conversationIdRef.current) {
        conversationIdRef.current = newConversationId;
        onConversationCreatedRef.current?.(newConversationId);
      }
    },
    [handleEvents],
  );

  const retry = useCallback(() => {
    const lastUserMsg = [...state.messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;
    dispatch({ type: "REMOVE_LAST_ASSISTANT" });
    const assistantMsgId = crypto.randomUUID();
    dispatch({ type: "START_ASSISTANT", id: assistantMsgId });
    streamStartTimeRef.current = Date.now();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    void streamChat(
      lastUserMsg.content,
      conversationIdRef.current,
      handleEvents,
      () => {
        const duration = Math.round((Date.now() - streamStartTimeRef.current) / 1000);
        dispatch({ type: "FINISH_STREAM", duration });
      },
      (error) => dispatch({ type: "SET_ERROR", message: error }),
      controller.signal,
    );
  }, [state.messages, handleEvents]);

  return { ...state, sendMessage, retry };
}
