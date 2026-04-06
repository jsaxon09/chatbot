import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { fetch } from "expo/fetch";
import { useColors } from "@/hooks/useColors";
import { useConversations } from "@/contexts/ConversationContext";
import { ConversationListItem } from "@/components/ConversationListItem";
import { getApiUrl } from "@/lib/query-client";

const CHARACTERS: Record<string, { name: string; avatarEmoji: string; accentColor: string }> = {
  elara: { name: "Elara Nightwhisper", avatarEmoji: "🧝", accentColor: "#7B5FA6" },
  kael: { name: "Kael Stormborn", avatarEmoji: "⚔️", accentColor: "#C0392B" },
  seraphina: { name: "Seraphina Dawn", avatarEmoji: "👼", accentColor: "#E8A87C" },
  riven: { name: "Riven the Shadow", avatarEmoji: "🗡️", accentColor: "#2C3E50" },
  lyra: { name: "Lyra Moonweaver", avatarEmoji: "🔮", accentColor: "#1ABC9C" },
};

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { conversations, refreshConversations, removeConversation } = useConversations();
  const [loading, setLoading] = useState(false);

  const handleDeleteConversation = useCallback((id: number, title: string) => {
    Alert.alert(
      "Delete Conversation",
      `Delete "${title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const base = getApiUrl();
              await fetch(`${base}api/openai/conversations/${id}`, { method: "DELETE" });
              removeConversation(id);
            } catch {
              removeConversation(id);
            }
          },
        },
      ]
    );
  }, [removeConversation]);

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={[styles.emptyIcon, { color: colors.mutedForeground }]}>📜</Text>
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Adventures Yet</Text>
      <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
        Choose a character and begin your story
      </Text>
    </View>
  );

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.background, "#1A0B2E", colors.background]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Your Stories</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {conversations.length} active {conversations.length === 1 ? "adventure" : "adventures"}
          </Text>
        </View>
        <Pressable
          style={[styles.newBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/characters")}
        >
          <Feather name="plus" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const char = CHARACTERS[item.characterId] ?? { name: item.characterId, avatarEmoji: "✨", accentColor: colors.primary };
          return (
            <ConversationListItem
              title={item.title}
              characterName={char.name}
              avatarEmoji={char.avatarEmoji}
              accentColor={char.accentColor}
              lastMessage={item.lastMessage}
              onPress={() => router.push(`/chat/${item.id}?characterId=${item.characterId}`)}
              onDelete={() => handleDeleteConversation(item.id, item.title)}
            />
          );
        }}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{ paddingVertical: 8, flexGrow: 1, paddingBottom: bottomPadding + 100 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  newBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    maxWidth: 240,
    lineHeight: 22,
  },
});
