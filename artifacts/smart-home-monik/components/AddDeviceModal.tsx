import React, { useState, useCallback } from "react";
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ScrollView, Modal, Alert, Switch,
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

type Step = "select_type" | "pairing" | "details";

export default function AddDeviceModal({ visible, onClose }: AddDeviceModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, addDevice } = useApp();

  const [step, setStep] = useState<Step>("select_type");
  const [selectedCategory, setSelectedCategory] = useState<DeviceCategory>("light");
  const [isBlinking, setIsBlinking] = useState<boolean | null>(null);
  const [deviceName, setDeviceName] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(state.rooms[0]?.id ?? "");
  const [deviceIP, setDeviceIP] = useState("");
  const [deviceKey, setDeviceKey] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const reset = useCallback(() => {
    setStep("select_type");
    setSelectedCategory("light");
    setIsBlinking(null);
    setDeviceName("");
    setDeviceIP("");
    setDeviceKey("");
    setShowAdvanced(false);
  }, []);

  const handleClose = useCallback(() => { reset(); onClose(); }, [reset, onClose]);

  const handleAdd = useCallback(() => {
    if (!deviceName.trim()) {
      Alert.alert("Грешка", "Въведете название на устройството");
      return;
    }
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 7);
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

  const config = DEVICE_TYPE_CONFIGS[selectedCategory] ?? DEVICE_TYPE_CONFIGS["light"];
  const categories = Object.entries(DEVICE_TYPE_CONFIGS).filter(([k]) => k !== "unknown");

  const stepTitle: Record<Step, string> = {
    select_type: "Избери тип устройство",
    pairing: "Режим на сдвояване",
    details: "Данни на устройството",
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 16 }]}>

        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleClose}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.foreground }]}>{stepTitle[step]}</Text>
          {step === "details" ? (
            <TouchableOpacity style={styles.headerBtn} onPress={handleAdd}>
              <Text style={[styles.saveText, { color: colors.primary }]}>Запази</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerBtn} />
          )}
        </View>

        {/* Progress dots */}
        <View style={styles.progress}>
          {(["select_type", "pairing", "details"] as Step[]).map((s, i) => (
            <View
              key={s}
              style={[
                styles.progressDot,
                { backgroundColor: s === step ? colors.primary : step === "details" && i < 2 ? `${colors.primary}50` : step === "pairing" && i < 1 ? `${colors.primary}50` : colors.muted },
              ]}
            />
          ))}
        </View>

        {/* ── Step 1: Тип устройство ── */}
        {step === "select_type" && (
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Изберете какъв тип устройство искате да добавите
            </Text>
            <View style={styles.grid}>
              {categories.map(([key, cfg]) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.typeCard,
                    {
                      backgroundColor: selectedCategory === key ? `${cfg.color}15` : colors.card,
                      borderColor: selectedCategory === key ? cfg.color : colors.border,
                      borderWidth: selectedCategory === key ? 2 : 1,
                    },
                  ]}
                  onPress={() => {
                    setSelectedCategory(key as DeviceCategory);
                    setStep("pairing");
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.typeIcon, { backgroundColor: `${cfg.color}20` }]}>
                    <Feather name={cfg.icon as keyof typeof Feather.glyphMap} size={26} color={cfg.color} />
                  </View>
                  <Text style={[styles.typeLabel, { color: colors.foreground }]} numberOfLines={2}>
                    {cfg.label_bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        )}

        {/* ── Step 2: Паринг режим ── */}
        {step === "pairing" && (
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <TouchableOpacity style={styles.backRow} onPress={() => setStep("select_type")}>
              <Feather name="arrow-left" size={16} color={colors.primary} />
              <Text style={[styles.backText, { color: colors.primary }]}>Назад</Text>
            </TouchableOpacity>

            {/* Selected type preview */}
            <View style={[styles.selectedTypeRow, { backgroundColor: `${config.color}10`, borderColor: `${config.color}30` }]}>
              <View style={[styles.typeIcon, { backgroundColor: `${config.color}20` }]}>
                <Feather name={config.icon as keyof typeof Feather.glyphMap} size={22} color={config.color} />
              </View>
              <Text style={[styles.selectedTypeText, { color: config.color }]}>{config.label_bg}</Text>
            </View>

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
              Готово ли е устройството за сдвояване?
            </Text>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Повечето Tuya устройства влизат в режим на сдвояване след задържане на бутона за 5+ секунди — индикаторът мига бързо.
            </Text>

            <View style={styles.blinkOptions}>
              <TouchableOpacity
                style={[
                  styles.blinkCard,
                  {
                    backgroundColor: isBlinking === true ? `${colors.success}15` : colors.card,
                    borderColor: isBlinking === true ? colors.success : colors.border,
                    borderWidth: isBlinking === true ? 2 : 1,
                  },
                ]}
                onPress={() => { setIsBlinking(true); setStep("details"); }}
                activeOpacity={0.7}
              >
                <Feather name="zap" size={28} color={isBlinking === true ? colors.success : colors.mutedForeground} />
                <Text style={[styles.blinkTitle, { color: isBlinking === true ? colors.success : colors.foreground }]}>
                  Да, мига
                </Text>
                <Text style={[styles.blinkDesc, { color: colors.mutedForeground }]}>
                  Устройството мига бързо и е готово
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.blinkCard,
                  {
                    backgroundColor: isBlinking === false ? `${colors.primary}15` : colors.card,
                    borderColor: isBlinking === false ? colors.primary : colors.border,
                    borderWidth: isBlinking === false ? 2 : 1,
                  },
                ]}
                onPress={() => { setIsBlinking(false); }}
                activeOpacity={0.7}
              >
                <Feather name="help-circle" size={28} color={isBlinking === false ? colors.primary : colors.mutedForeground} />
                <Text style={[styles.blinkTitle, { color: isBlinking === false ? colors.primary : colors.foreground }]}>
                  Не мига
                </Text>
                <Text style={[styles.blinkDesc, { color: colors.mutedForeground }]}>
                  Трябва да го нулирате първо
                </Text>
              </TouchableOpacity>
            </View>

            {isBlinking === false && (
              <View style={[styles.infoBox, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}25` }]}>
                <Feather name="info" size={16} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.primary }]}>
                  Задръжте бутона на устройството за 5-10 секунди докато не започне да мига бързо, след което натиснете "Продължи".
                </Text>
              </View>
            )}

            {isBlinking === false && (
              <TouchableOpacity
                style={[styles.continueBtn, { backgroundColor: colors.primary }]}
                onPress={() => setStep("details")}
              >
                <Text style={styles.continueBtnText}>Продължи</Text>
                <Feather name="arrow-right" size={18} color="#fff" />
              </TouchableOpacity>
            )}
          </ScrollView>
        )}

        {/* ── Step 3: Детайли ── */}
        {step === "details" && (
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <TouchableOpacity style={styles.backRow} onPress={() => setStep("pairing")}>
              <Feather name="arrow-left" size={16} color={colors.primary} />
              <Text style={[styles.backText, { color: colors.primary }]}>Назад</Text>
            </TouchableOpacity>

            {/* Selected type + pairing status */}
            <View style={[styles.statusRow, { backgroundColor: `${colors.success}10`, borderColor: `${colors.success}25` }]}>
              <View style={[styles.typeIcon, { backgroundColor: `${config.color}20` }]}>
                <Feather name={config.icon as keyof typeof Feather.glyphMap} size={18} color={config.color} />
              </View>
              <Text style={[styles.statusText, { color: colors.foreground }]}>{config.label_bg}</Text>
              <View style={styles.statusBadge}>
                <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.statusBadgeText, { color: colors.success }]}>Готово за добавяне</Text>
              </View>
            </View>

            {/* Name */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>Название *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                value={deviceName}
                onChangeText={setDeviceName}
                placeholder={`напр. ${config.label_bg} в хола`}
                placeholderTextColor={colors.mutedForeground}
                autoFocus
              />
            </View>

            {/* Room */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>Стая</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chips}>
                  {state.rooms.map((room) => (
                    <TouchableOpacity
                      key={room.id}
                      style={[
                        styles.roomChip,
                        {
                          backgroundColor: selectedRoom === room.id ? colors.primary : colors.card,
                          borderColor: selectedRoom === room.id ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setSelectedRoom(room.id)}
                    >
                      <Text style={{ color: selectedRoom === room.id ? "#fff" : colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>
                        {room.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Advanced */}
            <TouchableOpacity
              style={[styles.advRow, { borderTopColor: colors.border }]}
              onPress={() => setShowAdvanced(v => !v)}
            >
              <Feather name={showAdvanced ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
              <Text style={[styles.advLabel, { color: colors.mutedForeground }]}>
                Разширени (за разработчици)
              </Text>
            </TouchableOpacity>

            {showAdvanced && (
              <>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>IP адрес</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                    value={deviceIP}
                    onChangeText={setDeviceIP}
                    placeholder="192.168.1.x"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>Local Key</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                    value={deviceKey}
                    onChangeText={setDeviceKey}
                    placeholder="16-символен ключ"
                    placeholderTextColor={colors.mutedForeground}
                    autoCapitalize="none"
                  />
                </View>
              </>
            )}

            <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={handleAdd}>
              <Feather name="plus-circle" size={20} color="#fff" />
              <Text style={styles.addBtnText}>Добави устройство</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1,
  },
  headerBtn: { width: 56, alignItems: "center" },
  title: { fontSize: 17, fontWeight: "700", fontFamily: "Inter_700Bold", flex: 1, textAlign: "center" },
  saveText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  progress: { flexDirection: "row", gap: 6, justifyContent: "center", paddingVertical: 10 },
  progressDot: { width: 8, height: 8, borderRadius: 4 },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  hint: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18, marginBottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingBottom: 40 },
  typeCard: {
    width: "30%", borderRadius: 14, padding: 12,
    alignItems: "center", gap: 8, minHeight: 96,
  },
  typeIcon: { width: 50, height: 50, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  typeLabel: { fontSize: 12, textAlign: "center", fontFamily: "Inter_500Medium", lineHeight: 16 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 16 },
  backText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  selectedTypeRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 20,
  },
  selectedTypeText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sectionLabel: { fontSize: 16, fontWeight: "600", fontFamily: "Inter_600SemiBold", marginBottom: 8 },
  blinkOptions: { flexDirection: "row", gap: 12, marginBottom: 16 },
  blinkCard: {
    flex: 1, borderRadius: 14, padding: 16,
    alignItems: "center", gap: 8,
  },
  blinkTitle: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  blinkDesc: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 15 },
  infoBox: {
    flexDirection: "row", alignItems: "flex-start", gap: 10,
    padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 16,
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  continueBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, padding: 16, borderRadius: 14, marginBottom: 20,
  },
  continueBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  statusRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 20,
  },
  statusText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusBadgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  field: { marginBottom: 18, gap: 8 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: { padding: 14, borderRadius: 10, borderWidth: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  chips: { flexDirection: "row", gap: 8 },
  roomChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  advRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingVertical: 12, borderTopWidth: 1, marginBottom: 4,
  },
  advLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  addBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, padding: 16, borderRadius: 14, marginTop: 8, marginBottom: 40,
  },
  addBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
