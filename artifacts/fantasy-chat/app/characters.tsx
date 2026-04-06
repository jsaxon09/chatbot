import React, { useCallback, useEffect, useState } from "react";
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
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { fetch } from "expo/fetch";
import { useColors } from "@/hooks/useColors";
import { CharacterCard } from "@/components/CharacterCard";
import { CharacterEditorModal, type CharacterFormData } from "@/components/CharacterEditorModal";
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
  physicalDescription?: string;
  isCustom?: boolean;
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

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingChar, setEditingChar] = useState<Character | null>(null);

  const loadCharacters = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    void loadCharacters();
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

  const handleOpenCreate = () => {
    setEditingChar(null);
    setEditorVisible(true);
  };

  const handleOpenEdit = (char: Character) => {
    setEditingChar(char);
    setEditorVisible(true);
  };

  const handleEditorSave = async (data: CharacterFormData, editId?: string) => {
    const base = getApiUrl();
    if (editId) {
      // Edit existing custom character
      const numId = editId.replace("custom_", "");
      await fetch(`${base}api/custom-characters/${numId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } else {
      // Create new custom character
      await fetch(`${base}api/custom-characters`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    }
    // Reload character list
    setLoading(true);
    await loadCharacters();
  };

  const handleDelete = (char: Character) => {
    const doDelete = async () => {
      const base = getApiUrl();
      const numId = char.id.replace("custom_", "");
      await fetch(`${base}api/custom-characters/${numId}`, { method: "DELETE" });
      setCharacters((prev) => prev.filter((c) => c.id !== char.id));
    };

    if (Platform.OS === "web") {
      if (confirm(`Delete "${char.name}"? This cannot be undone.`)) {
        void doDelete();
      }
    } else {
      Alert.alert(
        "Delete Character",
        `Are you sure you want to delete "${char.name}"? This cannot be undone.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => { void doDelete(); } },
        ]
      );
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
        <Text style={[styles.title, { color: colors.foreground }]}>Choose a Character</Text>
        <Pressable
          onPress={handleOpenCreate}
          hitSlop={8}
          style={[styles.createBtn, { backgroundColor: colors.primary + "22" }]}
        >
          <Feather name="plus" size={20} color={colors.primary} />
        </Pressable>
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

        {/* Built-in characters */}
        {characters.filter((c) => !c.isCustom).map((char) => (
          <CharacterCard key={char.id} character={char} onPress={() => handleSelectChar(char)} />
        ))}

        {/* Custom characters section */}
        {characters.filter((c) => c.isCustom).length > 0 && (
          <>
            <View style={styles.sectionDivider}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Your Characters</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>
            {characters.filter((c) => c.isCustom).map((char) => (
              <View key={char.id} style={styles.customCharRow}>
                <View style={{ flex: 1 }}>
                  <CharacterCard character={char} onPress={() => handleSelectChar(char)} />
                </View>
                <View style={[styles.customActions, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleOpenEdit(char)}
                    hitSlop={8}
                  >
                    <Feather name="edit-2" size={16} color={colors.primary} />
                  </Pressable>
                  <View style={[styles.actionDivider, { backgroundColor: colors.border }]} />
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleDelete(char)}
                    hitSlop={8}
                  >
                    <Feather name="trash-2" size={16} color={colors.destructive} />
                  </Pressable>
                </View>
              </View>
            ))}
          </>
        )}

        {/* Create character prompt if no custom chars yet */}
        {!loading && characters.filter((c) => c.isCustom).length === 0 && (
          <Pressable
            style={[styles.createPrompt, { borderColor: colors.primary + "44", backgroundColor: colors.primary + "0A" }]}
            onPress={handleOpenCreate}
          >
            <Feather name="plus-circle" size={28} color={colors.primary} />
            <Text style={[styles.createPromptTitle, { color: colors.foreground }]}>Create your own character</Text>
            <Text style={[styles.createPromptSub, { color: colors.mutedForeground }]}>
              Custom name, personality, looks, and more
            </Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Begin Adventure bottom sheet */}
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
                      style={[styles.beginBtn, { backgroundColor: selectedChar.accentColor, opacity: creating ? 0.7 : 1 }]}
                      onPress={() => { void handleCreate(); }}
                      disabled={creating}
                    >
                      <Text style={styles.beginBtnText}>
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

      {/* Character Editor */}
      <CharacterEditorModal
        visible={editorVisible}
        editCharacter={editingChar}
        onClose={() => setEditorVisible(false)}
        onSave={handleEditorSave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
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
  createBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    marginTop: 60,
  },
  sectionDivider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  customCharRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  customActions: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  actionBtn: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  actionDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 6,
  },
  createPrompt: {
    marginTop: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  createPromptTitle: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  createPromptSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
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
  sheetEmoji: { fontSize: 40 },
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
  beginBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  beginBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
