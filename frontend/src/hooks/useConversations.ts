import { useCallback, useEffect, useState } from "react";
import {
  fetchConversations,
  createConversation,
  renameConversation as apiRename,
  deleteConversation as apiDelete,
} from "@/lib/api";
import type { ConversationSummary } from "@/types";

export function useConversations() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchConversations()
      .then(setConversations)
      .catch((err) => console.error("Failed to load conversations:", err))
      .finally(() => setIsLoading(false));
  }, []);

  const createNew = useCallback(async () => {
    const conv = await createConversation();
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    return conv;
  }, []);

  const select = useCallback((id: string | null) => {
    setActiveId(id);
  }, []);

  const remove = useCallback(
    async (id: string) => {
      await apiDelete(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
      }
    },
    [activeId],
  );

  const rename = useCallback(async (id: string, title: string) => {
    await apiRename(id, title);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c)),
    );
  }, []);

  const updateConversationInList = useCallback(
    (id: string, updates: Partial<ConversationSummary>) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      );
    },
    [],
  );

  const refreshList = useCallback(async () => {
    const convs = await fetchConversations();
    setConversations(convs);
  }, []);

  return {
    conversations,
    activeId,
    isLoading,
    createNew,
    select,
    remove,
    rename,
    updateConversationInList,
    refreshList,
  };
}
