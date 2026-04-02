import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
  TextInput,
  Modal,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import SceneCard from "@/components/SceneCard";
import bg from "@/constants/i18n";
import type { Scene } from "@/context/AppContext";

export default function ScenesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, runScene, dispatch } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSceneName, setNewSceneName] = useState("");
  const [newSceneIcon, setNewSceneIcon] = useState("star");

  const topPadding = Platform.OS === "web"
    ? insets.top + 67
    : insets.top + 16;

  const handleRunScene = (sceneId: string) => {
    runScene(sceneId);
    const scene = state.scenes.find((s) => s.id === sceneId);
    if (scene) {
      Alert.alert(
        bg.assistant.scene_activated,
        scene.name,
        [{ text: bg.common.ok }]
      );
    }
  };

  const handleLongPress = (scene: Scene) => {
    if (scene.isBuiltIn) return;
    Alert.alert(
      scene.name,
      "Управление на сцена",
      [
        { text: bg.common.cancel, style: "cancel" },
        {
          text: bg.common.delete,
          style: "destructive",
          onPress: () => dispatch({ type: "REMOVE_SCENE", payload: scene.id }),
        },
      ]
    );
  };

  const handleAddScene = () => {
    if (!newSceneName.trim()) return;
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 6);
    dispatch({
      type: "ADD_SCENE",
      payload: {
        id,
        name: newSceneName.trim(),
        icon: newSceneIcon,
        actions: [],
      },
    });
    setNewSceneName("");
    setNewSceneIcon("star");
    setShowAddModal(false);
  };

  const ICON_OPTIONS = ["star", "sun", "moon", "home", "coffee", "music", "film", "book", "zap", "heart"];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          {bg.scenes.title}
        </Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAddModal(true)}
        >
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={state.scenes}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Platform.OS === "web" ? insets.bottom + 34 : insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="zap" size={52} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {bg.scenes.no_scenes}
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              {bg.scenes.no_scenes_desc}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <SceneCard
            scene={item}
            onRun={handleRunScene}
            onLongPress={handleLongPress}
          />
        )}
      />

      {/* Add Scene Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, paddingTop: insets.top + 20 }]}>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Feather name="x" size={24} color={colors.mutedForeground} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>
              {bg.scenes.add_scene}
            </Text>
            <TouchableOpacity onPress={handleAddScene}>
              <Text style={[styles.saveText, { color: colors.primary }]}>
                {bg.common.save}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              {bg.scenes.scene_name}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border },
              ]}
              value={newSceneName}
              onChangeText={setNewSceneName}
              placeholder="Например: Вечерна атмосфера"
              placeholderTextColor={colors.mutedForeground}
              autoFocus
            />

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 16 }]}>
              Икона
            </Text>
            <View style={styles.iconGrid}>
              {ICON_OPTIONS.map((icon) => (
                <TouchableOpacity
                  key={icon}
                  style={[
                    styles.iconOption,
                    {
                      backgroundColor: newSceneIcon === icon ? `${colors.primary}20` : colors.card,
                      borderColor: newSceneIcon === icon ? colors.primary : colors.border,
                      borderWidth: newSceneIcon === icon ? 1.5 : 1,
                    },
                  ]}
                  onPress={() => setNewSceneIcon(icon)}
                >
                  <Feather
                    name={icon as keyof typeof Feather.glyphMap}
                    size={22}
                    color={newSceneIcon === icon ? colors.primary : colors.mutedForeground}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <View
              style={[styles.infoBox, { backgroundColor: colors.muted, borderColor: colors.border }]}
            >
              <Feather name="info" size={16} color={colors.mutedForeground} />
              <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                След създаването, отидете в устройствата и ги добавете към сцената.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  row: {
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  listContent: {
    paddingTop: 8,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginTop: 8,
  },
  emptyDesc: {
    fontSize: 14,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
  },
  // Modal
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  saveText: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  modalBody: {
    padding: 20,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginBottom: 8,
  },
  input: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  iconOption: {
    width: 54,
    height: 54,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});
