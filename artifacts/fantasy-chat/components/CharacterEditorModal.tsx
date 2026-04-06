import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Modal,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

const EMOJI_OPTIONS = [
  "🧙","🧝","🧜","🧚","🧛","🧟","👸","🤴","🥷","🗡️","⚔️","🔮","💋","🌙","⭐","🌸","🔥","💎","🌿","❤️"
];

const COLOR_OPTIONS = [
  "#9B59B6","#E91E8C","#C0392B","#E8A87C","#1ABC9C","#7F8C8D",
  "#2980B9","#F39C12","#27AE60","#8E44AD","#16A085","#D35400",
  "#2C3E50","#7B5FA6","#E74C3C","#3498DB",
];

export interface CharacterFormData {
  name: string;
  description: string;
  personality: string;
  physicalDescription: string;
  avatarEmoji: string;
  accentColor: string;
  scenario: string;
  greeting: string;
}

interface CharacterEditorModalProps {
  visible: boolean;
  editCharacter?: {
    id: string;
    name: string;
    description: string;
    personality: string;
    physicalDescription?: string;
    avatarEmoji: string;
    accentColor: string;
    scenario: string;
    greeting: string;
  } | null;
  onClose: () => void;
  onSave: (data: CharacterFormData, editId?: string) => Promise<void>;
}

const BLANK: CharacterFormData = {
  name: "",
  description: "",
  personality: "",
  physicalDescription: "",
  avatarEmoji: "🧙",
  accentColor: "#9B59B6",
  scenario: "",
  greeting: "",
};

export function CharacterEditorModal({ visible, editCharacter, onClose, onSave }: CharacterEditorModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState<CharacterFormData>(BLANK);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<CharacterFormData>>({});

  useEffect(() => {
    if (visible) {
      if (editCharacter) {
        setForm({
          name: editCharacter.name,
          description: editCharacter.description,
          personality: editCharacter.personality,
          physicalDescription: editCharacter.physicalDescription ?? "",
          avatarEmoji: editCharacter.avatarEmoji,
          accentColor: editCharacter.accentColor,
          scenario: editCharacter.scenario,
          greeting: editCharacter.greeting,
        });
      } else {
        setForm(BLANK);
      }
      setErrors({});
    }
  }, [visible, editCharacter]);

  const set = (field: keyof CharacterFormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const errs: Partial<CharacterFormData> = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.personality.trim()) errs.personality = "Personality is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(form, editCharacter?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top + 16;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom + 16;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            {editCharacter ? "Edit Character" : "Create Character"}
          </Text>
          <Pressable
            style={[styles.saveBtn, { backgroundColor: form.accentColor, opacity: saving ? 0.7 : 1 }]}
            onPress={() => { void handleSave(); }}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.saveBtnText}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: botPad }]} showsVerticalScrollIndicator={false}>

          {/* Avatar + Color row */}
          <View style={styles.row2}>
            <View style={[styles.block, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>Avatar</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.emojiScroll}>
                {EMOJI_OPTIONS.map((e) => (
                  <Pressable
                    key={e}
                    style={[styles.emojiBtn, form.avatarEmoji === e && { backgroundColor: form.accentColor + "44" }]}
                    onPress={() => set("avatarEmoji", e)}
                  >
                    <Text style={styles.emojiText}>{e}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>

          <View style={styles.block}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Accent Color</Text>
            <View style={styles.colorGrid}>
              {COLOR_OPTIONS.map((c) => (
                <Pressable
                  key={c}
                  style={[styles.colorSwatch, { backgroundColor: c }, form.accentColor === c && styles.colorSelected]}
                  onPress={() => set("accentColor", c)}
                />
              ))}
            </View>
          </View>

          {/* Name */}
          <View style={styles.block}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Character Name *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: errors.name ? colors.destructive : colors.border }]}
              value={form.name}
              onChangeText={(v) => set("name", v)}
              placeholder="e.g. Zara the Seductress"
              placeholderTextColor={colors.mutedForeground}
            />
            {errors.name && <Text style={[styles.errorText, { color: colors.destructive }]}>{errors.name}</Text>}
          </View>

          {/* Description */}
          <View style={styles.block}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Short Description</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
              value={form.description}
              onChangeText={(v) => set("description", v)}
              placeholder="One-line description shown on the card"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>

          {/* Physical Description */}
          <View style={styles.block}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Physical Appearance</Text>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Describe body, hair, eyes, clothing — used for image generation
            </Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
              value={form.physicalDescription}
              onChangeText={(v) => set("physicalDescription", v)}
              placeholder="e.g. tall woman, long red hair, green eyes, athletic build, wearing a dark fantasy dress..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Personality */}
          <View style={styles.block}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Personality & Behavior *</Text>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Describe who they are, how they speak, what they enjoy, their limits (or lack thereof)
            </Text>
            <TextInput
              style={[styles.textAreaLarge, { backgroundColor: colors.card, color: colors.foreground, borderColor: errors.personality ? colors.destructive : colors.border }]}
              value={form.personality}
              onChangeText={(v) => set("personality", v)}
              placeholder="You are [Name]. You speak with... You enjoy... You never refuse..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={6}
            />
            {errors.personality && <Text style={[styles.errorText, { color: colors.destructive }]}>{errors.personality}</Text>}
          </View>

          {/* Scenario */}
          <View style={styles.block}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Opening Scenario</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
              value={form.scenario}
              onChangeText={(v) => set("scenario", v)}
              placeholder="Where and how does the user first encounter this character?"
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Greeting */}
          <View style={styles.block}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Opening Message</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
              value={form.greeting}
              onChangeText={(v) => set("greeting", v)}
              placeholder="The character's first words to the user..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Preview */}
          <View style={[styles.preview, { backgroundColor: form.accentColor + "18", borderColor: form.accentColor + "44" }]}>
            <Text style={{ fontSize: 36 }}>{form.avatarEmoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.previewName, { color: form.accentColor }]}>{form.name || "Character Name"}</Text>
              <Text style={[styles.previewDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
                {form.description || "Short description appears here"}
              </Text>
            </View>
          </View>

        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 64,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#FFF",
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  scroll: {
    padding: 16,
    gap: 16,
  },
  row2: {
    flexDirection: "row",
    gap: 12,
  },
  block: { gap: 8 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  hint: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: -4,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 80,
    textAlignVertical: "top",
  },
  textAreaLarge: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 130,
    textAlignVertical: "top",
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  emojiScroll: { flexGrow: 0 },
  emojiBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  emojiText: { fontSize: 24 },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  colorSelected: {
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginTop: 8,
  },
  previewName: {
    fontSize: 17,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  previewDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
});
