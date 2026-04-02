import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import TuyaConnectModal from "@/components/TuyaConnectModal";
import DebugLogViewer from "@/components/DebugLogViewer";
import { log } from "@/lib/debugLogger";
import bg from "@/constants/i18n";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, updateSettings, disconnectTuya } = useApp();
  const { settings, tuyaAuth } = state;

  const [showTuyaModal, setShowTuyaModal] = useState(false);
  const [showDebugLogs, setShowDebugLogs] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(settings.assistantName);
  const [editingHome, setEditingHome] = useState(false);
  const [draftHome, setDraftHome] = useState(settings.homeName);

  const handleSaveName = useCallback(() => {
    if (draftName.trim()) {
      updateSettings({ assistantName: draftName.trim() });
      log.info("Settings", `Ново name на помощника: ${draftName.trim()}`);
    }
    setEditingName(false);
  }, [draftName, updateSettings]);

  const handleSaveHome = useCallback(() => {
    if (draftHome.trim()) {
      updateSettings({ homeName: draftHome.trim() });
    }
    setEditingHome(false);
  }, [draftHome, updateSettings]);

  const handleDisconnectTuya = useCallback(() => {
    Alert.alert(
      "Прекъсни Tuya",
      "Устройствата ще останат, но облачната синхронизация ще бъде изключена.",
      [
        { text: "Отказ", style: "cancel" },
        { text: "Прекъсни", style: "destructive", onPress: disconnectTuya },
      ]
    );
  }, [disconnectTuya]);

  const topPadding = Platform.OS === "web"
    ? insets.top + 67
    : insets.top + 16;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topPadding,
            paddingBottom: Platform.OS === "web" ? insets.bottom + 34 : insets.bottom + 100,
          },
        ]}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>
          {bg.settings.title}
        </Text>

        {/* ── Помощник ── */}
        <SectionHeader title="Гласов помощник" colors={colors} />

        <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Feather name="cpu" size={18} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>
                Название на помощника
              </Text>
              <Text style={[styles.settingDesc, { color: colors.mutedForeground }]}>
                Командите работят и без да го споменавате
              </Text>
            </View>
          </View>

          {editingName ? (
            <View style={styles.editNameRow}>
              <TextInput
                style={[
                  styles.nameInput,
                  { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border },
                ]}
                value={draftName}
                onChangeText={setDraftName}
                autoFocus
                maxLength={24}
              />
              <TouchableOpacity
                style={[styles.saveChip, { backgroundColor: colors.primary }]}
                onPress={handleSaveName}
              >
                <Text style={styles.saveChipText}>Запази</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditingName(false); setDraftName(settings.assistantName); }}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.nameChip, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}
              onPress={() => { setEditingName(true); setDraftName(settings.assistantName); }}
            >
              <Text style={[styles.nameChipText, { color: colors.primary }]}>
                {settings.assistantName}
              </Text>
              <Feather name="edit-2" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* ── Дом ── */}
        <SectionHeader title="Дом" colors={colors} />

        <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Feather name="home" size={18} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>Название на дома</Text>
            </View>
          </View>
          {editingHome ? (
            <View style={styles.editNameRow}>
              <TextInput
                style={[
                  styles.nameInput,
                  { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border },
                ]}
                value={draftHome}
                onChangeText={setDraftHome}
                autoFocus
                maxLength={40}
              />
              <TouchableOpacity
                style={[styles.saveChip, { backgroundColor: colors.primary }]}
                onPress={handleSaveHome}
              >
                <Text style={styles.saveChipText}>Запази</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditingHome(false); setDraftHome(settings.homeName); }}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.nameChip, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}
              onPress={() => { setEditingHome(true); setDraftHome(settings.homeName); }}
            >
              <Text style={[styles.nameChipText, { color: colors.primary }]}>{settings.homeName}</Text>
              <Feather name="edit-2" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* ── Интеграции ── */}
        <SectionHeader title="Интеграции" colors={colors} />

        <IntegrationCard
          icon="link"
          iconColor="#FF6B00"
          title="Tuya / Smart Life"
          desc={
            tuyaAuth.connected
              ? `Свързан — ${tuyaAuth.region?.toUpperCase() ?? "EU"} регион`
              : "Автоматичен импорт на всички регистрирани устройства"
          }
          connected={tuyaAuth.connected}
          onConnect={() => setShowTuyaModal(true)}
          onDisconnect={handleDisconnectTuya}
          colors={colors}
        />

        <IntegrationCard
          icon="mic"
          iconColor="#00CAFF"
          title="Amazon Alexa"
          desc={
            settings.alexaEnabled
              ? "Активиран — управлявайте Alexa устройствата"
              : "Гласово управление чрез Amazon Alexa"
          }
          connected={settings.alexaEnabled}
          onConnect={() => {
            updateSettings({ alexaEnabled: true });
            Alert.alert(
              "Amazon Alexa",
              "Стъпки за свързване:\n\n1. Отворете приложението Amazon Alexa\n2. Отидете на Skills & Games\n3. Потърсете „Tuya Smart" и го активирайте\n4. Свържете Tuya акаунта си\n5. Кажете: „Alexa, открий устройства"\n\nСлед това всички Tuya устройства ще работят и с Alexa.",
              [{ text: "Разбрах" }]
            );
          }}
          onDisconnect={() => updateSettings({ alexaEnabled: false })}
          colors={colors}
        />

        <IntegrationCard
          icon="zap"
          iconColor="#8B5CF6"
          title="Алисия App"
          desc={
            settings.aliciaEnabled
              ? "Активирана — webhook интеграция"
              : "Автоматизации чрез Алисия App"
          }
          connected={settings.aliciaEnabled}
          onConnect={() => {
            updateSettings({ aliciaEnabled: true });
            Alert.alert(
              "Алисия App",
              "За да свържете Алисия:\n\n1. Отворете Алисия App\n2. Отидете на Настройки → Интеграции\n3. Добавете нов Smart Home webhook\n4. Въведете URL-а на вашия home controller\n\nТова позволява на Алисия да изпраща команди към устройствата ви.",
              [{ text: "Разбрах" }]
            );
          }}
          onDisconnect={() => updateSettings({ aliciaEnabled: false })}
          colors={colors}
        />

        {/* ── Режим ── */}
        <SectionHeader title="Режим на работа" colors={colors} />

        <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ToggleRow
            icon="wifi-off"
            iconColor={colors.primary}
            title="Локален режим (приоритет)"
            desc="Управлявайте устройствата директно в домашната мрежа без интернет"
            value={settings.localMode}
            onChange={(v) => updateSettings({ localMode: v })}
            colors={colors}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <ToggleRow
            icon="cloud"
            iconColor={colors.primary}
            title="Облачна синхронизация"
            desc="Синхронизира статуса на устройствата с Tuya Cloud"
            value={settings.cloudSync}
            onChange={(v) => updateSettings({ cloudSync: v })}
            colors={colors}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <ToggleRow
            icon="bell"
            iconColor={colors.primary}
            title="Известия"
            desc="Push известия при промяна на статуса на устройства"
            value={settings.notificationsEnabled}
            onChange={(v) => updateSettings({ notificationsEnabled: v })}
            colors={colors}
          />
        </View>

        {/* ── Debug ── */}
        <SectionHeader title="Разработка" colors={colors} />

        <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ToggleRow
            icon="terminal"
            iconColor={colors.primary}
            title="Debug режим"
            desc="Показва реални мрежови и системни логове"
            value={settings.debugMode}
            onChange={(v) => updateSettings({ debugMode: v })}
            colors={colors}
          />
        </View>

        {settings.debugMode && (
          <TouchableOpacity
            style={[styles.debugBtn, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}
            onPress={() => setShowDebugLogs(true)}
          >
            <Feather name="terminal" size={18} color={colors.primary} />
            <Text style={[styles.debugBtnText, { color: colors.primary }]}>
              Отвори Debug логове
            </Text>
            <Feather name="chevron-right" size={16} color={colors.primary} />
          </TouchableOpacity>
        )}

        <Text style={[styles.version, { color: colors.mutedForeground }]}>
          Smart Home MoniK v1.0.0 • Local-First • Изцяло на Български
        </Text>
      </ScrollView>

      <TuyaConnectModal visible={showTuyaModal} onClose={() => setShowTuyaModal(false)} />
      {showDebugLogs && <DebugLogViewer onClose={() => setShowDebugLogs(false)} />}
    </View>
  );
}

