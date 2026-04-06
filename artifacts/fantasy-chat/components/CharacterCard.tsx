import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

interface Character {
  id: string;
  name: string;
  description: string;
  avatarEmoji: string;
  accentColor: string;
  scenario: string;
}

interface CharacterCardProps {
  character: Character;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CharacterCard({ character, onPress }: CharacterCardProps) {
  const colors = useColors();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[styles.container, animatedStyle]}
      onPressIn={() => { scale.value = withSpring(0.97, { stiffness: 300, damping: 20 }); }}
      onPressOut={() => { scale.value = withSpring(1, { stiffness: 300, damping: 20 }); }}
      onPress={onPress}
    >
      <LinearGradient
        colors={[colors.card, colors.card + "CC"]}
        style={[styles.card, { borderColor: character.accentColor + "55" }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={[styles.avatarContainer, { backgroundColor: character.accentColor + "22" }]}>
          <Text style={styles.avatarEmoji}>{character.avatarEmoji}</Text>
          <View style={[styles.accentDot, { backgroundColor: character.accentColor }]} />
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.foreground }]}>{character.name}</Text>
          <Text style={[styles.description, { color: colors.mutedForeground }]} numberOfLines={2}>
            {character.description}
          </Text>
        </View>
        <View style={[styles.chatBadge, { backgroundColor: character.accentColor + "22", borderColor: character.accentColor + "44" }]}>
          <Text style={[styles.chatText, { color: character.accentColor }]}>Chat</Text>
        </View>
      </LinearGradient>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarEmoji: {
    fontSize: 28,
  },
  accentDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    position: "absolute",
    bottom: 2,
    right: 2,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  description: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  chatBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chatText: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
});
