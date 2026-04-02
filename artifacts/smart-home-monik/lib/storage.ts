import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEYS = {
  DEVICES: "@smhk:devices",
  ROOMS: "@smhk:rooms",
  SCENES: "@smhk:scenes",
  SETTINGS: "@smhk:settings",
  ONBOARDING_DONE: "@smhk:onboarding_done",
  ASSISTANT_NAME: "@smhk:assistant_name",
  HOME_NAME: "@smhk:home_name",
  INTEGRATIONS: "@smhk:integrations",
  COMMANDS_HISTORY: "@smhk:commands_history",
};

export type StorageKey = keyof typeof STORAGE_KEYS;

export async function getItem<T>(key: StorageKey): Promise<T | null> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS[key]);
    if (value === null) return null;
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export async function setItem<T>(key: StorageKey, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
  } catch {
    // silent
  }
}

export async function removeItem(key: StorageKey): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS[key]);
  } catch {
    // silent
  }
}

export { STORAGE_KEYS };
