import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useCallback,
} from "react";
import { getItem, setItem } from "@/lib/storage";
import { log } from "@/lib/debugLogger";
import type { DeviceCategory } from "@/constants/deviceTypes";
import type { TuyaAuthResult, TuyaCloudDevice } from "@/lib/tuyaCloud";

export interface Device {
  id: string;
  name: string;
  category: DeviceCategory;
  room: string;
  ip: string;
  localKey: string;
  version: string;
  online: boolean;
  dps: Record<string, unknown>;
  addedAt: number;
  fromCloud?: boolean;
  productId?: string;
}

export interface Room {
  id: string;
  name: string;
  type: string;
  icon: string;
}

export interface Scene {
  id: string;
  name: string;
  icon: string;
  actions: SceneAction[];
  isBuiltIn?: boolean;
}

export interface SceneAction {
  deviceId: string;
  dps: Record<string, unknown>;
}

export interface AppSettings {
  assistantName: string;
  homeName: string;
  theme: "light" | "dark" | "auto";
  localMode: boolean;
  cloudSync: boolean;
  alexaEnabled: boolean;
  aliciaEnabled: boolean;
  notificationsEnabled: boolean;
  debugMode: boolean;
  tuyaRegion: string;
}

export interface TuyaIntegration {
  connected: boolean;
  uid?: string;
  accessToken?: string;
  refreshToken?: string;
  expireTime?: number;
  region?: string;
  email?: string;
}

interface AppState {
  devices: Device[];
  rooms: Room[];
  scenes: Scene[];
  settings: AppSettings;
  onboardingDone: boolean;
  commandHistory: CommandRecord[];
  loading: boolean;
  tuyaAuth: TuyaIntegration;
  discovering: boolean;
}

export interface CommandRecord {
  id: string;
  text: string;
  response: string;
  timestamp: number;
  success: boolean;
}

type AppAction =
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "LOAD_STATE"; payload: Partial<AppState> }
  | { type: "ADD_DEVICE"; payload: Device }
  | { type: "ADD_DEVICES"; payload: Device[] }
  | { type: "UPDATE_DEVICE"; payload: { id: string; updates: Partial<Device> } }
  | { type: "REMOVE_DEVICE"; payload: string }
  | { type: "UPDATE_DEVICE_DPS"; payload: { id: string; dps: Record<string, unknown> } }
  | { type: "ADD_ROOM"; payload: Room }
  | { type: "REMOVE_ROOM"; payload: string }
  | { type: "ADD_SCENE"; payload: Scene }
  | { type: "UPDATE_SCENE"; payload: { id: string; updates: Partial<Scene> } }
  | { type: "REMOVE_SCENE"; payload: string }
  | { type: "UPDATE_SETTINGS"; payload: Partial<AppSettings> }
  | { type: "SET_ONBOARDING_DONE"; payload: boolean }
  | { type: "ADD_COMMAND"; payload: CommandRecord }
  | { type: "SET_TUYA_AUTH"; payload: TuyaIntegration }
  | { type: "SET_DISCOVERING"; payload: boolean };

const DEFAULT_SETTINGS: AppSettings = {
  assistantName: "Мони",
  homeName: "Моят дом",
  theme: "auto",
  localMode: true,
  cloudSync: false,
  alexaEnabled: false,
  aliciaEnabled: false,
  notificationsEnabled: true,
  debugMode: false,
  tuyaRegion: "eu",
};

const DEFAULT_ROOMS: Room[] = [
  { id: "living_room", name: "Хол", type: "living_room", icon: "tv" },
  { id: "bedroom", name: "Спалня", type: "bedroom", icon: "moon" },
  { id: "kitchen", name: "Кухня", type: "kitchen", icon: "coffee" },
  { id: "bathroom", name: "Баня", type: "bathroom", icon: "droplet" },
];

const DEFAULT_SCENES: Scene[] = [
  { id: "good_morning", name: "Добро утро", icon: "sun", isBuiltIn: true, actions: [] },
  { id: "good_night", name: "Лека нощ", icon: "moon", isBuiltIn: true, actions: [] },
  { id: "away", name: "Отсъстващ", icon: "log-out", isBuiltIn: true, actions: [] },
  { id: "movie", name: "Кино", icon: "film", isBuiltIn: true, actions: [] },
];

