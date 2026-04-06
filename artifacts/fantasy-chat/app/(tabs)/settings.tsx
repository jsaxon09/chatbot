import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Pressable,
  Switch,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useSettings, type LoRA } from "@/contexts/SettingsContext";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useSettings();

  const [sdEndpoint, setSdEndpoint] = useState(settings.sdEndpoint);
  const [sdModel, setSdModel] = useState(settings.sdModel);
  const [negativePrompt, setNegativePrompt] = useState(settings.negativePrompt);
  const [loras, setLoras] = useState<LoRA[]>(settings.loras.length > 0 ? settings.loras : [{ name: "", weight: 0.8 }]);
  const [intimateMode, setIntimateMode] = useState(settings.intimateMode);
  const [explicitImages, setExplicitImages] = useState(settings.explicitImages);
  const [saved, setSaved] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const handleSave = async () => {
    const cleanedLoras = loras.filter((l) => l.name.trim().length > 0);
    await updateSettings({
      sdEndpoint: sdEndpoint.trim(),
      sdModel: sdModel.trim(),
      negativePrompt: negativePrompt.trim(),
      loras: cleanedLoras,
      intimateMode,
      explicitImages,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addLora = () => {
    if (loras.length >= 5) return;
    setLoras((prev) => [...prev, { name: "", weight: 0.8 }]);
  };

  const removeLora = (index: number) => {
    setLoras((prev) => prev.filter((_, i) => i !== index));
  };

  const updateLora = (index: number, field: keyof LoRA, value: string) => {
    setLoras((prev) =>
      prev.map((l, i) =>
        i === index
          ? { ...l, [field]: field === "weight" ? parseFloat(value) || 0 : value }
          : l
      )
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.background, "#1A0B2E", colors.background]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Intimate Mode */}
        <View style={[styles.section, { borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Chat Mode</Text>

          <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.rowLeft}>
              <Text style={[styles.rowLabel, { color: "#E91E8C" }]}>Intimate Mode</Text>
              <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
                Makes all characters more explicitly sexual in responses
              </Text>
            </View>
            <Switch
              value={intimateMode}
              onValueChange={setIntimateMode}
              trackColor={{ false: colors.muted, true: "#E91E8C55" }}
              thumbColor={intimateMode ? "#E91E8C" : colors.mutedForeground}
            />
          </View>
        </View>

        {/* Image Generation */}
        <View style={[styles.section, { borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Image Generation</Text>
          <Text style={[styles.sectionDesc, { color: colors.mutedForeground }]}>
            Connect your Stable Diffusion WebUI for unrestricted scene images. Leave blank to use the default (OpenAI, restricted).
          </Text>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>SD WebUI Endpoint</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
            value={sdEndpoint}
            onChangeText={setSdEndpoint}
            placeholder="https://your-ngrok-url.ngrok.io"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <Text style={[styles.hint, { color: colors.mutedForeground }]}>
            Run SD WebUI with --api flag, then expose via ngrok
          </Text>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Model / Checkpoint</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
            value={sdModel}
            onChangeText={setSdModel}
            placeholder="e.g. dreamshaper_8.safetensors"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* LoRAs */}
        <View style={[styles.section, { borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>LoRAs</Text>
            <Pressable
              style={[styles.addBtn, { borderColor: colors.primary }]}
              onPress={addLora}
              disabled={loras.length >= 5}
            >
              <Feather name="plus" size={14} color={colors.primary} />
              <Text style={[styles.addBtnText, { color: colors.primary }]}>Add</Text>
            </Pressable>
          </View>
          <Text style={[styles.sectionDesc, { color: colors.mutedForeground }]}>
            LoRA files must be installed on your SD server. Enter the filename without extension and a weight (0–1).
          </Text>

          {loras.map((lora, index) => (
            <View key={index} style={styles.loraRow}>
              <TextInput
                style={[styles.loraName, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                value={lora.name}
                onChangeText={(v) => updateLora(index, "name", v)}
                placeholder="lora_filename"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                style={[styles.loraWeight, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                value={String(lora.weight)}
                onChangeText={(v) => updateLora(index, "weight", v)}
                placeholder="0.8"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad"
              />
              <Pressable onPress={() => removeLora(index)} hitSlop={10}>
                <Feather name="x" size={18} color={colors.destructive} />
              </Pressable>
            </View>
          ))}
        </View>

        {/* Negative Prompt */}
        <View style={[styles.section, { borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Negative Prompt</Text>
          <Text style={[styles.sectionDesc, { color: colors.mutedForeground }]}>
            Things to exclude from generated images
          </Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
            value={negativePrompt}
            onChangeText={setNegativePrompt}
            placeholder="ugly, deformed, blurry..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Save */}
        <Pressable
          style={[styles.saveBtn, { backgroundColor: saved ? "#27AE60" : colors.primary }]}
          onPress={() => { void handleSave(); }}
        >
          <Feather name={saved ? "check" : "save"} size={18} color="#FFFFFF" />
          <Text style={styles.saveBtnText}>{saved ? "Saved!" : "Save Settings"}</Text>
        </Pressable>

        <View style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  scroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  section: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 10,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  sectionDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginBottom: -4,
  },
  hint: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: -6,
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
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    minHeight: 90,
    textAlignVertical: "top",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  rowLeft: { flex: 1, gap: 4 },
  rowLabel: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  rowSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  loraRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loraName: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  loraWeight: {
    width: 60,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderRadius: 14,
    marginBottom: 8,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
