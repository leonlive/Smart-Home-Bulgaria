import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  StyleSheet, Text, View, FlatList, TextInput,
  TouchableOpacity, Platform, Animated,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { parseCommand, generateResponse } from "@/lib/commandParser";
import { voiceService } from "@/lib/voiceRecognition";
import { log } from "@/lib/debugLogger";
import bg from "@/constants/i18n";

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: number;
}

const EXAMPLE_COMMANDS = [
  bg.assistant.example_1,
  bg.assistant.example_2,
  bg.assistant.example_3,
  bg.assistant.example_4,
  bg.assistant.example_5,
];

export default function AssistantScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, toggleDevice, runScene, addCommandRecord } = useApp();
  const assistantName = state.settings.assistantName;

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "0",
      text: `${bg.assistant.greeting} Аз съм ${assistantName}. Пишете команди или натиснете микрофона за гласово управление.`,
      isUser: false,
      timestamp: Date.now(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isListening) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0, duration: 700, useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isListening, pulseAnim]);

  const addMessage = useCallback((text: string, isUser: boolean) => {
    setMessages(prev => [{
      id: Date.now().toString() + Math.random().toString(36).substring(2, 6),
      text, isUser, timestamp: Date.now(),
    }, ...prev]);
  }, []);

  const processCommand = useCallback(async (text: string) => {
    if (!text.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addMessage(text, true);
    setInputText("");
    setIsProcessing(true);
    log.info("Assistant", `Команда: "${text}"`);
    await new Promise(r => setTimeout(r, 350));

    const command = parseCommand(text, assistantName);
    let response = "";
    let success = false;

    switch (command.type) {
      case "turn_on":
      case "turn_off": {
        if (state.devices.length === 0) {
          response = "Нямате добавени устройства. Отидете в Устройства и добавете или свържете Tuya акаунт.";
          break;
        }
        const targetOn = command.type === "turn_on";
        const targets = state.devices.filter(d => {
          const matchRoom = command.roomTarget ? d.room === command.roomTarget : true;
          const matchType = command.deviceTarget ? d.category === command.deviceTarget : true;
          return matchRoom && matchType;
        });
        if (targets.length === 0 && !command.roomTarget && !command.deviceTarget) {
          state.devices.forEach(d => toggleDevice(d.id));
          success = true;
        } else {
          targets.forEach(d => {
            const key = d.dps["switch_led"] !== undefined ? "switch_led" : d.dps["switch_1"] !== undefined ? "switch_1" : "switch";
            if (targetOn !== (d.dps[key] === true)) toggleDevice(d.id);
          });
          success = targets.length > 0;
        }
        response = generateResponse(command, success, undefined, assistantName);
        break;
      }
      case "run_scene": {
        const scene = command.sceneTarget
          ? state.scenes.find(s => s.id === command.sceneTarget || s.name.toLowerCase().includes((command.sceneTarget ?? "").toLowerCase()))
          : null;
        if (scene) {
          runScene(scene.id);
          success = true;
          response = generateResponse(command, true, scene.name, assistantName);
        } else {
          response = `Не намерих сцена. Налични: ${state.scenes.map(s => s.name).join(", ") || "Няма"}`;
        }
        break;
      }
      case "query_devices": {
        if (state.devices.length === 0) {
          response = "Нямате добавени устройства.";
        } else {
          const onCount = state.devices.filter(d => d.dps["switch_led"] === true || d.dps["switch_1"] === true || d.dps["switch"] === true).length;
          response = `Имате ${state.devices.length} устройства. ${onCount > 0 ? `${onCount} са включени.` : "Всички са изключени."}`;
        }
        success = true;
        break;
      }
      case "set_brightness": {
        const lights = state.devices.filter(d => d.category === "light");
        response = lights.length === 0 ? "Нямате лампи." : generateResponse(command, true, undefined, assistantName);
        success = lights.length > 0;
        break;
      }
      case "set_temperature": {
        const t = state.devices.filter(d => ["thermostat","ac","heater"].includes(d.category));
        response = t.length === 0 ? "Нямате климатик или термостат." : generateResponse(command, true, undefined, assistantName);
        success = t.length > 0;
        break;
      }
      default:
        response = bg.assistant.unknown_command;
    }

    setIsProcessing(false);
    addMessage(response, false);
    addCommandRecord({ text, response, success });
  }, [state, assistantName, toggleDevice, runScene, addMessage, addCommandRecord]);

  const handleMicPress = useCallback(() => {
    if (isListening) {
      voiceService.stop();
      setIsListening(false);
      setInterimText("");
      return;
    }
    setVoiceError(null);
    const started = voiceService.start(
      (result) => {
        setInterimText(result.isFinal ? "" : result.transcript);
        if (result.isFinal && result.transcript.trim()) {
          setIsListening(false);
          setInterimText("");
          processCommand(result.transcript);
        }
      },
      (err) => {
        setIsListening(false);
        setInterimText("");
        setVoiceError(err);
      },
      () => { setIsListening(false); setInterimText(""); }
    );
    if (started) {
      setIsListening(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      setVoiceError("Микрофонът не е достъпен. Използвайте клавиатурата или системната диктовка.");
    }
  }, [isListening, processCommand]);

  const topPadding = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.avatar, { backgroundColor: `${colors.primary}15` }]}>
            <Feather name="cpu" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.assistantName, { color: colors.foreground }]}>{assistantName}</Text>
            <Text style={[styles.assistantSub, { color: colors.mutedForeground }]}>
              {isListening ? "Слушам... говорете" : bg.assistant.title}
            </Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: isListening ? `${colors.primary}20` : `${colors.success}15` }]}>
          <View style={[styles.statusDot, { backgroundColor: isListening ? colors.primary : colors.success }]} />
          <Text style={[styles.statusText, { color: isListening ? colors.primary : colors.success }]}>
            {isListening ? "Слушам" : "Готов"}
          </Text>
        </View>
      </View>

      {/* Interim voice text */}
      {interimText !== "" && (
        <View style={[styles.interimBanner, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` }]}>
          <Feather name="mic" size={14} color={colors.primary} />
          <Text style={[styles.interimText, { color: colors.primary }]} numberOfLines={1}>{interimText}</Text>
        </View>
      )}

      {/* Voice error */}
      {voiceError && !isListening && (
        <View style={[styles.voiceError, { backgroundColor: `${colors.destructive}10`, borderColor: `${colors.destructive}25` }]}>
          <Feather name="alert-circle" size={14} color={colors.destructive} />
          <Text style={[styles.voiceErrorText, { color: colors.destructive }]} numberOfLines={2}>{voiceError}</Text>
          <TouchableOpacity onPress={() => setVoiceError(null)}>
            <Feather name="x" size={14} color={colors.destructive} />
          </TouchableOpacity>
        </View>
      )}

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={item => item.id}
        inverted
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={
          <View style={styles.examples}>
            <Text style={[styles.examplesTitle, { color: colors.mutedForeground }]}>ПРИМЕРНИ КОМАНДИ</Text>
            {EXAMPLE_COMMANDS.map((cmd, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.exampleChip, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => processCommand(cmd)}
              >
                <Feather name="chevron-right" size={14} color={colors.primary} />
                <Text style={[styles.exampleText, { color: colors.foreground }]}>{cmd}</Text>
              </TouchableOpacity>
            ))}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[
            styles.bubble,
            item.isUser
              ? [styles.userBubble, { backgroundColor: colors.primary }]
              : [styles.aiBubble, { backgroundColor: colors.card, borderColor: colors.border }],
          ]}>
            {!item.isUser && (
              <View style={[styles.aiIcon, { backgroundColor: `${colors.primary}20` }]}>
                <Feather name="cpu" size={12} color={colors.primary} />
              </View>
            )}
            <Text style={[styles.bubbleText, { color: item.isUser ? "#fff" : colors.foreground }]}>
              {item.text}
            </Text>
          </View>
        )}
      />

      {/* Processing */}
      {isProcessing && (
        <View style={styles.processingRow}>
          <View style={[styles.processingBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.processingText, { color: colors.mutedForeground }]}>
              {assistantName} обработва...
            </Text>
          </View>
        </View>
      )}

      {/* Input bar */}
      <View style={[
        styles.inputBar,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: Platform.OS === "web" ? insets.bottom + 34 : insets.bottom + 8,
        },
      ]}>
        {/* Mic button — large, prominent */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={[
              styles.micBtn,
              {
                backgroundColor: isListening ? colors.primary : `${colors.primary}15`,
                borderColor: isListening ? colors.primary : `${colors.primary}40`,
                borderWidth: 2,
              },
            ]}
            onPress={handleMicPress}
            activeOpacity={0.75}
          >
            <Feather
              name="mic"
              size={22}
              color={isListening ? "#fff" : colors.primary}
            />
          </TouchableOpacity>
        </Animated.View>

        <TextInput
          style={[styles.textInput, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
          value={inputText}
          onChangeText={setInputText}
          placeholder={isListening ? "Говорете..." : bg.assistant.type_command}
          placeholderTextColor={colors.mutedForeground}
          multiline
          onSubmitEditing={() => processCommand(inputText)}
          blurOnSubmit
        />

        <TouchableOpacity
          style={[styles.sendBtn, { backgroundColor: inputText.trim() ? colors.primary : colors.muted }]}
          onPress={() => processCommand(inputText)}
          disabled={!inputText.trim() || isProcessing}
        >
          <Feather name="send" size={18} color={inputText.trim() ? "#fff" : colors.mutedForeground} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  assistantName: { fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold" },
  assistantSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  interimBanner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1 },
  interimText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  voiceError: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: 16, marginTop: 6, padding: 10, borderRadius: 10, borderWidth: 1,
  },
  voiceErrorText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  list: { flex: 1 },
  listContent: { padding: 16, gap: 10 },
  bubble: { maxWidth: "85%", borderRadius: 18, padding: 12, flexDirection: "row", alignItems: "flex-start", gap: 8 },
  userBubble: { alignSelf: "flex-end", borderBottomRightRadius: 6 },
  aiBubble: { alignSelf: "flex-start", borderBottomLeftRadius: 6, borderWidth: 1 },
  aiIcon: { width: 22, height: 22, borderRadius: 8, justifyContent: "center", alignItems: "center", flexShrink: 0 },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22, flex: 1 },
  processingRow: { paddingHorizontal: 16, paddingBottom: 8 },
  processingBubble: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  processingText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  examples: { padding: 16, gap: 8, marginTop: 8 },
  examplesTitle: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 0.5, marginBottom: 4 },
  exampleChip: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  exampleText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  inputBar: {
    flexDirection: "row", alignItems: "flex-end", gap: 8,
    paddingTop: 10, paddingHorizontal: 14, borderTopWidth: 1,
  },
  micBtn: {
    width: 50,
    height: 50,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  textInput: {
    flex: 1, padding: 12, borderRadius: 14, borderWidth: 1,
    fontSize: 15, fontFamily: "Inter_400Regular", maxHeight: 100,
  },
  sendBtn: { width: 46, height: 46, borderRadius: 14, justifyContent: "center", alignItems: "center" },
});
