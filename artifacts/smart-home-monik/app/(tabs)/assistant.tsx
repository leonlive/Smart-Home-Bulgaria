import React, { useState, useRef, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  Platform,
  Animated,
  Easing,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { parseCommand, generateResponse } from "@/lib/commandParser";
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
      text: `${bg.assistant.greeting} Аз съм ${assistantName}.`,
      isUser: false,
      timestamp: Date.now(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const addMessage = useCallback((text: string, isUser: boolean) => {
    const msg: Message = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
      text,
      isUser,
      timestamp: Date.now(),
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

      // Simulate processing delay
      await new Promise((r) => setTimeout(r, 600));

      const command = parseCommand(text, assistantName);
      let response = "";
      let success = false;

      try {
        switch (command.type) {
          case "turn_on":
          case "turn_off": {
            const targetOn = command.type === "turn_on";
            if (!command.deviceTarget && !command.roomTarget) {
              // All devices
              state.devices.forEach((d) => {
                const switchKey = d.dps["switch_led"] !== undefined
                  ? "switch_led"
                  : d.dps["switch_1"] !== undefined
                  ? "switch_1"
                  : "switch";
                if (targetOn !== (d.dps[switchKey] === true)) {
                  toggleDevice(d.id);
                }
              });
              success = true;
            } else {
              const targets = state.devices.filter((d) => {
                const matchRoom = command.roomTarget ? d.room === command.roomTarget : true;
                const matchType = command.deviceTarget ? d.category === command.deviceTarget : true;
                return matchRoom && matchType;
              });
              targets.forEach((d) => {
                const switchKey = d.dps["switch_led"] !== undefined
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
            break;
          }

          case "run_scene": {
            if (command.sceneTarget) {
              const scene = state.scenes.find((s) => s.id === command.sceneTarget);
              if (scene) {
                runScene(scene.id);
                success = true;
                response = generateResponse(command, true, undefined, assistantName);
              } else {
                response = "Не намерих такава сцена.";
              }
            } else {
              response = "Коя сцена да активирам?";
            }
            break;
          }

          case "query_devices": {
            const onCount = state.devices.filter(
              (d) => d.dps["switch_led"] === true || d.dps["switch_1"] === true || d.dps["switch"] === true
            ).length;
            response = `Имате ${state.devices.length} устройства. ${onCount} са включени в момента.`;
            success = true;
            break;
          }

          case "set_brightness": {
            const lightDevices = state.devices.filter((d) => d.category === "light");
            if (lightDevices.length > 0) {
              response = generateResponse(command, true, undefined, assistantName);
              success = true;
            } else {
              response = "Нямате добавени лампи.";
            }
            break;
          }

          case "set_temperature": {
            response = generateResponse(command, true, undefined, assistantName);
            success = true;
            break;
          }

          default:
            response = bg.assistant.unknown_command;
        }
      } catch {
        response = bg.assistant.error;
      }

      setIsProcessing(false);
      addMessage(response, false);
      addCommandRecord({ text, response, success });
    },
    [state, assistantName, toggleDevice, runScene, addMessage, addCommandRecord]
  );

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
          <View
            style={[styles.assistantAvatar, { backgroundColor: `${colors.primary}20` }]}
          >
            <Feather name="mic" size={22} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.assistantName, { color: colors.foreground }]}>
              {assistantName}
            </Text>
            <Text style={[styles.assistantSub, { color: colors.mutedForeground }]}>
              {bg.assistant.title}
            </Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${colors.success}20` }]}>
          <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.statusText, { color: colors.success }]}>Онлайн</Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        inverted
        showsVerticalScrollIndicator={false}
        style={styles.messagesList}
        contentContainerStyle={[
          styles.messagesContent,
          { paddingBottom: 12 },
        ]}
        ListFooterComponent={
          <View style={styles.examplesSection}>
            <Text style={[styles.examplesTitle, { color: colors.mutedForeground }]}>
              {bg.assistant.examples}
            </Text>
            {EXAMPLE_COMMANDS.map((cmd, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.exampleChip, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => processCommand(cmd)}
              >
                <Feather name="chevron-right" size={14} color={colors.primary} />
                <Text style={[styles.exampleText, { color: colors.foreground }]}>
                  {cmd}
                </Text>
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
                : [styles.aiBubble, { backgroundColor: colors.card, borderColor: colors.border }],
            ]}
          >
            {!item.isUser && (
              <View
                style={[styles.aiBubbleIcon, { backgroundColor: `${colors.primary}20` }]}
              >
                <Feather name="mic" size={12} color={colors.primary} />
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
          <View style={[styles.typingDots, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.typingText, { color: colors.mutedForeground }]}>
              {assistantName} {bg.assistant.processing}
            </Text>
          </View>
        </View>
      )}

      {/* Input */}
      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: Platform.OS === "web"
              ? insets.bottom + 34
              : insets.bottom + 8,
          },
        ]}
      >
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
          placeholder={bg.assistant.type_command}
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
    paddingBottom: 16,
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
  assistantName: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  assistantSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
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
  userBubble: {
    alignSelf: "flex-end",
    borderBottomRightRadius: 6,
  },
  aiBubble: {
    alignSelf: "flex-start",
    borderBottomLeftRadius: 6,
    borderWidth: 1,
  },
  aiBubbleIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  messageText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    flex: 1,
  },
  processingRow: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingDots: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  typingText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  examplesSection: {
    padding: 16,
    gap: 8,
    marginTop: 8,
  },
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
  exampleText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingTop: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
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
