import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import type { Scene } from "@/context/AppContext";

const SCENE_COLORS: Record<string, string> = {
  good_morning: "#FF8F00",
  good_night: "#1565C0",
  away: "#546E7A",
  movie: "#6A1B9A",
  romantic: "#C62828",
  focus: "#00695C",
};

interface SceneCardProps {
  scene: Scene;
  onRun: (sceneId: string) => void;
  onLongPress?: (scene: Scene) => void;
}

export default function SceneCard({ scene, onRun, onLongPress }: SceneCardProps) {
  const colors = useColors();
  const accentColor = SCENE_COLORS[scene.id] ?? colors.primary;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: `${accentColor}30`,
          borderWidth: 1,
        },
      ]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onRun(scene.id);
      }}
      onLongPress={() => onLongPress?.(scene)}
      activeOpacity={0.8}
    >
      <View
        style={[styles.iconBg, { backgroundColor: `${accentColor}20` }]}
      >
        <Feather
          name={scene.icon as keyof typeof Feather.glyphMap}
          size={22}
          color={accentColor}
        />
      </View>
      <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={2}>
        {scene.name}
      </Text>
      <View style={[styles.runBtn, { backgroundColor: accentColor }]}>
        <Feather name="play" size={14} color="#fff" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 10,
    width: "47%",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  iconBg: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    fontFamily: "Inter_600SemiBold",
  },
  runBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
});
