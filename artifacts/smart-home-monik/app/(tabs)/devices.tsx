import React, { useMemo, useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import DeviceCard from "@/components/DeviceCard";
import RoomFilter from "@/components/RoomFilter";
import AddDeviceModal from "@/components/AddDeviceModal";
import TuyaConnectModal from "@/components/TuyaConnectModal";
import { scanLocalNetwork, detectGatewayIP } from "@/lib/tuyaDiscovery";
import { log } from "@/lib/debugLogger";
import bg from "@/constants/i18n";
import type { Device } from "@/context/AppContext";

export default function DevicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, toggleDevice, addDevice, dispatch } = useApp();
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTuyaModal, setShowTuyaModal] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [foundCount, setFoundCount] = useState(0);

  const deviceCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    state.devices.forEach((d) => {
      counts[d.room] = (counts[d.room] ?? 0) + 1;
    });
    return counts;
  }, [state.devices]);

  const filteredDevices = useMemo(() => {
    let devices = state.devices;
    if (selectedRoom) {
      devices = devices.filter((d) => d.room === selectedRoom);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      devices = devices.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q)
      );
    }
    return devices;
  }, [state.devices, selectedRoom, searchQuery]);

  const onlineCount = useMemo(
    () => state.devices.filter((d) => d.online).length,
    [state.devices]
  );

  // Real LAN auto-discovery
  const handleAutoScan = useCallback(async () => {
    if (scanning) return;
    setScanning(true);
    setScanProgress(0);
    setFoundCount(0);
    let found = 0;

    log.info("Devices", "Стартиране на авто-сканиране на локалната мрежа...");

    try {
      const gateway = detectGatewayIP();
      await scanLocalNetwork(
        gateway,
        (device) => {
          found++;
          setFoundCount(found);
          addDevice({
            id: device.id ?? `lan_${Date.now()}`,
            name: `Tuya устройство (${device.ip})`,
            category: device.category ?? "unknown",
            room: "living_room",
            ip: device.ip,
            localKey: "",
            version: device.version ?? "3.3",
            online: true,
            dps: {},
          });
        },
        (current, total) => {
          setScanProgress(Math.round((current / total) * 100));
        }
      );

      if (found === 0) {
        Alert.alert(
          "Сканирането приключи",
          "Не са намерени Tuya устройства в локалната мрежа.\n\nПроверете:\n- Устройствата са в същата WiFi мрежа\n- Tuya устройствата са включени\n\nАко имате Tuya/Smart Life акаунт, използвайте 'Свържи Tuya акаунт' за автоматичен импорт.",
          [{ text: "Ок" }]
        );
      } else {
        Alert.alert(
          "Сканирането приключи",
          `Намерени ${found} устройства в мрежата.\n\nПреименувайте ги и ги разпределете по стаи.`,
          [{ text: "Ок" }]
        );
      }
    } catch (err) {
      log.error("Devices", "Грешка при сканиране", err);
    } finally {
      setScanning(false);
      setScanProgress(0);
    }
  }, [scanning, addDevice]);

  const handleDevicePress = useCallback((_device: Device) => {
    // Device detail — future
  }, []);

  const topPadding = Platform.OS === "web"
    ? insets.top + 67
    : insets.top + 16;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>
            {bg.devices.title}
          </Text>
          {state.devices.length > 0 && (
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {onlineCount} от {state.devices.length} онлайн
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAddModal(true)}
        >
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Action bar — only when no devices or Tuya not connected */}
      {state.devices.length === 0 && (
        <View style={styles.actionBar}>
          {/* Connect Tuya — primary action */}
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: "#FF6B0010", borderColor: "#FF6B0040" }]}
            onPress={() => setShowTuyaModal(true)}
          >
            <View style={[styles.actionCardIcon, { backgroundColor: "#FF6B0020" }]}>
              <Feather name="link" size={22} color="#FF6B00" />
            </View>
            <View style={styles.actionCardText}>
              <Text style={[styles.actionCardTitle, { color: colors.foreground }]}>
                Свържи Tuya / Smart Life
              </Text>
              <Text style={[styles.actionCardDesc, { color: colors.mutedForeground }]}>
                Влез с акаунта си и импортирай всички устройства автоматично
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color="#FF6B00" />
          </TouchableOpacity>

          {/* LAN scan — secondary */}
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={handleAutoScan}
          >
            <View style={[styles.actionCardIcon, { backgroundColor: `${colors.primary}15` }]}>
              {scanning ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Feather name="wifi" size={22} color={colors.primary} />
              )}
            </View>
            <View style={styles.actionCardText}>
              <Text style={[styles.actionCardTitle, { color: colors.foreground }]}>
                {scanning
                  ? `Сканиране... ${scanProgress}% (${foundCount} намерени)`
                  : "Сканирай локалната мрежа"}
              </Text>
              <Text style={[styles.actionCardDesc, { color: colors.mutedForeground }]}>
                Открива Tuya устройства автоматично в домашната WiFi
              </Text>
            </View>
            {!scanning && (
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Tuya Connected badge */}
      {state.tuyaAuth.connected && (
        <TouchableOpacity
          style={[styles.tuyaBadge, { backgroundColor: `${colors.success}15`, borderColor: `${colors.success}40` }]}
          onPress={handleAutoScan}
        >
          <View style={[styles.tuyaBadgeDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.tuyaBadgeText, { color: colors.success }]}>
            Tuya свързан — {state.tuyaAuth.email ?? "акаунт"}
          </Text>
          <Feather name="refresh-cw" size={14} color={colors.success} />
        </TouchableOpacity>
      )}

      {/* Search */}
      {state.devices.length > 0 && (
        <View
          style={[
            styles.searchContainer,
            { backgroundColor: colors.input, borderColor: colors.border },
          ]}
        >
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={bg.devices.search}
            placeholderTextColor={colors.mutedForeground}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Room Filter */}
      {state.devices.length > 0 && (
        <RoomFilter
          rooms={state.rooms}
          selectedRoom={selectedRoom}
          onSelect={setSelectedRoom}
          deviceCounts={deviceCounts}
        />
      )}

      {/* Devices Grid */}
      <FlatList
        data={filteredDevices}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom:
              Platform.OS === "web"
                ? insets.bottom + 34
                : insets.bottom + 100,
          },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          state.devices.length === 0 ? null : (
            <View style={styles.emptyState}>
              <Feather name="search" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Няма устройства за показване
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <DeviceCard
            device={item}
            onToggle={toggleDevice}
            onPress={handleDevicePress}
          />
        )}
      />

      <AddDeviceModal visible={showAddModal} onClose={() => setShowAddModal(false)} />
      <TuyaConnectModal visible={showTuyaModal} onClose={() => setShowTuyaModal(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  actionBar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  actionCardIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  actionCardText: { flex: 1, gap: 3 },
  actionCardTitle: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  actionCardDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  tuyaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  tuyaBadgeDot: { width: 8, height: 8, borderRadius: 4 },
  tuyaBadgeText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  row: { justifyContent: "space-between", paddingHorizontal: 20 },
  listContent: { paddingTop: 8 },
  emptyState: { alignItems: "center", paddingTop: 40, gap: 12 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_500Medium" },
});
