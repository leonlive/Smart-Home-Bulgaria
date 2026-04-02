import React, { useState, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Dimensions,
  FlatList,
  Animated,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import bg from "@/constants/i18n";

const { width } = Dimensions.get("window");

interface OnboardingSlide {
  id: string;
  icon: string;
  iconColor: string;
  title: string;
  description: string;
}

const slides: OnboardingSlide[] = [
  {
    id: "welcome",
    icon: "home",
    iconColor: "#FF6B00",
    title: bg.onboarding.step1_title,
    description: bg.onboarding.step1_desc,
  },
  {
    id: "discover",
    icon: "wifi",
    iconColor: "#1565C0",
    title: bg.onboarding.step2_title,
    description: bg.onboarding.step2_desc,
  },
  {
    id: "assistant",
    icon: "mic",
    iconColor: "#00897B",
    title: bg.onboarding.step3_title,
    description: bg.onboarding.step3_desc,
  },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { updateSettings, completeOnboarding } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [homeName, setHomeName] = useState("");
  const [assistantName, setAssistantName] = useState("");
  const [showSetup, setShowSetup] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const isLast = currentIndex === slides.length - 1;

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isLast) {
      setShowSetup(true);
    } else {
      const next = currentIndex + 1;
      setCurrentIndex(next);
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
    }
  };

  const handleFinish = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (homeName.trim()) {
      updateSettings({ homeName: homeName.trim() });
    }
    if (assistantName.trim()) {
      updateSettings({ assistantName: assistantName.trim() });
    }
    await completeOnboarding();
    router.replace("/(tabs)/");
  };

  if (showSetup) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + 40,
            paddingBottom: insets.bottom + 20,
          },
        ]}
      >
        <View style={styles.setupContainer}>
          <View
            style={[styles.setupIconBg, { backgroundColor: `${colors.primary}20` }]}
          >
            <Feather name="home" size={40} color={colors.primary} />
          </View>
          <Text style={[styles.setupTitle, { color: colors.foreground }]}>
            {bg.onboarding.home_setup}
          </Text>

          <View style={styles.setupField}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              Как се казва вашият дом?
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
              value={homeName}
              onChangeText={setHomeName}
              placeholder="Моят дом"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>

          <View style={styles.setupField}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              {bg.onboarding.enter_assistant_name}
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
              value={assistantName}
              onChangeText={setAssistantName}
              placeholder={bg.onboarding.default_assistant}
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Можете да го сменяте по-късно от Настройки
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.finishBtn, { backgroundColor: colors.primary }]}
            onPress={handleFinish}
          >
            <Text style={styles.finishBtnText}>{bg.onboarding.get_started}</Text>
            <Feather name="arrow-right" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 20),
        },
      ]}
    >
      <TouchableOpacity
        style={[styles.skipBtn, { top: insets.top + 16 }]}
        onPress={handleFinish}
      >
        <Text style={[styles.skipText, { color: colors.mutedForeground }]}>
          {bg.onboarding.skip}
        </Text>
      </TouchableOpacity>

      <View style={styles.logoRow}>
        <Feather name="home" size={28} color={colors.primary} />
        <Text style={[styles.appName, { color: colors.foreground }]}>
          Smart Home <Text style={{ color: colors.primary }}>MoniK</Text>
        </Text>
      </View>

      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View
              style={[styles.slideIconBg, { backgroundColor: `${item.iconColor}15` }]}
            >
              <Feather
                name={item.icon as keyof typeof Feather.glyphMap}
                size={64}
                color={item.iconColor}
              />
            </View>
            <Text style={[styles.slideTitle, { color: colors.foreground }]}>
              {item.title}
            </Text>
            <Text style={[styles.slideDesc, { color: colors.mutedForeground }]}>
              {item.description}
            </Text>
          </View>
        )}
      />

      <View style={styles.dotsRow}>
        {slides.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor:
                  i === currentIndex ? colors.primary : colors.muted,
                width: i === currentIndex ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      <TouchableOpacity
        style={[styles.nextBtn, { backgroundColor: colors.primary }]}
        onPress={handleNext}
      >
        <Text style={styles.nextBtnText}>
          {isLast ? bg.onboarding.continue : bg.common.next}
        </Text>
        <Feather name="arrow-right" size={20} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },
  skipBtn: {
    position: "absolute",
    right: 20,
    zIndex: 10,
  },
  skipText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 20,
    marginBottom: 20,
  },
  appName: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  slide: {
    alignItems: "center",
    padding: 40,
    gap: 20,
  },
  slideIconBg: {
    width: 140,
    height: 140,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  slideTitle: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    fontFamily: "Inter_700Bold",
    lineHeight: 32,
  },
  slideDesc: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    fontFamily: "Inter_400Regular",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 32,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    width: "80%",
    padding: 18,
    borderRadius: 16,
  },
  nextBtnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  // Setup styles
  setupContainer: {
    flex: 1,
    width: "100%",
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  setupIconBg: {
    width: 100,
    height: 100,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  setupTitle: {
    fontSize: 26,
    fontWeight: "700",
    textAlign: "center",
    fontFamily: "Inter_700Bold",
    marginBottom: 20,
  },
  setupField: {
    width: "100%",
    gap: 6,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  input: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  hint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  finishBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    width: "100%",
    padding: 18,
    borderRadius: 16,
    marginTop: 20,
  },
  finishBtnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
});
