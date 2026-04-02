/**
 * Tuya Connect Modal
 * Потребителят влиза с email/парола от Tuya / Smart Life акаунт.
 * Без developer console. Без API ключове.
 * След вход — автоматичен import на всички регистрирани устройства.
 */
import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { tuyaCloudLogin, getTuyaDevices, TUYA_REGIONS } from "@/lib/tuyaCloud";
import { log } from "@/lib/debugLogger";

interface TuyaConnectModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function TuyaConnectModal({ visible, onClose }: TuyaConnectModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { connectTuya, importTuyaDevices } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [region, setRegion] = useState("eu");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<"login" | "importing" | "done">("login");
  const [importedCount, setImportedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = useCallback(async () => {
    if (!email.trim() || !password.trim()) {
      setError("Въведете email и парола");
      return;
    }
    setError(null);
    setStep("importing");

    try {
      log.info("TuyaConnect", `Опит за вход: ${email}, регион: ${region}`);
      const auth = await tuyaCloudLogin(email.trim(), password, region);
      connectTuya(auth);

      log.info("TuyaConnect", "Зареждане на устройства...");
      const devices = await getTuyaDevices(auth);
      importTuyaDevices(devices);
      setImportedCount(devices.length);
      setStep("done");
    } catch (err) {
      log.error("TuyaConnect", "Грешка при вход", err);
      setError(err instanceof Error ? err.message : "Неуспешно влизане");
      setStep("login");
    }
  }, [email, password, region, connectTuya, importTuyaDevices]);

  const handleClose = useCallback(() => {
    setStep("login");
    setError(null);
    onClose();
  }, [onClose]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20),
          },
        ]}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={handleClose}>
            <Feather name="x" size={24} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Свърже с Tuya / Smart Life
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === "login" && (
            <>
              {/* App icon area */}
              <View style={styles.logoArea}>
                <View style={[styles.logoBox, { backgroundColor: "#FF6B0015" }]}>
                  <Text style={styles.logoText}>Tuya</Text>
                  <Text style={[styles.logoSub, { color: colors.mutedForeground }]}>
                    Smart Life
                  </Text>
                </View>
                <Text style={[styles.loginDesc, { color: colors.mutedForeground }]}>
                  Влезте с вашия Tuya или Smart Life акаунт. Всички ваши устройства ще бъдат импортирани автоматично.
                </Text>
              </View>

              {/* Region selector */}
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Регион на акаунта
              </Text>
              <View style={styles.regionRow}>
                {Object.entries(TUYA_REGIONS).map(([key, r]) => (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.regionChip,
                      {
                        backgroundColor: region === key ? colors.primary : colors.card,
                        borderColor: region === key ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setRegion(key)}
                  >
                    <Text
                      style={[
                        styles.regionLabel,
                        { color: region === key ? "#fff" : colors.mutedForeground },
                      ]}
                    >
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Email */}
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Email
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border },
                ]}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              {/* Password */}
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Парола
              </Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[
                    styles.input,
                    styles.passwordInput,
                    { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border },
                  ]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.mutedForeground}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={[styles.eyeBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                  onPress={() => setShowPassword((v) => !v)}
                >
                  <Feather
                    name={showPassword ? "eye-off" : "eye"}
                    size={18}
                    color={colors.mutedForeground}
                  />
                </TouchableOpacity>
              </View>

              {error && (
                <View style={[styles.errorBox, { backgroundColor: `${colors.destructive}15`, borderColor: colors.destructive }]}>
                  <Feather name="alert-circle" size={16} color={colors.destructive} />
                  <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.loginBtn, { backgroundColor: colors.primary }]}
                onPress={handleLogin}
              >
                <Text style={styles.loginBtnText}>Влез и импортирай устройства</Text>
                <Feather name="arrow-right" size={18} color="#fff" />
              </TouchableOpacity>

              <View style={[styles.noteBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="shield" size={14} color={colors.mutedForeground} />
                <Text style={[styles.noteText, { color: colors.mutedForeground }]}>
                  Паролата ви не се съхранява постоянно. Само access token-ът се запазва локално, така както прави и официалното Smart Life приложение.
                </Text>
              </View>
            </>
          )}

          {step === "importing" && (
            <View style={styles.importingState}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.importingTitle, { color: colors.foreground }]}>
                Зареждане на устройства...
              </Text>
              <Text style={[styles.importingDesc, { color: colors.mutedForeground }]}>
                Свързваме се с Tuya Cloud и импортираме всичките ви устройства.
              </Text>
            </View>
          )}

          {step === "done" && (
            <View style={styles.doneState}>
              <View style={[styles.doneIcon, { backgroundColor: `${colors.success}20` }]}>
                <Feather name="check-circle" size={48} color={colors.success} />
              </View>
              <Text style={[styles.doneTitle, { color: colors.foreground }]}>
                Успешно свързан!
              </Text>
              <Text style={[styles.doneDesc, { color: colors.mutedForeground }]}>
                {importedCount > 0
                  ? `Импортирани ${importedCount} устройства от вашия Tuya акаунт.`
                  : "Акаунтът е свързан. Устройствата ще се появят автоматично."}
              </Text>
              <TouchableOpacity
                style={[styles.loginBtn, { backgroundColor: colors.primary }]}
                onPress={handleClose}
              >
                <Text style={styles.loginBtnText}>Готово</Text>
                <Feather name="check" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  body: { flex: 1, padding: 24 },
  logoArea: { alignItems: "center", marginBottom: 28, gap: 16 },
  logoBox: {
    width: 96,
    height: 96,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  logoText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FF6B00",
    fontFamily: "Inter_700Bold",
  },
  logoSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  loginDesc: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
    marginTop: 4,
  },
  regionRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  regionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  regionLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginBottom: 14,
  },
  passwordRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  passwordInput: { flex: 1, marginBottom: 0 },
  eyeBtn: {
    width: 50,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  loginBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
    marginTop: 4,
    marginBottom: 16,
  },
  loginBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  noteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  // States
  importingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 16,
  },
  importingTitle: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold" },
  importingDesc: { fontSize: 14, textAlign: "center", fontFamily: "Inter_400Regular", lineHeight: 20 },
  doneState: {
    flex: 1,
    alignItems: "center",
    paddingTop: 60,
    gap: 16,
  },
  doneIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  doneTitle: { fontSize: 24, fontWeight: "700", fontFamily: "Inter_700Bold" },
  doneDesc: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
    paddingHorizontal: 20,
  },
});