const initialState: AppState = {
  devices: [],
  rooms: DEFAULT_ROOMS,
  scenes: DEFAULT_SCENES,
  settings: DEFAULT_SETTINGS,
  onboardingDone: false,
  commandHistory: [],
  loading: true,
  tuyaAuth: { connected: false },
  discovering: false,
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "LOAD_STATE":
      return { ...state, ...action.payload, loading: false };
    case "ADD_DEVICE": {
      const exists = state.devices.find((d) => d.id === action.payload.id);
      if (exists) return state;
      return { ...state, devices: [...state.devices, action.payload] };
    }
    case "ADD_DEVICES": {
      const newDevices = action.payload.filter(
        (nd) => !state.devices.find((d) => d.id === nd.id)
      );
      const updated = state.devices.map((d) => {
        const match = action.payload.find((nd) => nd.id === d.id);
        return match ? { ...d, ...match } : d;
      });
      return { ...state, devices: [...updated, ...newDevices] };
    }
    case "UPDATE_DEVICE":
      return {
        ...state,
        devices: state.devices.map((d) =>
          d.id === action.payload.id ? { ...d, ...action.payload.updates } : d
        ),
      };
    case "REMOVE_DEVICE":
      return { ...state, devices: state.devices.filter((d) => d.id !== action.payload) };
    case "UPDATE_DEVICE_DPS":
      return {
        ...state,
        devices: state.devices.map((d) =>
          d.id === action.payload.id
            ? { ...d, dps: { ...d.dps, ...action.payload.dps }, online: true }
            : d
        ),
      };
    case "ADD_ROOM":
      return { ...state, rooms: [...state.rooms, action.payload] };
    case "REMOVE_ROOM":
      return { ...state, rooms: state.rooms.filter((r) => r.id !== action.payload) };
    case "ADD_SCENE":
      return { ...state, scenes: [...state.scenes, action.payload] };
    case "UPDATE_SCENE":
      return {
        ...state,
        scenes: state.scenes.map((s) =>
          s.id === action.payload.id ? { ...s, ...action.payload.updates } : s
        ),
      };
    case "REMOVE_SCENE":
      return { ...state, scenes: state.scenes.filter((s) => s.id !== action.payload) };
    case "UPDATE_SETTINGS":
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case "SET_ONBOARDING_DONE":
      return { ...state, onboardingDone: action.payload };
    case "ADD_COMMAND":
      return {
        ...state,
        commandHistory: [action.payload, ...state.commandHistory].slice(0, 50),
      };
    case "SET_TUYA_AUTH":
      return { ...state, tuyaAuth: action.payload };
    case "SET_DISCOVERING":
      return { ...state, discovering: action.payload };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  addDevice: (device: Omit<Device, "addedAt">) => void;
  removeDevice: (id: string) => void;
  toggleDevice: (id: string) => void;
  updateDeviceDps: (id: string, dps: Record<string, unknown>) => void;
  runScene: (sceneId: string) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  completeOnboarding: () => void;
  addCommandRecord: (record: Omit<CommandRecord, "id" | "timestamp">) => void;
  connectTuya: (auth: TuyaAuthResult) => void;
  disconnectTuya: () => void;
  importTuyaDevices: (devices: TuyaCloudDevice[]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    async function loadData() {
      log.info("App", "Зареждане на локални данни...");
      const [devices, rooms, scenes, settings, onboardingDone, commandHistory, tuyaAuth] =
        await Promise.all([
          getItem<Device[]>("DEVICES"),
          getItem<Room[]>("ROOMS"),
          getItem<Scene[]>("SCENES"),
          getItem<AppSettings>("SETTINGS"),
          getItem<boolean>("ONBOARDING_DONE"),
          getItem<CommandRecord[]>("COMMANDS_HISTORY"),
          getItem<TuyaIntegration>("INTEGRATIONS"),
        ]);

      dispatch({
        type: "LOAD_STATE",
        payload: {
          devices: devices ?? [],
          rooms: rooms ?? DEFAULT_ROOMS,
          scenes: scenes ?? DEFAULT_SCENES,
          settings: settings ?? DEFAULT_SETTINGS,
          onboardingDone: onboardingDone ?? false,
          commandHistory: commandHistory ?? [],
          tuyaAuth: tuyaAuth ?? { connected: false },
        },
      });

      log.success("App", `Заредени: ${devices?.length ?? 0} устройства, onboarding=${onboardingDone}`);
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!state.loading) {
      setItem("DEVICES", state.devices);
      setItem("SCENES", state.scenes);
      setItem("SETTINGS", state.settings);
      setItem("COMMANDS_HISTORY", state.commandHistory);
      setItem("INTEGRATIONS", state.tuyaAuth);
    }
  }, [state.devices, state.scenes, state.settings, state.commandHistory, state.tuyaAuth, state.loading]);

  const addDevice = useCallback((device: Omit<Device, "addedAt">) => {
    dispatch({ type: "ADD_DEVICE", payload: { ...device, addedAt: Date.now() } });
    log.info("App", `Добавено устройство: ${device.name} (${device.category})`);
  }, []);

  const removeDevice = useCallback((id: string) => {
    dispatch({ type: "REMOVE_DEVICE", payload: id });
    log.info("App", `Изтрито устройство: ${id}`);
  }, []);

  const toggleDevice = useCallback(
    (id: string) => {
      const device = state.devices.find((d) => d.id === id);
      if (!device) return;
      const switchKey =
        device.dps["switch_led"] !== undefined
          ? "switch_led"
          : device.dps["switch_1"] !== undefined
          ? "switch_1"
          : "switch";
      const currentVal = device.dps[switchKey] ?? false;
      dispatch({
        type: "UPDATE_DEVICE_DPS",
        payload: { id, dps: { [switchKey]: !currentVal } },
      });
      log.info("App", `Toggle ${device.name}: ${!currentVal ? "ВКЛ" : "ИЗК"}`);
    },
    [state.devices]
  );

  const updateDeviceDps = useCallback(
    (id: string, dps: Record<string, unknown>) => {
      dispatch({ type: "UPDATE_DEVICE_DPS", payload: { id, dps } });
    },
    []
  );

  const runScene = useCallback(
    (sceneId: string) => {
      const scene = state.scenes.find((s) => s.id === sceneId);
      if (!scene) return;
      scene.actions.forEach((action) => {
        dispatch({ type: "UPDATE_DEVICE_DPS", payload: { id: action.deviceId, dps: action.dps } });
      });
      log.info("App", `Стартирана сцена: ${scene.name} (${scene.actions.length} действия)`);
    },
    [state.scenes]
  );

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    dispatch({ type: "UPDATE_SETTINGS", payload: updates });
  }, []);

  const completeOnboarding = useCallback(async () => {
    dispatch({ type: "SET_ONBOARDING_DONE", payload: true });
    await setItem("ONBOARDING_DONE", true);
    log.info("App", "Onboarding завършен");
  }, []);

  const addCommandRecord = useCallback(
    (record: Omit<CommandRecord, "id" | "timestamp">) => {
      dispatch({
        type: "ADD_COMMAND",
        payload: {
          ...record,
          id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
          timestamp: Date.now(),
        },
      });
    },
    []
  );

  const connectTuya = useCallback((auth: TuyaAuthResult) => {
    dispatch({
      type: "SET_TUYA_AUTH",
      payload: {
        connected: true,
        uid: auth.uid,
        accessToken: auth.access_token,
        refreshToken: auth.refresh_token,
        expireTime: auth.expire_time,
        region: auth.region,
      },
    });
    log.success("App", `Tuya свързан: uid=${auth.uid}, region=${auth.region}`);
  }, []);

  const disconnectTuya = useCallback(() => {
    dispatch({ type: "SET_TUYA_AUTH", payload: { connected: false } });
    log.info("App", "Tuya интеграцията е прекъсната");
  }, []);

  const importTuyaDevices = useCallback((devices: TuyaCloudDevice[]) => {
    const mapped: Device[] = devices.map((d) => ({
      id: d.id,
      name: d.name,
      category: d.category,
      room: d.room ?? "living_room",
      ip: d.ip,
      localKey: d.localKey,
      version: "3.3",
      online: d.online,
      dps: d.dps,
      addedAt: Date.now(),
      fromCloud: true,
      productId: d.productId,
    }));

    dispatch({ type: "ADD_DEVICES", payload: mapped });
    log.success("App", `Импортирани ${mapped.length} устройства от Tuya Cloud`);
  }, []);

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        addDevice,
        removeDevice,
        toggleDevice,
        updateDeviceDps,
        runScene,
        updateSettings,
        completeOnboarding,
        addCommandRecord,
        connectTuya,
        disconnectTuya,
        importTuyaDevices,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
