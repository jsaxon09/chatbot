import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { fetch } from "expo/fetch";
import { useColors } from "@/hooks/useColors";
import { MessageBubble } from "@/components/MessageBubble";
import { TypingIndicator } from "@/components/TypingIndicator";
import { SceneImageModal } from "@/components/SceneImageModal";
import { useConversations } from "@/contexts/ConversationContext";
import { useSettings } from "@/contexts/SettingsContext";
import { getApiUrl } from "@/lib/query-client";

const CHARACTERS: Record<string, { name: string; avatarEmoji: string; accentColor: string; greeting: string }> = {
  elara: { name: "Elara Nightwhisper", avatarEmoji: "🧝", accentColor: "#7B5FA6", greeting: "Ah, a visitor after so long... The forest rarely lets mortals find this tower unless they carry purpose in their hearts. Come in, come in. What secrets do you seek, young one?" },
  kael: { name: "Kael Stormborn", avatarEmoji: "⚔️", accentColor: "#C0392B", greeting: "Sit down, traveler. I don't bite — unless you give me reason to. What brings you to the edge of the Ironfall? War's finished here, but the roads aren't safe yet." },
  seraphina: { name: "Seraphina Dawn", avatarEmoji: "👼", accentColor: "#E8A87C", greeting: "You can see me... most mortals look right through me, as if I'm just a trick of light. That's rare. Please, sit with me a while. The stars are bright tonight, and I find their constancy... comforting." },
  riven: { name: "Riven the Shadow", avatarEmoji: "🗡️", accentColor: "#7F8C8D", greeting: "Well, well. Either you followed me on purpose, or you're the unluckiest person in the city tonight. I'm going to assume the first — people who wander into alleys like this usually want something. So what is it?" },
  lyra: { name: "Lyra Moonweaver", avatarEmoji: "🔮", accentColor: "#1ABC9C", greeting: "I knew you would come today. I've seen this moment for three moons... You have questions, yes — but perhaps not the questions you think you have. Speak. I will tell you what the mists allow." },
  luna: { name: "Luna", avatarEmoji: "💋", accentColor: "#E91E8C", greeting: "Hey you... I've been thinking about you all day. Come here — what are we getting into tonight? 😘" },
};

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

