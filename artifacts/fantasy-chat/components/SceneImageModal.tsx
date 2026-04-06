import React from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
  ScrollView,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

interface SceneImageModalProps {
  visible: boolean;
  loading: boolean;
  imageBase64?: string;
  prompt?: string;
  error?: string;
  accentColor?: string;
  onClose: () => void;
  onRegenerate: () => void;
}

export function SceneImageModal({
  visible,
  loading,
  imageBase64,
  prompt,
  error,
  accentColor = "#9B59B6",
  onClose,
  onRegenerate,
}: SceneImageModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const imageUri = imageBase64
    ? `data:image/png;base64,${imageBase64}`
    : undefined;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: colors.card,
              borderColor: accentColor + "44",
              marginTop: Platform.OS === "web" ? 67 : insets.top + 8,
              marginBottom: Platform.OS === "web" ? 34 : insets.bottom + 8,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.foreground }]}>Scene Visualization</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Feather name="x" size={22} color={colors.mutedForeground} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={accentColor} size="large" />
                <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
                  Visualizing the scene...
                </Text>
              </View>
            )}

            {error && !loading && (
              <View style={styles.errorContainer}>
                <Feather name="alert-circle" size={36} color={colors.destructive} />
                <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              </View>
            )}

            {imageUri && !loading && (
              <Image
                source={{ uri: imageUri }}
                style={styles.image}
                contentFit="contain"
              />
            )}

            {prompt && !loading && (
              <View style={[styles.promptBox, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                <Text style={[styles.promptLabel, { color: colors.mutedForeground }]}>PROMPT</Text>
                <Text style={[styles.promptText, { color: colors.foreground }]}>{prompt}</Text>
              </View>
            )}
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              style={[styles.regenBtn, { borderColor: accentColor, opacity: loading ? 0.5 : 1 }]}
              onPress={onRegenerate}
              disabled={loading}
            >
              <Feather name="refresh-cw" size={16} color={accentColor} />
              <Text style={[styles.regenText, { color: accentColor }]}>Regenerate</Text>
            </Pressable>
            <Pressable
              style={[styles.closeBtn, { backgroundColor: accentColor }]}
              onPress={onClose}
            >
              <Text style={styles.closeBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  container: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: "hidden",
    maxHeight: "90%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    paddingBottom: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  content: {
    padding: 16,
    paddingTop: 0,
    gap: 14,
    alignItems: "center",
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: "center",
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  errorContainer: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 12,
  },
  errorText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    maxWidth: 260,
  },
  image: {
    width: "100%",
    aspectRatio: 2 / 3,
    borderRadius: 16,
  },
  promptBox: {
    width: "100%",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  promptLabel: {
    fontSize: 10,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  promptText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  actions: {
    flexDirection: "row",
    padding: 16,
    paddingTop: 8,
    gap: 10,
  },
  regenBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
  },
  regenText: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  closeBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 46,
    borderRadius: 12,
  },
  closeBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