function SectionHeader({ title, colors }: { title: string; colors: ReturnType<typeof useColors> }) {
  return (
    <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>
      {title.toUpperCase()}
    </Text>
  );
}

function ToggleRow({
  icon,
  iconColor,
  title,
  desc,
  value,
  onChange,
  colors,
}: {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  title: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={[styles.settingIcon, { backgroundColor: `${iconColor}15` }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.settingDesc, { color: colors.mutedForeground }]}>{desc}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: `${colors.primary}80` }}
        thumbColor={value ? colors.primary : colors.mutedForeground}
      />
    </View>
  );
}

function IntegrationCard({
  icon,
  iconColor,
  title,
  desc,
  connected,
  onConnect,
  onDisconnect,
  colors,
}: {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  title: string;
  desc: string;
  connected: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View
      style={[
        styles.integrationCard,
        {
          backgroundColor: colors.card,
          borderColor: connected ? `${iconColor}50` : colors.border,
        },
      ]}
    >
      <View style={styles.settingRow}>
        <View style={[styles.settingIcon, { backgroundColor: `${iconColor}15` }]}>
          <Feather name={icon} size={18} color={iconColor} />
        </View>
        <View style={styles.settingContent}>
          <View style={styles.integrationTitleRow}>
            <Text style={[styles.settingTitle, { color: colors.foreground }]}>{title}</Text>
            {connected && (
              <View style={[styles.connectedBadge, { backgroundColor: `${colors.success}20` }]}>
                <View style={[styles.connectedDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.connectedText, { color: colors.success }]}>Свързан</Text>
              </View>
            )}
          </View>
          <Text style={[styles.settingDesc, { color: colors.mutedForeground }]}>{desc}</Text>
        </View>
      </View>
      <View style={styles.integrationActions}>
        {connected ? (
          <TouchableOpacity
            style={[styles.disconnectBtn, { borderColor: colors.destructive }]}
            onPress={onDisconnect}
          >
            <Text style={[styles.disconnectText, { color: colors.destructive }]}>Прекъсни</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.connectBtn, { backgroundColor: iconColor }]}
            onPress={onConnect}
          >
            <Text style={styles.connectText}>Свържи</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 8 },
  pageTitle: {
    fontSize: 28,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginBottom: 8,
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 4,
    marginLeft: 4,
  },
  settingCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  integrationCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  settingRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  settingContent: { flex: 1 },
  settingTitle: { fontSize: 15, fontWeight: "500", fontFamily: "Inter_500Medium" },
  settingDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 17 },
  divider: { height: 1, marginVertical: 4 },
  editNameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  nameInput: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  saveChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  saveChipText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  nameChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  nameChipText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  integrationTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  connectedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  connectedDot: { width: 6, height: 6, borderRadius: 3 },
  connectedText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  integrationActions: { flexDirection: "row", justifyContent: "flex-end" },
  connectBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  connectText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  disconnectBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
  disconnectText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  debugBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  debugBtnText: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  version: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 16 },
});
