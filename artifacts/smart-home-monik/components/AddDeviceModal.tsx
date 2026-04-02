import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { DEVICE_TYPE_CONFIGS } from "@/constants/deviceTypes";
import type { DeviceCategory } from "@/constants/deviceTypes";
import bg from "@/constants/i18n";

interface AddDeviceModalProps {
  visible: boolean;
  onClose: () => void;
}

type Step = "select_type" | "enter_details";
type AdvancedVisible = boolean;

export default function AddDeviceModal({ visible, onClose }: AddDeviceModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, addDevice } = useApp();
  const [step, setStep] = useState<Step>("select_type");
  const [scanning, setScanning] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<DeviceCategory>("light");
  const [deviceName, setDeviceName] = useState("");
  const [deviceIP, setDeviceIP] = useState("");
  const [deviceKey, setDeviceKey] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(state.rooms[0]?.id ?? "");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const reset = useCallback(() => {
    setStep("select_type");
    setDeviceName("");
    setDeviceIP("");
    setDeviceKey("");
    setScanning(false);
    setShowAdvanced(false);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const handleScan = useCallback(async () => {
    setScanning(true);
    await new Promise((r) => setTimeout(r, 2000));
    setScanning(false);
    Alert.alert(
      "Автоматично търсене",
      "В текущата версия автоматичното сканиране изисква локален мрежов достъп. Добавете устройство ръчно или свържете Tuya акаунт в Настройки.",
      [{ text: "Ок" }]
    );
  }, []);

  const handleAdd = useCallback(() => {
    if (!deviceName.trim()) {
      Alert.alert("Грешка", "Моля въведете название на устройството");
      return;
    }
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 6);
    addDevice({
      id,
      name: deviceName.trim(),
      category: selectedCategory,
      room: selectedRoom,
      ip: deviceIP.trim(),
      localKey: deviceKey.trim(),
      version: "3.3",
      online: deviceIP.trim().length > 0,
      dps: {},
    });
    handleClose();
  }, [deviceName, selectedCategory, selectedRoom, deviceIP, deviceKey, addDevice, handleClose]);

  const categories = Object.entries(DEVICE_TYPE_CONFIGS).filter(
    ([key]) => key !== "unknown"
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View
          style={[styles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 16 }]}
        >
          <TouchableOpacity onPress={handleClose}>
            <Feather name="x" size={24} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.foreground }]}>
            {bg.devices.add_device}
          </Text>
          {step === "enter_details" ? (
            <TouchableOpacity onPress={handleAdd}>
              <Text style={[styles.saveBtn, { color: colors.primary }]}>
                {bg.common.save}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        {step === "select_type" ? (
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Auto discover */}
            <TouchableOpacity
              style={[styles.discoverBtn, { backgroundColor: colors.primary }]}
              onPress={handleScan}
            >
              {scanning ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Feather name="wifi" size={20} color="#fff" />
              )}
              <Text style={styles.discoverBtnText}>
                {scanning ? bg.devices.scanning : bg.devices.auto_discover}
              </Text>
            </TouchableOpacity>

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              {bg.devices.add_manually}
            </Text>

            <View style={styles.categoriesGrid}>
              {categories.map(([key, config]) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.categoryCard,
                    {
                      backgroundColor:
                        selectedCategory === key
                          ? `${config.color}15`
                          : colors.card,
                      borderColor:
                        selectedCategory === key ? config.color : colors.border,
                      borderWidth: selectedCategory === key ? 1.5 : 1,
                    },
                  ]}
                  onPress={() => {
                    setSelectedCategory(key as DeviceCategory);
                    setStep("enter_details");
                  }}
                >
                  <View
                    style={[
                      styles.catIcon,
                      { backgroundColor: `${config.color}20` },
                    ]}
                  >
                    <Feather
                      name={config.icon as keyof typeof Feather.glyphMap}
                      size={20}
                      color={config.color}
                    />
                  </View>
                  <Text
                    style={[styles.catLabel, { color: colors.foreground }]}
                    numberOfLines={2}
                  >
                    {config.label_bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        ) : (
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              style={styles.backRow}
              onPress={() => setStep("select_type")}
            >
              <Feather name="arrow-left" size={16} color={colors.primary} />
              <Text style={[styles.backText, { color: colors.primary }]}>
                {bg.common.back}
              </Text>
            </TouchableOpacity>

            <View style={[styles.field]}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>
                {bg.devices.device_name} *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.input,
                    color: colors.foreground,
                    borderColor: colors.border,
                  },
                ]}
                value={deviceName}
                onChangeText={setDeviceName}
                placeholder="напр. Лампа в хола"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>
                {bg.devices.room}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.roomChips}>
                  {state.rooms.map((room) => (
                    <TouchableOpacity
                      key={room.id}
                      style={[
                        styles.chip,
                        {
                          backgroundColor:
                            selectedRoom === room.id
                              ? colors.primary
                              : colors.card,
                          borderColor:
                            selectedRoom === room.id
                              ? colors.primary
                              : colors.border,
                        },
                      ]}
                      onPress={() => setSelectedRoom(room.id)}
                    >
                      <Text
                        style={{
                          color:
                            selectedRoom === room.id
                              ? "#fff"
                              : colors.mutedForeground,
                          fontSize: 13,
                          fontFamily: "Inter_500Medium",
                        }}
                      >
                        {room.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Advanced toggle — hidden from normal users */}
            <TouchableOpacity
              style={[styles.advancedToggle, { borderColor: colors.border }]}
              onPress={() => setShowAdvanced((v) => !v)}
            >
              <Feather
                name={showAdvanced ? "chevron-up" : "chevron-down"}
                size={16}
                color={colors.mutedForeground}
              />
              <Text style={[styles.advancedLabel, { color: colors.mutedForeground }]}>
                Разширени настройки (за разработчици)
              </Text>
            </TouchableOpacity>

            {showAdvanced && (
              <>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>
                    {bg.devices.ip_address}
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.input,
                        color: colors.foreground,
                        borderColor: colors.border,
                      },
                    ]}
                    value={deviceIP}
                    onChangeText={setDeviceIP}
                    placeholder="192.168.1.x"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>
                    {bg.devices.local_key}
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.input,
                        color: colors.foreground,
                        borderColor: colors.border,
                      },
                    ]}
                    value={deviceKey}
                    onChangeText={setDeviceKey}
                    placeholder="16-символен ключ"
                    placeholderTextColor={colors.mutedForeground}
                    autoCapitalize="none"
                  />
                </View>
              </>
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  saveBtn: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  body: {
    flex: 1,
    padding: 20,
  },
  discoverBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
    marginBottom: 24,
  },
  discoverBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryCard: {
    width: "30%",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    gap: 8,
  },
  catIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  catLabel: {
    fontSize: 12,
    textAlign: "center",
    fontFamily: "Inter_500Medium",
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 20,
  },
  backText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  field: {
    marginBottom: 20,
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "500",
    fontFamily: "Inter_500Medium",
  },
  input: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  hint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  roomChips: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  advancedToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    marginBottom: 4,
    borderTopWidth: 1,
    marginTop: 4,
  },
  advancedLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
