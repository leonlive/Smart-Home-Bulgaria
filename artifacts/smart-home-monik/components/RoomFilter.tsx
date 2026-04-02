import React from "react";
import { StyleSheet, Text, TouchableOpacity, ScrollView, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Room } from "@/context/AppContext";

interface RoomFilterProps {
  rooms: Room[];
  selectedRoom: string | null;
  onSelect: (roomId: string | null) => void;
  deviceCounts?: Record<string, number>;
}

export default function RoomFilter({
  rooms,
  selectedRoom,
  onSelect,
  deviceCounts = {},
}: RoomFilterProps) {
  const colors = useColors();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.container}
    >
      <TouchableOpacity
        style={[
          styles.chip,
          {
            backgroundColor:
              selectedRoom === null ? colors.primary : colors.card,
            borderColor:
              selectedRoom === null ? colors.primary : colors.border,
          },
        ]}
        onPress={() => onSelect(null)}
      >
        <Text
          style={[
            styles.chipText,
            {
              color:
                selectedRoom === null
                  ? colors.primaryForeground
                  : colors.mutedForeground,
            },
          ]}
        >
          Всички
        </Text>
      </TouchableOpacity>

      {rooms.map((room) => {
        const isSelected = selectedRoom === room.id;
        const count = deviceCounts[room.id] ?? 0;
        return (
          <TouchableOpacity
            key={room.id}
            style={[
              styles.chip,
              {
                backgroundColor: isSelected ? colors.primary : colors.card,
                borderColor: isSelected ? colors.primary : colors.border,
              },
            ]}
            onPress={() => onSelect(room.id)}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: isSelected
                    ? colors.primaryForeground
                    : colors.mutedForeground,
                },
              ]}
            >
              {room.name}
            </Text>
            {count > 0 && (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: isSelected
                      ? "rgba(255,255,255,0.3)"
                      : colors.muted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: isSelected
                        ? colors.primaryForeground
                        : colors.mutedForeground,
                    },
                  ]}
                >
                  {count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    flexDirection: "row",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "500",
    fontFamily: "Inter_500Medium",
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
});
