import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  Platform,
  Linking,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import bg from "@/constants/i18n";

interface SettingsRowProps {
  icon: string;
  iconColor?: string;
  label: string;
  description?: string;
  value?: boolean;
  onToggle?: (v: boolean) => void;
  onPress?: () => void;
  rightText?: string;
  chevron?: boolean;
}

function SettingsRow({
  icon,
  iconColor,
  label,
  description,
  value,
  onToggle,
  onPress,
  rightText,
  chevron,
}: SettingsRowProps) {
  const colors = useColors();
  const effectiveColor = iconColor ?? colors.primary;

  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={onPress}
      disabled={!onPress && onToggle === undefined}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.rowIcon, { backgroundColor: `${effectiveColor}15` }]}>
        <Feather
          name={icon as keyof typeof Feather.glyphMap}
          size={18}
          color={effectiveColor}
        />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
        {description && (
          <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>
            {description}
          </Text>
        )}
      </View>
      {onToggle !== undefined ? (
        <Switch
          value={value ?? false}
          onValueChange={onToggle}
          trackColor={{ false: colors.muted, true: `${colors.primary}60` }}
          thumbColor={value ? colors.primary : colors.mutedForeground}
        />
      ) : rightText ? (
        <Text style={[styles.rightText, { color: colors.mutedForeground }]}>
          {rightText}
        </Text>
      ) : chevron ? (
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      ) : null}
    </TouchableOpacity>
  );
}

