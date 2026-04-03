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
  Modal,
  FlatList,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import TuyaConnectModal from "@/components/TuyaConnectModal";
import DebugLogViewer from "@/components/DebugLogViewer";
import bg from "@/constants/i18n";

// ─── Алисия интеграции — 30+ приложения ──────────────────────────────────────
const ALICIA_APPS = [
  { id: "smartlife", name: "Smart Life / Tuya", icon: "link", color: "#FF6B00", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Smart Life\n3. Влезте с вашия Smart Life акаунт\n4. Устройствата се импортират автоматично" },
  { id: "alexa", name: "Amazon Alexa", icon: "mic", color: "#00CAFF", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Amazon Alexa\n3. Влезте с Amazon акаунта си\n4. Alexa устройствата се добавят автоматично" },
  { id: "google", name: "Google Home", icon: "home", color: "#4285F4", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Google Home\n3. Влезте с Google акаунта си\n4. Google Home устройствата се синхронизират" },
  { id: "homekit", name: "Apple HomeKit", icon: "smartphone", color: "#555555", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > HomeKit\n3. Сканирайте HomeKit кода\n4. HomeKit устройствата се добавят" },
  { id: "philips", name: "Philips Hue", icon: "sun", color: "#FFD700", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Philips Hue\n3. Натиснете бутона на Hue Bridge\n4. Лампите се импортират автоматично" },
  { id: "ikea", name: "IKEA Tradfri", icon: "zap", color: "#0058A3", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > IKEA\n3. Сканирайте кода на Gateway\n4. IKEA устройствата се синхронизират" },
  { id: "xiaomi", name: "Xiaomi Mi Home", icon: "cpu", color: "#FF6900", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Mi Home\n3. Влезте с Mi акаунта си\n4. Mi устройствата се добавят" },
  { id: "samsung", name: "Samsung SmartThings", icon: "layers", color: "#1428A0", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > SmartThings\n3. Влезте с Samsung акаунта си\n4. SmartThings устройствата се синхронизират" },
  { id: "yeelight", name: "Yeelight", icon: "sun", color: "#FFCC00", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Yeelight\n3. Влезте с Mi акаунта си\n4. Yeelight лампите се добавят" },
  { id: "ewelink", name: "Sonoff eWeLink", icon: "toggle-right", color: "#E74C3C", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > eWeLink\n3. Влезте с eWeLink акаунта си\n4. Sonoff устройствата се импортират" },
  { id: "wiz", name: "WiZ Connected", icon: "sun", color: "#00B4D8", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > WiZ\n3. Влезте с WiZ акаунта си\n4. WiZ лампите се добавят" },
  { id: "lifx", name: "LIFX", icon: "sun", color: "#E91E63", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > LIFX\n3. Влезте с LIFX акаунта си\n4. LIFX устройствата се синхронизират" },
  { id: "nuki", name: "Nuki Smart Lock", icon: "lock", color: "#00897B", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Nuki\n3. Влезте с Nuki акаунта си\n4. Nuki катинарите се добавят" },
  { id: "kasa", name: "TP-Link Kasa", icon: "zap", color: "#1A73E8", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Kasa\n3. Влезте с TP-Link акаунта си\n4. Kasa устройствата се импортират" },
  { id: "meross", name: "Meross", icon: "plug", color: "#43A047", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Meross\n3. Влезте с Meross акаунта си\n4. Meross устройствата се добавят" },
  { id: "shelly", name: "Shelly", icon: "cpu", color: "#4CAF50", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Shelly\n3. Въведете IP на Shelly Cloud\n4. Shelly устройствата се синхронизират" },
  { id: "homeassistant", name: "Home Assistant", icon: "home", color: "#41BDF5", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Home Assistant\n3. Въведете URL на вашия HA инстанс\n4. HA устройствата се импортират" },
  { id: "domoticz", name: "Domoticz", icon: "server", color: "#FF6F00", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Domoticz\n3. Въведете URL на Domoticz\n4. Domoticz устройствата се добавят" },
  { id: "openhab", name: "openHAB", icon: "box", color: "#F5A623", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > openHAB\n3. Въведете URL на openHAB\n4. openHAB устройствата се синхронизират" },
  { id: "fibaro", name: "Fibaro", icon: "circle", color: "#FF8C00", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Fibaro\n3. Въведете данните на Fibaro Hub\n4. Fibaro устройствата се добавят" },
  { id: "vera", name: "Vera", icon: "shield", color: "#6200EA", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Vera\n3. Влезте с Vera акаунта си\n4. Vera устройствата се синхронизират" },
  { id: "wemo", name: "Belkin WeMo", icon: "plug", color: "#009688", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > WeMo\n3. WeMo устройствата се намират в локалната мрежа автоматично" },
  { id: "nanoleaf", name: "Nanoleaf", icon: "triangle", color: "#76FF03", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Nanoleaf\n3. Натиснете On/Off бутона на Nanoleaf\n4. Панелите се добавят" },
  { id: "switchbot", name: "SwitchBot", icon: "toggle-left", color: "#FF5722", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > SwitchBot\n3. Влезте с SwitchBot акаунта си\n4. SwitchBot устройствата се импортират" },
  { id: "ring", name: "Ring", icon: "bell", color: "#1565C0", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Ring\n3. Влезте с Ring акаунта си\n4. Ring камери и звънци се добавят" },
  { id: "nest", name: "Google Nest", icon: "thermometer", color: "#43A047", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Google Nest\n3. Влезте с Google акаунта си\n4. Nest устройствата се синхронизират" },
  { id: "ecobee", name: "ecobee", icon: "thermometer", color: "#00BFA5", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > ecobee\n3. Влезте с ecobee акаунта си\n4. Ecobee термостатите се добавят" },
  { id: "lutron", name: "Lutron Caseta", icon: "sun", color: "#FF8F00", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Lutron\n3. Натиснете бутона на Lutron Smart Bridge\n4. Lutron устройствата се синхронизират" },
  { id: "zwave", name: "Z-Wave (Hub)", icon: "radio", color: "#7B1FA2", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Z-Wave\n3. Въведете данните на Z-Wave hub\n4. Z-Wave устройствата се добавят" },
  { id: "zigbee", name: "Zigbee2MQTT", icon: "radio", color: "#795548", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Zigbee\n3. Въведете MQTT broker данните\n4. Zigbee устройствата се импортират" },
  { id: "ifttt", name: "IFTTT", icon: "zap", color: "#222222", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > IFTTT\n3. Влезте с IFTTT акаунта си\n4. IFTTT автоматизациите се синхронизират" },
  { id: "homey", name: "Homey", icon: "home", color: "#FF3300", steps: "1. Отворете Алисия App\n2. Настройки > Интеграции > Homey\n3. Влезте с Homey акаунта си\n4. Homey устройствата се добавят" },
];

// ─── Tuya third-party партньори ───────────────────────────────────────────────
const TUYA_PARTNERS = [
  { id: "alexa", name: "Amazon Alexa", icon: "mic", color: "#00CAFF", steps: "1. Отворете Amazon Alexa App\n2. Отидете на More > Skills & Games\n3. Потърсете 'Smart Life' и го активирайте\n4. Влезте с вашия Smart Life / Tuya акаунт\n5. Кажете: 'Alexa, discover my devices'" },
  { id: "google", name: "Google Home", icon: "home", color: "#4285F4", steps: "1. Отворете Google Home App\n2. Натиснете + > Set up device\n3. Изберете 'Works with Google'\n4. Потърсете 'Smart Life' и влезте\n5. Устройствата се добавят автоматично" },
  { id: "smartthings", name: "Samsung SmartThings", icon: "layers", color: "#1428A0", steps: "1. Отворете SmartThings App\n2. Натиснете + > Partner device\n3. Изберете 'Smart Life'\n4. Влезте с Tuya акаунта си\n5. Устройствата се синхронизират" },
  { id: "homekit", name: "Apple HomeKit / Siri", icon: "smartphone", color: "#555555", steps: "1. Използвайте Tuya Gateway с HomeKit поддръжка\n2. Сканирайте HomeKit QR кода от Gateway\n3. Устройствата се добавят в Home App\n4. Работят с Siri автоматично" },
  { id: "homeassistant", name: "Home Assistant", icon: "home", color: "#41BDF5", steps: "1. В Home Assistant добавете Tuya integration\n2. Въведете Tuya IoT Platform API ключовете\n3. Или използвайте Local Tuya за LAN управление\n4. Устройствата се импортират автоматично" },
  { id: "ifttt", name: "IFTTT", icon: "zap", color: "#222222", steps: "1. Отворете IFTTT App\n2. Натиснете + > Add service\n3. Потърсете 'Smart Life' и влезте\n4. Създайте автоматизации с If This Then That" },
];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, updateSettings, disconnectTuya } = useApp();
  const { settings, tuyaAuth } = state;

  const [showTuyaModal, setShowTuyaModal] = useState(false);
  const [showDebugLogs, setShowDebugLogs] = useState(false);
  const [showAliciaApps, setShowAliciaApps] = useState(false);
  const [showTuyaPartners, setShowTuyaPartners] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(settings.assistantName);
  const [editingHome, setEditingHome] = useState(false);
  const [draftHome, setDraftHome] = useState(settings.homeName);

  const handleSaveName = useCallback(() => {
    if (draftName.trim()) updateSettings({ assistantName: draftName.trim() });
    setEditingName(false);
  }, [draftName, updateSettings]);

  const handleSaveHome = useCallback(() => {
    if (draftHome.trim()) updateSettings({ homeName: draftHome.trim() });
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

  const showAppSteps = (appName: string, steps: string) => {
    Alert.alert(appName, steps, [{ text: "Разбрах" }]);
  };

  const topPadding = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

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
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.row}>
            <IconBox icon="cpu" color={colors.primary} colors={colors} />
            <View style={styles.textBlock}>
              <Text style={[styles.title, { color: colors.foreground }]}>Название на помощника</Text>
              <Text style={[styles.desc, { color: colors.mutedForeground }]}>
                По подразбиране: Мони
              </Text>
            </View>
          </View>
          {editingName ? (
            <View style={styles.editRow}>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                value={draftName}
                onChangeText={setDraftName}
                autoFocus
                maxLength={24}
              />
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSaveName}>
                <Text style={styles.saveBtnText}>Запази</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditingName(false); setDraftName(settings.assistantName); }}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.chip, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}
              onPress={() => { setEditingName(true); setDraftName(settings.assistantName); }}
            >
              <Text style={[styles.chipText, { color: colors.primary }]}>{settings.assistantName}</Text>
              <Feather name="edit-2" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.row}>
            <IconBox icon="home" color={colors.primary} colors={colors} />
            <View style={styles.textBlock}>
              <Text style={[styles.title, { color: colors.foreground }]}>Название на дома</Text>
            </View>
          </View>
          {editingHome ? (
            <View style={styles.editRow}>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                value={draftHome}
                onChangeText={setDraftHome}
                autoFocus
                maxLength={40}
              />
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSaveHome}>
                <Text style={styles.saveBtnText}>Запази</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditingHome(false); setDraftHome(settings.homeName); }}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.chip, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}
              onPress={() => { setEditingHome(true); setDraftHome(settings.homeName); }}
            >
              <Text style={[styles.chipText, { color: colors.primary }]}>{settings.homeName}</Text>
              <Feather name="edit-2" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* ── Tuya / Smart Life ── */}
        <SectionHeader title="Tuya / Smart Life" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: tuyaAuth.connected ? `${colors.success}50` : colors.border }]}>
          <View style={styles.row}>
            <IconBox icon="link" color="#FF6B00" colors={colors} />
            <View style={styles.textBlock}>
              <View style={styles.titleRow}>
                <Text style={[styles.title, { color: colors.foreground }]}>Tuya / Smart Life акаунт</Text>
                {tuyaAuth.connected && <ConnectedBadge colors={colors} />}
              </View>
              <Text style={[styles.desc, { color: colors.mutedForeground }]}>
                {tuyaAuth.connected
                  ? `Свързан — ${tuyaAuth.region?.toUpperCase() ?? "EU"} регион • автоматичен импорт`
                  : "Влезте с вашия Smart Life / Tuya акаунт за автоматичен импорт на всички устройства"}
              </Text>
            </View>
          </View>
          <View style={styles.actions}>
            {tuyaAuth.connected ? (
              <TouchableOpacity style={[styles.outlineBtn, { borderColor: colors.destructive }]} onPress={handleDisconnectTuya}>
                <Text style={[styles.outlineBtnText, { color: colors.destructive }]}>Прекъсни</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.solidBtn, { backgroundColor: "#FF6B00" }]} onPress={() => setShowTuyaModal(true)}>
                <Feather name="log-in" size={15} color="#fff" />
                <Text style={styles.solidBtnText}>Влез в акаунта</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Tuya Third-Party партньори */}
        <TouchableOpacity
          style={[styles.expandCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => setShowTuyaPartners(true)}
          activeOpacity={0.7}
        >
          <View style={styles.row}>
            <IconBox icon="share-2" color="#FF6B00" colors={colors} />
            <View style={styles.textBlock}>
              <Text style={[styles.title, { color: colors.foreground }]}>Свържи с трети системи</Text>
              <Text style={[styles.desc, { color: colors.mutedForeground }]}>
                Alexa, Google Home, SmartThings, HomeKit, Home Assistant...
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </View>
        </TouchableOpacity>

        {/* ── Алисия App ── */}
        <SectionHeader title="Алисия App интеграции" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.row}>
            <IconBox icon="zap" color="#8B5CF6" colors={colors} />
            <View style={styles.textBlock}>
              <Text style={[styles.title, { color: colors.foreground }]}>Алисия App</Text>
              <Text style={[styles.desc, { color: colors.mutedForeground }]}>
                Свържете устройства от всяко инсталирано приложение
              </Text>
            </View>
          </View>
          <Text style={[styles.infoText, { color: colors.mutedForeground, borderColor: `${colors.primary}20`, backgroundColor: `${colors.primary}08` }]}>
            Алисия App разпознава автоматично инсталираните Smart Home приложения и предлага директна интеграция.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.expandCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => setShowAliciaApps(true)}
          activeOpacity={0.7}
        >
          <View style={styles.row}>
            <IconBox icon="grid" color="#8B5CF6" colors={colors} />
            <View style={styles.textBlock}>
              <Text style={[styles.title, { color: colors.foreground }]}>
                {ALICIA_APPS.length}+ съвместими приложения
              </Text>
              <Text style={[styles.desc, { color: colors.mutedForeground }]}>
                Smart Life, Alexa, Google, Hue, IKEA, Xiaomi, Shelly и още...
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </View>
        </TouchableOpacity>

        {/* ── Режим на работа ── */}
        <SectionHeader title="Режим на работа" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ToggleRow
            icon="wifi-off"
            iconColor={colors.primary}
            title="Локален режим (приоритет)"
            desc="Директно управление в домашната мрежа без интернет"
            value={settings.localMode}
            onChange={(v) => updateSettings({ localMode: v })}
            colors={colors}
          />
          <Divider colors={colors} />
          <ToggleRow
            icon="cloud"
            iconColor={colors.primary}
            title="Облачна синхронизация"
            desc="Синхронизира статуса с Tuya Cloud"
            value={settings.cloudSync}
            onChange={(v) => updateSettings({ cloudSync: v })}
            colors={colors}
          />
          <Divider colors={colors} />
          <ToggleRow
            icon="bell"
            iconColor={colors.primary}
            title="Известия"
            desc="Push известия при промяна на устройства"
            value={settings.notificationsEnabled}
            onChange={(v) => updateSettings({ notificationsEnabled: v })}
            colors={colors}
          />
        </View>

        {/* ── Debug (само по избор) ── */}
        <SectionHeader title="Разработка" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ToggleRow
            icon="terminal"
            iconColor={colors.mutedForeground}
            title="Debug режим"
            desc="Изключен по подразбиране — само за разработка"
            value={settings.debugMode}
            onChange={(v) => updateSettings({ debugMode: v })}
            colors={colors}
          />
        </View>

        {settings.debugMode && (
          <TouchableOpacity
            style={[styles.expandCard, { backgroundColor: `${colors.primary}08`, borderColor: `${colors.primary}25` }]}
            onPress={() => setShowDebugLogs(true)}
          >
            <View style={styles.row}>
              <IconBox icon="terminal" color={colors.primary} colors={colors} />
              <View style={styles.textBlock}>
                <Text style={[styles.title, { color: colors.primary }]}>Системни логове</Text>
                <Text style={[styles.desc, { color: colors.mutedForeground }]}>Мрежови и системни съобщения</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.primary} />
            </View>
          </TouchableOpacity>
        )}

        <Text style={[styles.version, { color: colors.mutedForeground }]}>
          Smart Home MoniK v1.0.0{"\n"}Local-First • Изцяло на Български
        </Text>
      </ScrollView>

      {/* ── Modals ── */}
      <TuyaConnectModal visible={showTuyaModal} onClose={() => setShowTuyaModal(false)} />
      {showDebugLogs && <DebugLogViewer onClose={() => setShowDebugLogs(false)} />}

      {/* Алисия Apps Modal */}
      <AppsModal
        visible={showAliciaApps}
        onClose={() => setShowAliciaApps(false)}
        title="Алисия App — съвместими приложения"
        apps={ALICIA_APPS}
        onSelect={(app) => {
          setShowAliciaApps(false);
          showAppSteps(app.name, app.steps);
        }}
        colors={colors}
      />

      {/* Tuya Partners Modal */}
      <AppsModal
        visible={showTuyaPartners}
        onClose={() => setShowTuyaPartners(false)}
        title="Tuya — трети системи"
        apps={TUYA_PARTNERS}
        onSelect={(app) => {
          setShowTuyaPartners(false);
          showAppSteps(app.name, app.steps);
        }}
        colors={colors}
      />
    </View>
  );
}

// ─── AppsModal ────────────────────────────────────────────────────────────────
function AppsModal({
  visible,
  onClose,
  title,
  apps,
  onSelect,
  colors,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  apps: typeof ALICIA_APPS;
  onSelect: (app: (typeof ALICIA_APPS)[0]) => void;
  colors: ReturnType<typeof useColors>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.modalContainer, { backgroundColor: colors.background, paddingTop: insets.top + 16 }]}>
        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.modalClose}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
        <FlatList
          data={apps}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 20 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.appRow, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => onSelect(item)}
              activeOpacity={0.7}
            >
              <View style={[styles.appIcon, { backgroundColor: `${item.color}18` }]}>
                <Feather name={item.icon as any} size={20} color={item.color} />
              </View>
              <Text style={[styles.appName, { color: colors.foreground }]}>{item.name}</Text>
              <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function SectionHeader({ title, colors }: { title: string; colors: ReturnType<typeof useColors> }) {
  return <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>;
}

function IconBox({ icon, color, colors }: { icon: keyof typeof Feather.glyphMap; color: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.iconBox, { backgroundColor: `${color}15` }]}>
      <Feather name={icon} size={18} color={color} />
    </View>
  );
}

function ConnectedBadge({ colors }: { colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.badge, { backgroundColor: `${colors.success}20` }]}>
      <View style={[styles.badgeDot, { backgroundColor: colors.success }]} />
      <Text style={[styles.badgeText, { color: colors.success }]}>Свързан</Text>
    </View>
  );
}

function Divider({ colors }: { colors: ReturnType<typeof useColors> }) {
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

function ToggleRow({
  icon, iconColor, title, desc, value, onChange, colors,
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
      <IconBox icon={icon} color={iconColor} colors={colors} />
      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.desc, { color: colors.mutedForeground }]}>{desc}</Text>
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

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 8 },
  pageTitle: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 8 },
  sectionHeader: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 16, marginBottom: 4, marginLeft: 4 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  expandCard: { borderRadius: 16, borderWidth: 1, padding: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  textBlock: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center", flexShrink: 0 },
  title: { fontSize: 15, fontWeight: "500", fontFamily: "Inter_500Medium" },
  desc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 17 },
  divider: { height: 1, marginVertical: 4 },
  editRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  input: { flex: 1, padding: 10, borderRadius: 10, borderWidth: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  saveBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  saveBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  chip: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, marginTop: 4 },
  chipText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  actions: { flexDirection: "row", justifyContent: "flex-end" },
  solidBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  solidBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  outlineBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
  outlineBtnText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  infoText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19, padding: 12, borderRadius: 10, borderWidth: 1 },
  version: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 16, lineHeight: 18 },
  // Modal
  modalContainer: { flex: 1 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold", flex: 1 },
  modalClose: { padding: 4 },
  appRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  appIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  appName: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
});
