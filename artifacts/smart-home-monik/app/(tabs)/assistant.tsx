import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  Platform,
  Animated,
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
  interim?: boolean;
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
      text: `${bg.assistant.greeting} Аз съм ${assistantName}. Можете да пишете команди или да натиснете микрофона ${voiceService.isSupported() ? "(поддържа се гласово разпознаване)" : "(диктовка чрез клавиатурата)"}`,
      isUser: false,
      timestamp: Date.now(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [interimText, setInterimText] = useState<string>("");
  const flatListRef = useRef<FlatList>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for mic
  useEffect(() => {
    if (isListening) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.2, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0, duration: 600, useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isListening, pulseAnim]);

  const addMessage = useCallback((text: string, isUser: boolean, interim?: boolean) => {
    const msg: Message = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
      text,
      isUser,
      timestamp: Date.now(),
      interim,
    };
    setMessages((prev) => [msg, ...prev]);
  }, []);

  const processCommand = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      addMessage(text, true);
      setInputText("");
      setIsProcessing(true);

      log.info("Assistant", `Команда: "${text}"`);

      await new Promise((r) => setTimeout(r, 400));

      const command = parseCommand(text, assistantName);
      log.info("Assistant", `Разпозната команда: ${command.type}`, command);

      let response = "";
      let success = false;

      switch (command.type) {
        case "turn_on":
        case "turn_off": {
          const targetOn = command.type === "turn_on";
          if (state.devices.length === 0) {
            response = "Нямате добавени устройства. Отидете в раздел Устройства, за да добавите.";
            break;
          }
          const targets = state.devices.filter((d) => {
            const matchRoom = command.roomTarget ? d.room === command.roomTarget : true;
            const matchType = command.deviceTarget ? d.category === command.deviceTarget : true;
            return matchRoom && matchType;
          });
          if (targets.length === 0 && !command.roomTarget && !command.deviceTarget) {
            // All devices
            state.devices.forEach((d) => toggleDevice(d.id));
            success = true;
          } else {
            targets.forEach((d) => {
              const switchKey =
                d.dps["switch_led"] !== undefined
                  ? "switch_led"
                  : d.dps["switch_1"] !== undefined
                  ? "switch_1"
                  : "switch";
              if (targetOn !== (d.dps[switchKey] === true)) {
                toggleDevice(d.id);
              }
            });
            success = targets.length > 0;
          }
          response = generateResponse(command, success, undefined, assistantName);
          log.success("Assistant", response);
          break;
        }
        case "run_scene": {
          const sceneTarget = command.sceneTarget;
          const scene = sceneTarget
            ? state.scenes.find((s) => s.id === sceneTarget || s.name.toLowerCase().includes(sceneTarget.toLowerCase()))
            : null;
          if (scene) {
            runScene(scene.id);
            success = true;
            response = generateResponse(command, true, scene.name, assistantName);
          } else {
            const sceneList = state.scenes.map((s) => s.name).join(", ");
            response = `Не намерих сцена "${sceneTarget ?? ""}". Налични сцени: ${sceneList || "Няма"}`;
          }
          break;
        }
        case "query_devices": {
          const onCount = state.devices.filter(
            (d) => d.dps["switch_led"] === true || d.dps["switch_1"] === true || d.dps["switch"] === true
          ).length;
          if (state.devices.length === 0) {
            response = "Нямате добавени устройства.";
          } else {
            response = `Имате ${state.devices.length} устройства. ${onCount > 0 ? `${onCount} са включени` : "Всички са изключени"}.`;
          }
          success = true;
          break;
        }
        case "set_brightness": {
          const lights = state.devices.filter((d) => d.category === "light");
          if (lights.length === 0) {
            response = "Нямате добавени лампи.";
          } else {
            response = generateResponse(command, true, undefined, assistantName);
            success = true;
          }
          break;
        }
        case "set_temperature": {
          const thermostats = state.devices.filter(
            (d) => d.category === "thermostat" || d.category === "ac" || d.category === "heater"
          );
          if (thermostats.length === 0) {
            response = "Нямате добавен термостат или климатик.";
          } else {
            response = generateResponse(command, true, undefined, assistantName);
            success = true;
          }
          break;
        }
        default:
          response = bg.assistant.unknown_command;
      }

      setIsProcessing(false);
      addMessage(response, false);
      addCommandRecord({ text, response, success });
    },
    [state, assistantName, toggleDevice, runScene, addMessage, addCommandRecord]
  );

  // Voice recognition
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
        addMessage(err, false);
        log.warn("Assistant", "Грешка при гласово разпознаване: " + err);
      },
      () => {
        setIsListening(false);
        setInterimText("");
      }
    );
    if (started) {
      setIsListening(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [isListening, processCommand, addMessage]);

  const topPadding = Platform.OS === "web"
    ? insets.top + 67
    : insets.top + 16;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPadding,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.assistantInfo}>
          <Animated.View
            style={[
              styles.assistantAvatar,
              {
                backgroundColor: isListening ? `${colors.primary}30` : `${colors.primary}15`,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <Feather
              name={isListening ? "mic" : "mic-off"}
              size={22}
              color={colors.primary}
            />
          </Animated.View>
          <View>
            <Text style={[styles.assistantName, { color: colors.foreground }]}>
              {assistantName}
            </Text>
            <Text style={[styles.assistantSub, { color: colors.mutedForeground }]}>
              {isListening
                ? "Слушам... говорете"
                : bg.assistant.title}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: isListening ? `${colors.primary}20` : `${colors.success}15` },
          ]}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isListening ? colors.primary : colors.success },
            ]}
          />
          <Text
            style={[
              styles.statusText,
              { color: isListening ? colors.primary : colors.success },
            ]}
          >
            {isListening ? "Слушам" : "Онлайн"}
          </Text>
        </View>
      </View>

      {/* Interim voice text */}
      {interimText !== "" && (
        <View
          style={[
            styles.interimBanner,
            { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` },
          ]}
        >
          <Feather name="mic" size={14} color={colors.primary} />
          <Text style={[styles.interimText, { color: colors.primary }]} numberOfLines={1}>
            {interimText}
          </Text>
        </View>
      )}

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        inverted
        showsVerticalScrollIndicator={false}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContent}
        ListFooterComponent={
          <View style={styles.examplesSection}>
            <Text style={[styles.examplesTitle, { color: colors.mutedForeground }]}>
              {bg.assistant.examples}
            </Text>
            {EXAMPLE_COMMANDS.map((cmd, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  styles.exampleChip,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() => processCommand(cmd)}
              >
                <Feather name="chevron-right" size={14} color={colors.primary} />
                <Text style={[styles.exampleText, { color: colors.foreground }]}>{cmd}</Text>
              </TouchableOpacity>
            ))}
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.messageBubble,
              item.isUser
                ? [styles.userBubble, { backgroundColor: colors.primary }]
                : [
                    styles.aiBubble,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ],
            ]}
          >
            {!item.isUser && (
              <View
                style={[
                  styles.aiBubbleIcon,
                  { backgroundColor: `${colors.primary}20` },
                ]}
              >
                <Feather name="cpu" size={12} color={colors.primary} />
              </View>
            )}
            <Text
              style={[
                styles.messageText,
                { color: item.isUser ? "#fff" : colors.foreground },
              ]}
            >
              {item.text}
            </Text>
          </View>
        )}
      />

      {/* Processing indicator */}
      {isProcessing && (
        <View style={[styles.processingRow, { backgroundColor: colors.background }]}>
          <View
            style={[
              styles.typingDots,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.typingText, { color: colors.mutedForeground }]}>
              {assistantName} обработва...
            </Text>
          </View>
        </View>
      )}

      {/* Input bar */}
      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom:
              Platform.OS === "web" ? insets.bottom + 34 : insets.bottom + 8,
          },
        ]}
      >
        {/* Voice mic button */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={[
              styles.micBtn,
              {
                backgroundColor: isListening
                  ? colors.primary
                  : `${colors.primary}15`,
                borderColor: isListening ? colors.primary : `${colors.primary}30`,
                borderWidth: 1.5,
              },
            ]}
            onPress={handleMicPress}
          >
            <Feather
              name={isListening ? "mic" : "mic-off"}
              size={20}
              color={isListening ? "#fff" : colors.primary}
            />
          </TouchableOpacity>
        </Animated.View>

        <TextInput
          style={[
            styles.textInput,
            {
              backgroundColor: colors.input,
              color: colors.foreground,
              borderColor: colors.border,
            },
          ]}
          value={inputText}
          onChangeText={setInputText}
          placeholder={
            isListening
              ? "Говорете или пишете..."
              : bg.assistant.type_command
          }
          placeholderTextColor={colors.mutedForeground}
          multiline
          onSubmitEditing={() => processCommand(inputText)}
          blurOnSubmit
        />
        <TouchableOpacity
          style={[
            styles.sendBtn,
            {
              backgroundColor: inputText.trim() ? colors.primary : colors.muted,
            },
          ]}
          onPress={() => processCommand(inputText)}
          disabled={!inputText.trim() || isProcessing}
        >
          <Feather
            name="send"
            size={18}
            color={inputText.trim() ? "#fff" : colors.mutedForeground}
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  assistantInfo: { flexDirection: "row", alignItems: "center", gap: 12 },
  assistantAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  assistantName: { fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold" },
  assistantSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  interimBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  interimText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  messagesList: { flex: 1 },
  messagesContent: { padding: 16, gap: 10 },
  messageBubble: {
    maxWidth: "85%",
    borderRadius: 18,
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  userBubble: { alignSelf: "flex-end", borderBottomRightRadius: 6 },
  aiBubble: { alignSelf: "flex-start", borderBottomLeftRadius: 6, borderWidth: 1 },
  aiBubbleIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  messageText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22, flex: 1 },
  processingRow: { paddingHorizontal: 16, paddingBottom: 8 },
  typingDots: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  typingText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  examplesSection: { padding: 16, gap: 8, marginTop: 8 },
  examplesTitle: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  exampleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  exampleText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingTop: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1,
  },
  micBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: "center",
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 100,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
});
