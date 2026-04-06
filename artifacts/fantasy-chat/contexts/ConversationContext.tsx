import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface StoredConversation {
  id: number;
  title: string;
  characterId: string;
  createdAt: string;
  lastMessage?: string;
}

interface ConversationContextType {
  conversations: StoredConversation[];
  refreshConversations: () => Promise<void>;
  addConversation: (conv: StoredConversation) => void;
  removeConversation: (id: number) => void;
}

const ConversationContext = createContext<ConversationContextType | null>(null);

const STORAGE_KEY = "fantasy_conversations";

export function ConversationProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<StoredConversation[]>([]);

  const load = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        setConversations(JSON.parse(raw) as StoredConversation[]);
      }
    } catch {}
  };

  const save = async (convs: StoredConversation[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(convs));
    } catch {}
  };

  useEffect(() => {
    void load();
  }, []);

  const refreshConversations = async () => {
    await load();
  };

  const addConversation = (conv: StoredConversation) => {
    setConversations((prev) => {
      const updated = [conv, ...prev.filter((c) => c.id !== conv.id)];
      void save(updated);
      return updated;
    });
  };

  const removeConversation = (id: number) => {
    setConversations((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      void save(updated);
      return updated;
    });
  };

  return (
    <ConversationContext.Provider value={{ conversations, refreshConversations, addConversation, removeConversation }}>
      {children}
    </ConversationContext.Provider>
  );
}

export function useConversations() {
  const ctx = useContext(ConversationContext);
  if (!ctx) throw new Error("useConversations must be used inside ConversationProvider");
  return ctx;
}