function SectionHeader({ title }: { title: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>
      {title}
    </Text>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, updateSettings } = useApp();
  const settings = state.settings;

  const [editingAssistant, setEditingAssistant] = useState(false);
  const [editingHome, setEditingHome] = useState(false);
  const [assistantInput, setAssistantInput] = useState(settings.assistantName);
  const [homeInput, setHomeInput] = useState(settings.homeName);

  const saveAssistantName = () => {
    if (assistantInput.trim()) {
      updateSettings({ assistantName: assistantInput.trim() });
    }
    setEditingAssistant(false);
  };

  const saveHomeName = () => {
    if (homeInput.trim()) {
      updateSettings({ homeName: homeInput.trim() });
    }
    setEditingHome(false);
  };

  const topPadding = Platform.OS === "web"
    ? insets.top + 67
    : insets.top + 16;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          {bg.settings.title}
        </Text>
      </View>

      {/* Home Settings */}
      <SectionHeader title={bg.settings.account} />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {/* Home Name */}
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={[styles.rowIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Feather name="home" size={18} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowLabel, { color: colors.foreground }]}>
              {bg.settings.home_name}
            </Text>
            {editingHome ? (
              <TextInput
                style={[styles.inlineInput, { color: colors.foreground, borderColor: colors.border }]}
                value={homeInput}
                onChangeText={setHomeInput}
                autoFocus
                onBlur={saveHomeName}
                onSubmitEditing={saveHomeName}
              />
            ) : (
              <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>
                {settings.homeName}
              </Text>
            )}
          </View>
          <TouchableOpacity onPress={() => setEditingHome(!editingHome)}>
            <Feather
              name={editingHome ? "check" : "edit-2"}
              size={18}
              color={colors.primary}
            />
          </TouchableOpacity>
        </View>

        {/* Assistant Name */}
        <View style={[styles.row, { borderBottomColor: "transparent" }]}>
          <View style={[styles.rowIcon, { backgroundColor: "#00897B15" }]}>
            <Feather name="mic" size={18} color="#00897B" />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowLabel, { color: colors.foreground }]}>
              {bg.settings.assistant_name}
            </Text>
            {editingAssistant ? (
              <TextInput
                style={[styles.inlineInput, { color: colors.foreground, borderColor: colors.border }]}
                value={assistantInput}
                onChangeText={setAssistantInput}
                autoFocus
                onBlur={saveAssistantName}
                onSubmitEditing={saveAssistantName}
                placeholder={bg.settings.assistant_name_hint}
                placeholderTextColor={colors.mutedForeground}
              />
            ) : (
              <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>
                {settings.assistantName}
              </Text>
            )}
          </View>
          <TouchableOpacity onPress={() => setEditingAssistant(!editingAssistant)}>
            <Feather
              name={editingAssistant ? "check" : "edit-2"}
              size={18}
              color={colors.primary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Network */}
      <SectionHeader title={bg.settings.network} />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SettingsRow
          icon="wifi"
          iconColor="#1565C0"
          label={bg.settings.local_mode}
          description={bg.settings.local_mode_desc}
          value={settings.localMode}
          onToggle={(v) => updateSettings({ localMode: v })}
        />
        <SettingsRow
          icon="cloud"
          iconColor="#00897B"
          label={bg.settings.cloud_sync}
          description={bg.settings.cloud_sync_desc}
          value={settings.cloudSync}
          onToggle={(v) => updateSettings({ cloudSync: v })}
        />
      </View>

      {/* Integrations */}
      <SectionHeader title={bg.settings.integrations} />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SettingsRow
          icon="volume-2"
          iconColor="#232F3E"
          label={bg.settings.alexa}
          description={settings.alexaEnabled ? bg.integrations.alexa_linked : bg.settings.alexa_desc}
          value={settings.alexaEnabled}
          onToggle={(v) => {
            updateSettings({ alexaEnabled: v });
            if (v) {
              Alert.alert(
                "Amazon Alexa",
                "За да свържете Alexa, добавете Tuya Smart или Smart Home MoniK skill в Alexa приложението и активирайте Go-Home интеграция.",
                [{ text: "Ок" }]
              );
            }
          }}
        />
        <SettingsRow
          icon="message-circle"
          iconColor="#8B5CF6"
          label={bg.settings.alicia}
          description={settings.aliciaEnabled ? bg.integrations.alicia_linked : bg.settings.alicia_desc}
          value={settings.aliciaEnabled}
          onToggle={(v) => {
            updateSettings({ aliciaEnabled: v });
            if (v) {
              Alert.alert(
                "Алисия App",
                "Алисия App се свързва чрез webhook. Копирайте webhook URL-а от секция Интеграции.",
                [{ text: "Ок" }]
              );
            }
          }}
        />
        <SettingsRow
          icon="link"
          iconColor="#FF6B00"
          label={bg.settings.tuya_account}
          description={bg.settings.connect_tuya}
          onPress={() =>
            Alert.alert(
              "Tuya акаунт",
              "Влезте в Tuya Developer Platform (iot.tuya.com) и генерирайте API ключ. Въведете го в Настройки → Tuya акаунт.",
              [{ text: "Разбрах" }]
            )
          }
          chevron
        />
      </View>

      {/* Notifications */}
      <SectionHeader title={bg.settings.notifications} />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SettingsRow
          icon="bell"
          iconColor="#FF6B00"
          label={bg.settings.push_notifications}
          value={settings.notificationsEnabled}
          onToggle={(v) => updateSettings({ notificationsEnabled: v })}
        />
        <SettingsRow
          icon="alert-triangle"
          iconColor="#E53935"
          label={bg.settings.device_alerts}
          value={settings.notificationsEnabled}
          onToggle={(v) => updateSettings({ notificationsEnabled: v })}
        />
      </View>

      {/* About */}
      <SectionHeader title={bg.settings.about} />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SettingsRow
          icon="info"
          iconColor="#6B7A8D"
          label={bg.settings.version}
          rightText="1.0.0"
        />
        <SettingsRow
          icon="help-circle"
          iconColor="#6B7A8D"
          label={bg.settings.help}
          onPress={() =>
            Alert.alert("Помощ", "Smart Home MoniK е local-first smart home приложение. Работи изцяло в домашната ви мрежа без нужда от облак.")
          }
          chevron
        />
        <SettingsRow
          icon="shield"
          iconColor="#6B7A8D"
          label={bg.settings.privacy}
          chevron
        />
      </View>

      <View style={{ height: Platform.OS === "web" ? insets.bottom + 34 : insets.bottom + 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 8,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  rowContent: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  rowDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  rightText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  inlineInput: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    borderBottomWidth: 1,
    paddingVertical: 2,
    marginTop: 2,
  },
});
