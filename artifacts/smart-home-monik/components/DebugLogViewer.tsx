/**
 * Debug Log Viewer
 * Показва реални мрежови, системни и debug логове от приложението.
 * Достъпно само при включен Debug Mode в Настройки.
 */
import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Modal,
  Platform,
  Share,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { subscribeLogs, clearLogs, getLogs } from "@/lib/debugLogger";
import type { LogEntry, LogLevel } from "@/lib/debugLogger";

const LEVEL_COLORS: Record<LogLevel, string> = {
  info: "#60A5FA",
  warn: "#FBBF24",
  error: "#F87171",
  success: "#34D399",
  network: "#A78BFA",
};

const LEVEL_ICONS: Record<LogLevel, keyof typeof Feather.glyphMap> = {
  info: "info",
  warn: "alert-triangle",
  error: "x-circle",
  success: "check-circle",
  network: "globe",
};

interface DebugLogViewerProps {
  onClose: () => void;
}

export default function DebugLogViewer({ onClose }: DebugLogViewerProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [logs, setLogs] = useState<LogEntry[]>(getLogs());
  const [filter, setFilter] = useState<LogLevel | "all">("all");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const unsub = subscribeLogs((entries) => {
      setLogs([...entries]);
    });
    return unsub;
  }, [paused]);

  const handleExport = useCallback(async () => {
    const text = logs
      .map(
        (l) =>
          `[${new Date(l.timestamp).toISOString()}] [${l.level.toUpperCase()}] [${l.tag}] ${l.message}${
            l.data ? `\n  DATA: ${JSON.stringify(l.data, null, 2)}` : ""
          }`
      )
      .join("\n\n");

    if (Platform.OS === "web") {
      const blob = new Blob([text], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "smart-home-monik-debug.log";
      a.click();
      URL.revokeObjectURL(url);
    } else {
      await Share.share({ message: text });
    }
  }, [logs]);

  const filteredLogs = filter === "all" ? logs : logs.filter((l) => l.level === filter);
  const topPadding = Platform.OS === "web" ? insets.top + 67 : insets.top + 20;

  const LEVELS: Array<LogLevel | "all"> = ["all", "network", "info", "success", "warn", "error"];

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPadding }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={24} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Debug Логове ({filteredLogs.length})
          </Text>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => setPaused((v) => !v)} style={styles.headerBtn}>
              <Feather
                name={paused ? "play" : "pause"}
                size={18}
                color={paused ? colors.success : colors.mutedForeground}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleExport} style={styles.headerBtn}>
              <Feather name="download" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { clearLogs(); setLogs([]); }}
              style={styles.headerBtn}
            >
              <Feather name="trash-2" size={18} color={colors.destructive} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Level filter chips */}
        <View style={[styles.filterRow, { borderBottomColor: colors.border }]}>
          {LEVELS.map((level) => {
            const isActive = filter === level;
            const color = level === "all" ? colors.primary : LEVEL_COLORS[level];
            return (
              <TouchableOpacity
                key={level}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isActive ? color : `${color}15`,
                    borderColor: isActive ? color : `${color}30`,
                  },
                ]}
                onPress={() => setFilter(level)}
              >
                {level !== "all" && (
                  <Feather
                    name={LEVEL_ICONS[level]}
                    size={11}
                    color={isActive ? "#fff" : color}
                  />
                )}
                <Text
                  style={[
                    styles.filterText,
                    { color: isActive ? "#fff" : color },
                  ]}
                >
                  {level === "all" ? "Всички" : level.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Pause indicator */}
        {paused && (
          <View style={[styles.pauseBanner, { backgroundColor: `${colors.primary}15` }]}>
            <Feather name="pause" size={14} color={colors.primary} />
            <Text style={[styles.pauseText, { color: colors.primary }]}>
              На пауза — новите логове не се показват
            </Text>
          </View>
        )}

        {/* Log list */}
        <FlatList
          data={filteredLogs}
          keyExtractor={(item) => item.id}
          inverted
          showsVerticalScrollIndicator
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="terminal" size={32} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Няма логове за показване
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const levelColor = LEVEL_COLORS[item.level];
            return (
              <View
                style={[
                  styles.logEntry,
                  { borderLeftColor: levelColor, backgroundColor: colors.card },
                ]}
              >
                <View style={styles.logHeader}>
                  <View style={[styles.levelBadge, { backgroundColor: `${levelColor}20` }]}>
                    <Feather name={LEVEL_ICONS[item.level]} size={10} color={levelColor} />
                    <Text style={[styles.levelText, { color: levelColor }]}>
                      {item.level.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.logTag, { color: colors.primary }]}>[{item.tag}]</Text>
                  <Text style={[styles.logTime, { color: colors.mutedForeground }]}>
                    {new Date(item.timestamp).toTimeString().split(" ")[0]}
                  </Text>
                </View>
                <Text style={[styles.logMessage, { color: colors.foreground }]}>
                  {item.message}
                </Text>
                {item.data !== undefined && (
                  <Text style={[styles.logData, { color: colors.mutedForeground }]}>
                    {typeof item.data === "object"
                      ? JSON.stringify(item.data, null, 2)
                      : String(item.data)}
                  </Text>
                )}
              </View>
            );
          }}
        />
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
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold", flex: 1, textAlign: "center" },
  headerActions: { flexDirection: "row", gap: 4 },
  headerBtn: { padding: 8 },
  filterRow: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexWrap: "wrap",
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  pauseBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pauseText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  listContent: { padding: 10, gap: 6 },
  logEntry: {
    borderLeftWidth: 3,
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  logHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  levelBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  levelText: { fontSize: 9, fontFamily: "Inter_700Bold" },
  logTag: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  logTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginLeft: "auto" },
  logMessage: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  logData: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
    lineHeight: 16,
    marginTop: 2,
  },
  emptyState: { alignItems: "center", justifyContent: "center", padding: 60, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
