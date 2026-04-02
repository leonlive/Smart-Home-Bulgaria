/**
 * Bulgarian Natural Language Command Parser
 * Processes voice/text commands entirely locally — no online service needed.
 * The language model is embedded in this file as pattern-matching rules.
 */

import bg from "@/constants/i18n";

export type CommandType =
  | "turn_on"
  | "turn_off"
  | "toggle"
  | "set_brightness"
  | "set_temperature"
  | "set_color"
  | "set_speed"
  | "set_mode"
  | "run_scene"
  | "query_status"
  | "query_devices"
  | "lock"
  | "unlock"
  | "open"
  | "close"
  | "unknown";

export interface ParsedCommand {
  type: CommandType;
  deviceTarget?: string;
  roomTarget?: string;
  sceneTarget?: string;
  value?: number | string;
  raw: string;
  confidence: number;
}

// Bulgarian word patterns for command detection
const TURN_ON_PATTERNS = [
  /включи/i, /запали/i, /светни/i, /отвори/i, /пусни/i, /активирай/i,
  /включите/i, /запалете/i, /пуснете/i,
];

const TURN_OFF_PATTERNS = [
  /изключи/i, /угаси/i, /затвори/i, /спри/i, /деактивирай/i,
  /изключете/i, /угасете/i, /затворете/i, /спрете/i,
];

const BRIGHTNESS_PATTERNS = [
  /яркост/i, /по-ярко/i, /по-тъмно/i, /осветление/i, /ниска яркост/i, /висока яркост/i,
];

const TEMPERATURE_PATTERNS = [
  /температур/i, /градус/i, /топло/i, /студено/i, /нагрей/i, /охлади/i,
];

const SCENE_PATTERNS = [
  /сцена/i, /режим/i, /настрой/i, /активирай/i,
];

const QUERY_PATTERNS = [
  /какво/i, /кои/i, /колко/i, /има ли/i, /включен/i, /изключен/i, /статус/i,
  /провери/i, /покажи/i,
];

const ALL_OFF_PATTERNS = [
  /всичк/i, /всич/i, /цял/i,
];

// Bulgarian room names mapping
const ROOM_PATTERNS: Record<string, string[]> = {
  living_room: ["хол", "дневна", "хол-а", "дневна-та", "хола", "дневната"],
  bedroom: ["спалн", "спалня", "спалнята"],
  kitchen: ["кухн", "кухня", "кухнята"],
  bathroom: ["баня", "банята", "тоалетн"],
  office: ["офис", "работна стая", "кабинет"],
  kids_room: ["детска", "детско", "детската"],
  garage: ["гараж", "гаража"],
  garden: ["градина", "двор", "вън", "навън"],
  hallway: ["коридор", "антре", "коридора", "антрето"],
  balcony: ["балкон", "балкона"],
};

// Bulgarian device type patterns
const DEVICE_PATTERNS: Record<string, string[]> = {
  light: ["лампа", "светлина", "осветление", "лампата", "светлините", "осветлението", "диод", "крушк"],
  switch: ["ключ", "ключа", "прекъсвач"],
  socket: ["контакт", "контакта", "щепсел"],
  thermostat: ["термостат", "терморегулатор"],
  fan: ["вентилатор", "вентилатора", "фен"],
  curtain: ["завес", "завеса", "щора", "щорите", "завесите"],
  ac: ["климатик", "климатика", "климатизатор"],
  heater: ["отоплител", "конвектор", "радиатор"],
  tv: ["телевизор", "тв"],
  camera: ["камера", "камерата"],
  lock: ["врата", "вратата", "брава", "бравата"],
};

const SCENE_NAMES: Record<string, string[]> = {
  good_morning: ["добро утро", "сутринта", "ставане"],
  good_night: ["лека нощ", "спане", "за нощта", "за лягане"],
  away: ["напускам", "тръгвам", "излизам", "отсъствие"],
  movie: ["кино", "филм", "гледане на филм"],
  romantic: ["романтично", "романтика"],
  focus: ["работа", "концентрация", "фокус", "учене"],
};

