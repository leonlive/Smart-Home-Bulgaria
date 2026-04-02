import React, { useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import DeviceCard from "@/components/DeviceCard";
import SceneCard from "@/components/SceneCard";
import bg from "@/constants/i18n";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return bg.home.greeting_morning;
  if (h >= 12 && h < 17) return bg.home.greeting_afternoon;
  if (h >= 17 && h < 21) return bg.home.greeting_evening;
  return bg.home.greeting_night;
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, toggleDevice, runScene } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const onlineDevices = useMemo(
    () => state.devices.filter((d) => d.online),
    [state.devices]
  );
  const onDevices = useMemo(
    () =>
      state.devices.filter(
        (d) =>
          d.dps["switch_led"] === true ||
          d.dps["switch_1"] === true ||
          d.dps["switch"] === true
      ),
    [state.devices]
  );
  const recentDevices = useMemo(
    () => state.devices.slice(0, 6),
    [state.devices]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 1200));
    setRefreshing(false);
  };

  const topPadding = Platform.OS === "web"
    ? insets.top + 67
    : insets.top + 16;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {getGreeting()},
          </Text>
          <Text style={[styles.homeName, { color: colors.foreground }]}>
            {state.settings.homeName}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.settingsBtn, { backgroundColor: colors.card }]}
          onPress={() => router.push("/(tabs)/settings")}
        >
          <Feather name="settings" size={20} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      {/* Status cards */}
      <View style={styles.statusRow}>
        <View style={[styles.statusCard, { backgroundColor: colors.primary }]}>
          <Feather name="zap" size={22} color="#fff" />
          <View>
            <Text style={styles.statusCardNum}>
              {onDevices.length}
            </Text>
            <Text style={styles.statusCardLabel}>включени</Text>
          </View>
        </View>
        <View style={[styles.statusCard, { backgroundColor: colors.card }]}>
          <Feather name="wifi" size={22} color={colors.success} />
          <View>
            <Text style={[styles.statusCardNum, { color: colors.foreground }]}>
              {onlineDevices.length}/{state.devices.length}
            </Text>
            <Text style={[styles.statusCardLabel, { color: colors.mutedForeground }]}>
              онлайн
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.statusCard, { backgroundColor: colors.card }]}
          onPress={() => router.push("/(tabs)/assistant")}
        >
          <Feather name="mic" size={22} color={colors.primary} />
          <View>
            <Text style={[styles.statusCardNum, { color: colors.foreground }]}>
              {state.settings.assistantName}
            </Text>
            <Text style={[styles.statusCardLabel, { color: colors.mutedForeground }]}>
              помощник
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Quick Scenes */}
      {state.scenes.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              {bg.home.quick_control}
            </Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/scenes")}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>Всички</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.scenesRow}>
              {state.scenes.slice(0, 4).map((scene) => (
                <TouchableOpacity
                  key={scene.id}
                  style={[
                    styles.quickScene,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                  onPress={() => runScene(scene.id)}
                >
                  <Feather
                    name={scene.icon as keyof typeof Feather.glyphMap}
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={[styles.quickSceneLabel, { color: colors.foreground }]}>
                    {scene.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Devices */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            {bg.home.all_devices}
          </Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/devices")}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>Всички</Text>
          </TouchableOpacity>
        </View>

        {state.devices.length === 0 ? (
          <TouchableOpacity
            style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push("/(tabs)/devices")}
          >
            <Feather name="plus-circle" size={36} color={colors.primary} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {bg.devices.no_devices_desc}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.devicesGrid}>
            {recentDevices.map((device) => (
              <DeviceCard
                key={device.id}
                device={device}
                onToggle={toggleDevice}
                onPress={() => router.push("/(tabs)/devices")}
              />
            ))}
          </View>
        )}
      </View>

      <View
        style={{
          height:
            Platform.OS === "web" ? insets.bottom + 34 : insets.bottom + 100,
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 2,
  },
  homeName: {
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  statusRow: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 24,
  },
  statusCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  statusCardNum: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    fontFamily: "Inter_700Bold",
  },
  statusCardLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    fontFamily: "Inter_400Regular",
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  seeAll: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  scenesRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
  },
  quickScene: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickSceneLabel: {
    fontSize: 13,
    fontWeight: "500",
    fontFamily: "Inter_500Medium",
  },
  devicesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    gap: 12,
  },
  emptyCard: {
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderStyle: "dashed",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
});
