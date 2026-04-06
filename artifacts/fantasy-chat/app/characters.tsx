import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Pressable,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { fetch } from "expo/fetch";
import { useColors } from "@/hooks/useColors";
import { CharacterCard } from "@/components/CharacterCard";
import { useConversations } from "@/contexts/ConversationContext";
import { getApiUrl } from "@/lib/query-client";

interface Character {
  id: string;
  name: string;
  description: string;
  personality: string;
  avatarEmoji: string;
  accentColor: string;
  scenario: string;
  greeting: string;
}

export default function CharactersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addConversation } = useConversations();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [titleInput, setTitleInput] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const base = getApiUrl();
        const res = await fetch(`${base}api/characters`);
        const data = await res.json() as Character[];
        setCharacters(data);
      } catch {
        setError("Failed to load characters. Make sure the server is running.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleSelectChar = (char: Character) => {
    setSelectedChar(char);
    setTitleInput(`My Adventure with ${char.name}`);
  };

  const handleCreate = async () => {
    if (!selectedChar || !titleInput.trim()) return;
    setCreating(true);
    try {
      const base = getApiUrl();
      const res = await fetch(`${base}api/openai/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: titleInput.trim(), characterId: selectedChar.id }),
      });
      const conv = await res.json() as { id: number; title: string; characterId: string; createdAt: string };
      addConversation({ ...conv, lastMessage: selectedChar.greeting });
      setSelectedChar(null);
      router.replace(`/chat/${conv.id}?characterId=${selectedChar.id}&isNew=true`);
    } catch {
      setCreating(false);
    }
  };

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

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
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </Pressable>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Choose a Character</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPadding + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {loading && (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
        )}
        {error && (
          <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
        )}
        {characters.map((char) => (
          <CharacterCard key={char.id} character={char} onPress={() => handleSelectChar(char)} />
        ))}
      </ScrollView>

      <Modal
        visible={!!selectedChar}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedChar(null)}
      >
        <Pressable style={styles.overlay} onPress={() => setSelectedChar(null)}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, justifyContent: "flex-end" }}>
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {selectedChar && (
                  <>
                    <View style={styles.sheetHeader}>
                      <Text style={styles.sheetEmoji}>{selectedChar.avatarEmoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sheetName, { color: colors.foreground }]}>{selectedChar.name}</Text>
                        <Text style={[styles.sheetScenario, { color: colors.mutedForeground }]} numberOfLines={2}>
                          {selectedChar.scenario}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.label, { color: colors.mutedForeground }]}>Adventure name</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
                      value={titleInput}
                      onChangeText={setTitleInput}
                      placeholder="Name your adventure..."
                      placeholderTextColor={colors.mutedForeground}
                      returnKeyType="done"
                    />

                    <Pressable
                      style={[styles.createBtn, { backgroundColor: selectedChar.accentColor, opacity: creating ? 0.7 : 1 }]}
                      onPress={handleCreate}
                      disabled={creating}
                    >
                      <Text style={styles.createBtnText}>
                        {creating ? "Starting..." : "Begin Adventure"}
                      </Text>
                    </Pressable>

                    <View style={{ height: insets.bottom + 8 }} />
                  </>
                )}
              </View>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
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
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  errorText: {
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    marginTop: 60,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    padding: 24,
    paddingBottom: 16,
    gap: 14,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sheetEmoji: {
    fontSize: 40,
  },
  sheetName: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  sheetScenario: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  createBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  createBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