export function parseCommand(text: string, assistantName: string = "Мони"): ParsedCommand {
  const normalized = text.trim().toLowerCase();

  // Strip assistant name from command (optional — works without it too)
  const namePattern = new RegExp(`^${assistantName.toLowerCase()}[,\\s]+`, "i");
  const withoutName = normalized.replace(namePattern, "").trim();
  const input = withoutName || normalized;

  // Detect command type
  let commandType: CommandType = "unknown";
  let confidence = 0;

  // Query commands
  if (QUERY_PATTERNS.some((p) => p.test(input))) {
    commandType = "query_devices";
    confidence = 0.8;
  }

  // Turn on
  if (TURN_ON_PATTERNS.some((p) => p.test(input))) {
    commandType = "turn_on";
    confidence = 0.9;
  }

  // Turn off
  if (TURN_OFF_PATTERNS.some((p) => p.test(input))) {
    commandType = "turn_off";
    confidence = 0.9;
  }

  // All devices off
  if (
    commandType === "turn_off" &&
    ALL_OFF_PATTERNS.some((p) => p.test(input))
  ) {
    commandType = "turn_off";
    confidence = 0.95;
  }

  // Brightness
  if (BRIGHTNESS_PATTERNS.some((p) => p.test(input))) {
    commandType = "set_brightness";
    confidence = 0.85;
    if (/по-ярко/i.test(input)) return { type: "set_brightness", value: 80, raw: text, confidence };
    if (/по-тъмно/i.test(input)) return { type: "set_brightness", value: 30, raw: text, confidence };
  }

  // Temperature
  if (TEMPERATURE_PATTERNS.some((p) => p.test(input))) {
    const tempMatch = input.match(/(\d+)\s*(?:градус|°)/);
    if (tempMatch) {
      return {
        type: "set_temperature",
        value: parseInt(tempMatch[1], 10),
        raw: text,
        confidence: 0.9,
      };
    }
    commandType = "set_temperature";
    confidence = 0.7;
  }

  // Scene detection
  for (const [sceneKey, patterns] of Object.entries(SCENE_NAMES)) {
    if (patterns.some((p) => input.includes(p))) {
      return {
        type: "run_scene",
        sceneTarget: sceneKey,
        raw: text,
        confidence: 0.9,
      };
    }
  }

  if (SCENE_PATTERNS.some((p) => p.test(input))) {
    commandType = "run_scene";
    confidence = 0.7;
  }

  // Detect room target
  let roomTarget: string | undefined;
  for (const [roomKey, patterns] of Object.entries(ROOM_PATTERNS)) {
    if (patterns.some((p) => input.includes(p))) {
      roomTarget = roomKey;
      break;
    }
  }

  // Detect device target
  let deviceTarget: string | undefined;
  for (const [deviceType, patterns] of Object.entries(DEVICE_PATTERNS)) {
    if (patterns.some((p) => input.includes(p))) {
      deviceTarget = deviceType;
      break;
    }
  }

  // Extract numeric value
  const numMatch = input.match(/(\d+)/);
  const value = numMatch ? parseInt(numMatch[1], 10) : undefined;

  return {
    type: commandType,
    deviceTarget,
    roomTarget,
    value,
    raw: text,
    confidence,
  };
}

/**
 * Generate a Bulgarian response for a command result.
 */
export function generateResponse(
  command: ParsedCommand,
  success: boolean,
  deviceName?: string,
  assistantName: string = "Мони"
): string {
  if (!success) {
    return "Съжалявам, не успях да изпълня командата. Проверете дали устройството е включено и свързано с мрежата.";
  }

  switch (command.type) {
    case "turn_on":
      if (deviceName) return `${deviceName} е включено.`;
      if (command.roomTarget) {
        const room = (bg.rooms as Record<string, string>)[command.roomTarget] ?? command.roomTarget;
        if (command.deviceTarget === "light") return `Светлините в ${room.toLowerCase()} са включени.`;
        return `Устройствата в ${room.toLowerCase()} са включени.`;
      }
      return "Включено.";

    case "turn_off":
      if (deviceName) return `${deviceName} е изключено.`;
      if (!command.roomTarget && !command.deviceTarget) {
        return bg.assistant.all_lights_off;
      }
      if (command.roomTarget) {
        const room = (bg.rooms as Record<string, string>)[command.roomTarget] ?? command.roomTarget;
        return `Устройствата в ${room.toLowerCase()} са изключени.`;
      }
      return "Изключено.";

    case "set_brightness":
      return `Яркостта е зададена на ${command.value}%.`;

    case "set_temperature":
      return `Температурата е зададена на ${command.value}°C.`;

    case "run_scene":
      if (command.sceneTarget) {
        const sceneName = (bg.scenes as Record<string, string>)[command.sceneTarget] ?? command.sceneTarget;
        return `${bg.assistant.scene_activated}: ${sceneName}.`;
      }
      return bg.assistant.scene_activated + ".";

    case "query_devices":
      return "Показвам всички устройства.";

    case "query_status":
      return `Проверявам статуса.`;

    default:
      return bg.assistant.unknown_command;
  }
}
