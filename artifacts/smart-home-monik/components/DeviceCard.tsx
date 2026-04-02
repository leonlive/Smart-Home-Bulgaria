import React, { useCallback } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Switch,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import type { Device } from "@/context/AppContext";
import { DEVICE_TYPE_CONFIGS } from "@/constants/deviceTypes";

interface DeviceCardProps {
  device: Device;
  onToggle: (id: string) => void;
  onPress: (device: Device) => void;
  compact?: boolean;
}

export default function DeviceCard({
  device,
  onToggle,
  onPress,
  compact = false,
}: DeviceCardProps) {
  const colors = useColors();
  const config = DEVICE_TYPE_CONFIGS[device.category] ?? DEVICE_TYPE_CONFIGS.unknown;

  const isOn =
    device.dps["switch_led"] === true ||
    device.dps["switch_1"] === true ||
    device.dps["switch"] === true;

  const handleToggle = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle(device.id);
  }, [device.id, onToggle]);

  const handlePress = useCallback(() => {
    onPress(device);
  }, [device, onPress]);

  if (compact) {
    return (
      <TouchableOpacity
        style={[
          styles.compactCard,
          {
            backgroundColor: colors.card,
            borderColor: isOn ? config.color : colors.border,
            borderWidth: isOn ? 1.5 : 1,
          },
        ]}
        onPress={handlePress}
        activeOpacity={0.75}
      >
        <View
          style={[
            styles.compactIconContainer,
            {
              backgroundColor: isOn
                ? `${config.color}20`
                : colors.muted,
            },
          ]}
        >
          <Feather
            name={config.icon as keyof typeof Feather.glyphMap}
            size={20}
            color={isOn ? config.color : colors.mutedForeground}
          />
        </View>
        <Text
          style={[styles.compactName, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {device.name}
        </Text>
        <Text
          style={[
            styles.compactStatus,
            { color: isOn ? config.color : colors.mutedForeground },
          ]}
        >
          {isOn ? "Вкл." : "Изкл."}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          shadowColor: isOn ? config.color : "#000",
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: isOn ? `${config.color}20` : colors.muted,
            },
          ]}
        >
          <Feather
            name={config.icon as keyof typeof Feather.glyphMap}
            size={24}
            color={isOn ? config.color : colors.mutedForeground}
          />
        </View>
        <Switch
          value={isOn}
          onValueChange={handleToggle}
          trackColor={{ false: colors.muted, true: `${config.color}50` }}
          thumbColor={isOn ? config.color : colors.mutedForeground}
        />
      </View>

      <View style={styles.cardBody}>
        <Text style={[styles.deviceName, { color: colors.foreground }]} numberOfLines={1}>
          {device.name}
        </Text>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: device.online
                  ? colors.success
                  : colors.mutedForeground,
              },
            ]}
          />
          <Text style={[styles.deviceStatus, { color: colors.mutedForeground }]}>
            {device.online
              ? isOn ? "Включено" : "Изключено"
              : "Офлайн"}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    width: "48%",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  cardBody: {
    gap: 4,
  },
  deviceName: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  deviceStatus: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  // Compact card styles
  compactCard: {
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    gap: 6,
    width: "31%",
    marginBottom: 8,
  },
  compactIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  compactName: {
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
    fontFamily: "Inter_500Medium",
  },
  compactStatus: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
});