let msgCounter = 0;
function genId(): string {
  msgCounter++;
  return `msg-${Date.now()}-${msgCounter}-${Math.random().toString(36).substr(2, 9)}`;
}

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id, characterId, isNew } = useLocalSearchParams<{ id: string; characterId: string; isNew?: string }>();
  const { addConversation } = useConversations();
  const { settings } = useSettings();

  const char = CHARACTERS[characterId ?? "elara"] ?? CHARACTERS["elara"]!;
  const convId = parseInt(id ?? "0", 10);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const inputRef = useRef<TextInput>(null);

  // Image generation state
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageBase64, setImageBase64] = useState<string | undefined>();
  const [imagePrompt, setImagePrompt] = useState<string | undefined>();
  const [imageError, setImageError] = useState<string | undefined>();

  useEffect(() => {
    const init = async () => {
      if (isNew === "true") {
        setMessages([{ id: genId(), role: "assistant", content: char.greeting }]);
        setInitialized(true);
        return;
      }
      try {
        const base = getApiUrl();
        const res = await fetch(`${base}api/openai/conversations/${convId}`);
        const data = await res.json() as { messages: { id: number; role: string; content: string }[] };
        if (data.messages && data.messages.length > 0) {
          setMessages(data.messages.map((m) => ({ id: genId(), role: m.role as "user" | "assistant", content: m.content })));
        } else {
          setMessages([{ id: genId(), role: "assistant", content: char.greeting }]);
        }
      } catch {
        setMessages([{ id: genId(), role: "assistant", content: char.greeting }]);
      }
      setInitialized(true);
    };
    void init();
  }, []);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;

    setInput("");
    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    setMessages((prev) => [...prev, { id: genId(), role: "user", content: text }]);
    setIsStreaming(true);
    setShowTyping(true);

    inputRef.current?.focus();

    let fullContent = "";
    let assistantAdded = false;

    try {
      const base = getApiUrl();
      const response = await fetch(`${base}api/openai/conversations/${convId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ content: text, intimateMode: settings.intimateMode }),
      });

      if (!response.ok) throw new Error("Failed");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6);
          if (raw === "[DONE]") continue;
          try {
            const parsed = JSON.parse(raw) as { content?: string };
            if (parsed.content) {
              fullContent += parsed.content;
              if (!assistantAdded) {
                setShowTyping(false);
                setMessages((prev) => [...prev, { id: genId(), role: "assistant", content: fullContent }]);
                assistantAdded = true;
              } else {
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { ...updated[updated.length - 1]!, content: fullContent };
                  return updated;
                });
              }
            }
          } catch {}
        }
      }

      addConversation({
        id: convId,
        title: "",
        characterId: characterId ?? "elara",
        createdAt: new Date().toISOString(),
        lastMessage: fullContent.slice(0, 80),
      });
    } catch {
      setShowTyping(false);
      setMessages((prev) => [
        ...prev,
        { id: genId(), role: "assistant", content: "Something went wrong... the magic seems disrupted." },
      ]);
    } finally {
      setIsStreaming(false);
      setShowTyping(false);
    }
  };

  const generateSceneImage = async () => {
    setImageBase64(undefined);
    setImagePrompt(undefined);
    setImageError(undefined);
    setImageLoading(true);
    setImageModalVisible(true);

    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      const base = getApiUrl();
      const res = await fetch(`${base}api/generate-scene-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: convId,
          sdEndpoint: settings.sdEndpoint || undefined,
          sdModel: settings.sdModel || undefined,
          loras: settings.loras.filter((l) => l.name.trim()),
          negativePrompt: settings.negativePrompt || undefined,
        }),
      });

      const data = await res.json() as { imageBase64?: string; prompt?: string; error?: string };

      if (!res.ok || data.error) {
        setImageError(data.error ?? "Image generation failed");
      } else {
        setImageBase64(data.imageBase64);
        setImagePrompt(data.prompt);
      }
    } catch (e) {
      setImageError("Could not connect to image service");
    } finally {
      setImageLoading(false);
    }
  };

  const reversed = [...messages].reverse();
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

      <View style={[styles.header, { paddingTop: topPadding + 12, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerCenter}>
          <View style={[styles.headerAvatar, { backgroundColor: char.accentColor + "22" }]}>
            <Text style={{ fontSize: 22 }}>{char.avatarEmoji}</Text>
          </View>
          <View>
            <Text style={[styles.headerName, { color: colors.foreground }]}>{char.name}</Text>
            {settings.intimateMode && (
              <Text style={[styles.intimateBadge, { color: "#E91E8C" }]}>Intimate Mode</Text>
            )}
          </View>
        </View>
        <Pressable
          onPress={() => { void generateSceneImage(); }}
          hitSlop={12}
          style={[styles.imageBtn, { backgroundColor: char.accentColor + "22" }]}
        >
          <Feather name="image" size={18} color={char.accentColor} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
        {!initialized ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={char.accentColor} />
          </View>
        ) : (
          <FlatList
            data={reversed}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MessageBubble role={item.role} content={item.content} accentColor={char.accentColor} />
            )}
            inverted={messages.length > 0}
            ListHeaderComponent={showTyping ? <TypingIndicator accentColor={char.accentColor} /> : null}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingVertical: 12 }}
            showsVerticalScrollIndicator={false}
          />
        )}

        <View style={[styles.inputRow, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: bottomPadding + 8 }]}>
          <TextInput
            ref={inputRef}
            style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
            value={input}
            onChangeText={setInput}
            placeholder="Say something..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            maxLength={1000}
            blurOnSubmit={false}
            returnKeyType="default"
          />
          <Pressable
            style={[styles.sendBtn, { backgroundColor: isStreaming || !input.trim() ? colors.muted : char.accentColor }]}
            onPress={() => { void handleSend(); inputRef.current?.focus(); }}
            disabled={isStreaming || !input.trim()}
          >
            {isStreaming ? (
              <ActivityIndicator size="small" color={colors.mutedForeground} />
            ) : (
              <Feather name="send" size={18} color={isStreaming || !input.trim() ? colors.mutedForeground : "#FFFFFF"} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <SceneImageModal
        visible={imageModalVisible}
        loading={imageLoading}
        imageBase64={imageBase64}
        prompt={imagePrompt}
        error={imageError}
        accentColor={char.accentColor}
        onClose={() => setImageModalVisible(false)}
        onRegenerate={() => { void generateSceneImage(); }}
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
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    justifyContent: "center",
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headerName: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  intimateBadge: {
    fontSize: 10,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  imageBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  input: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 120,
    minHeight: 44,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
