import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

interface ConversationListItemProps {
  title: string;
  characterName: string;
  avatarEmoji: string;
  accentColor: string;
  lastMessage?: string;
  onPress: () => void;
  onDelete: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ConversationListItem({
  title,
  characterName,
  avatarEmoji,
  accentColor,
  lastMessage,
  onPress,
  onDelete,
}: ConversationListItemProps) {
  const colors = useColors();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[styles.container, animatedStyle, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPressIn={() => { scale.value = withSpring(0.98, { stiffness: 300, damping: 20 }); }}
      onPressOut={() => { scale.value = withSpring(1, { stiffness: 300, damping: 20 }); }}
      onPress={onPress}
    >
      <View style={[styles.avatar, { backgroundColor: accentColor + "22" }]}>
        <Text style={styles.emoji}>{avatarEmoji}</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>{title}</Text>
          <Text style={[styles.character, { color: accentColor }]} numberOfLines={1}>{characterName}</Text>
        </View>
        {lastMessage ? (
          <Text style={[styles.lastMessage, { color: colors.mutedForeground }]} numberOfLines={1}>
            {lastMessage}
          </Text>
        ) : (
          <Text style={[styles.noMessages, { color: colors.mutedForeground }]}>
            Start your adventure...
          </Text>
        )}
      </View>
      <Pressable onPress={onDelete} style={styles.deleteBtn} hitSlop={8}>
        <Feather name="trash-2" size={18} color={colors.mutedForeground} />
      </Pressable>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
    }),
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: {
    fontSize: 24,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  character: {
    fontSize: 12,
    fontWeight: "500",
    fontFamily: "Inter_500Medium",
  },
  lastMessage: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  noMessages: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  deleteBtn: {
    padding: 4,
  },
});
