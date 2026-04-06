import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

interface TypingIndicatorProps {
  accentColor?: string;
}

function Dot({ index, accentColor }: { index: number; accentColor: string }) {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withDelay(
      index * 150,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 400 }),
          withTiming(0.3, { duration: 400 })
        ),
        -1,
        false
      )
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: 0.8 + opacity.value * 0.2 }],
  }));

  return (
    <Animated.View
      style={[styles.dot, { backgroundColor: accentColor }, animStyle]}
    />
  );
}

export function TypingIndicator({ accentColor = "#9B59B6" }: TypingIndicatorProps) {
  const colors = useColors();

  return (
    <View style={[styles.container, { paddingHorizontal: 16, paddingVertical: 4 }]}>
      <View style={[styles.bubble, { backgroundColor: colors.card, borderColor: accentColor + "33" }]}>
        <View style={styles.dots}>
          <Dot index={0} accentColor={accentColor} />
          <Dot index={1} accentColor={accentColor} />
          <Dot index={2} accentColor={accentColor} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
