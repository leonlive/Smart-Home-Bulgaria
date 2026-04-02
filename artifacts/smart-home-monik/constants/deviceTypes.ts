export type DeviceCategory =
  | "light"
  | "switch"
  | "socket"
  | "thermostat"
  | "sensor"
  | "camera"
  | "fan"
  | "curtain"
  | "lock"
  | "speaker"
  | "tv"
  | "ac"
  | "heater"
  | "humidifier"
  | "air_purifier"
  | "robot_vacuum"
  | "doorbell"
  | "garage"
  | "irrigation"
  | "unknown";

export interface DeviceCapability {
  code: string;
  type: "Boolean" | "Integer" | "Enum" | "String" | "Json" | "Raw";
  label_bg: string;
  values?: Record<string, string>;
  range?: { min: number; max: number; scale: number; step: number; unit?: string };
}

export interface DeviceTypeConfig {
  category: DeviceCategory;
  icon: string;
  label_bg: string;
  capabilities: DeviceCapability[];
  color: string;
}

export const DEVICE_TYPE_CONFIGS: Record<DeviceCategory, DeviceTypeConfig> = {
  light: {
    category: "light",
    icon: "sun",
    label_bg: "Лампа",
    color: "#FFD600",
    capabilities: [
      { code: "switch_led", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "bright_value_v2", type: "Integer", label_bg: "Яркост", range: { min: 10, max: 1000, scale: 0, step: 1, unit: "%" } },
      { code: "temp_value_v2", type: "Integer", label_bg: "Цветна температура", range: { min: 0, max: 1000, scale: 0, step: 1 } },
      { code: "colour_data_v2", type: "Json", label_bg: "Цвят" },
      { code: "work_mode", type: "Enum", label_bg: "Режим", values: { white: "Бяло", colour: "Цвят", scene: "Сцена", music: "Музика" } },
    ],
  },
  switch: {
    category: "switch",
    icon: "toggle-left",
    label_bg: "Ключ",
    color: "#1565C0",
    capabilities: [
      { code: "switch_1", type: "Boolean", label_bg: "Ключ 1" },
      { code: "switch_2", type: "Boolean", label_bg: "Ключ 2" },
      { code: "switch_3", type: "Boolean", label_bg: "Ключ 3" },
    ],
  },
  socket: {
    category: "socket",
    icon: "zap",
    label_bg: "Контакт",
    color: "#00897B",
    capabilities: [
      { code: "switch_1", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "cur_power", type: "Integer", label_bg: "Мощност", range: { min: 0, max: 50000, scale: 1, step: 1, unit: "W" } },
      { code: "cur_voltage", type: "Integer", label_bg: "Напрежение", range: { min: 0, max: 2500, scale: 1, step: 1, unit: "V" } },
      { code: "cur_current", type: "Integer", label_bg: "Ток", range: { min: 0, max: 30000, scale: 3, step: 1, unit: "A" } },
    ],
  },
  thermostat: {
    category: "thermostat",
    icon: "thermometer",
    label_bg: "Термостат",
    color: "#FF6B00",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "temp_set", type: "Integer", label_bg: "Зададена температура", range: { min: 50, max: 400, scale: 1, step: 5, unit: "°C" } },
      { code: "temp_current", type: "Integer", label_bg: "Текуща температура", range: { min: -100, max: 500, scale: 1, step: 1, unit: "°C" } },
      { code: "mode", type: "Enum", label_bg: "Режим", values: { auto: "Авто", manual: "Ръчно", holiday: "Почивка" } },
    ],
  },
  sensor: {
    category: "sensor",
    icon: "activity",
    label_bg: "Сензор",
    color: "#9C27B0",
    capabilities: [
      { code: "va_temperature", type: "Integer", label_bg: "Температура", range: { min: -200, max: 600, scale: 1, step: 1, unit: "°C" } },
      { code: "va_humidity", type: "Integer", label_bg: "Влажност", range: { min: 0, max: 100, scale: 0, step: 1, unit: "%" } },
      { code: "pir_state", type: "Enum", label_bg: "Движение", values: { none: "Няма", pir: "Движение" } },
      { code: "doorcontact_state", type: "Boolean", label_bg: "Врата" },
      { code: "smoke_sensor_state", type: "Enum", label_bg: "Дим", values: { alarm: "Аларма", normal: "Нормално" } },
    ],
  },
  camera: {
    category: "camera",
    icon: "camera",
    label_bg: "Камера",
    color: "#37474F",
    capabilities: [
      { code: "basic_indicator", type: "Boolean", label_bg: "Индикатор" },
      { code: "motion_switch", type: "Boolean", label_bg: "Детекция на движение" },
      { code: "ptz_control", type: "Enum", label_bg: "Управление", values: { 0: "Ляво", 1: "Дясно", 2: "Горе", 3: "Долу", 4: "Стоп" } },
    ],
  },
  fan: {
    category: "fan",
    icon: "wind",
    label_bg: "Вентилатор",
    color: "#0288D1",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "fan_speed_enum", type: "Enum", label_bg: "Скорост", values: { 1: "Ниска", 2: "Средна", 3: "Висока" } },
      { code: "mode", type: "Enum", label_bg: "Режим", values: { sleep: "Сън", nature: "Природа", smart: "Смарт" } },
      { code: "child_lock", type: "Boolean", label_bg: "Детска защита" },
    ],
  },
  curtain: {
    category: "curtain",
    icon: "minus-square",
    label_bg: "Завеса",
    color: "#795548",
    capabilities: [
      { code: "control", type: "Enum", label_bg: "Управление", values: { open: "Отвори", stop: "Спри", close: "Затвори" } },
      { code: "percent_control", type: "Integer", label_bg: "Позиция", range: { min: 0, max: 100, scale: 0, step: 1, unit: "%" } },
    ],
  },
  lock: {
    category: "lock",
    icon: "lock",
    label_bg: "Брава",
    color: "#455A64",
    capabilities: [
      { code: "doorbell_active", type: "Boolean", label_bg: "Звънец" },
      { code: "lock_motor_state", type: "Boolean", label_bg: "Брава" },
    ],
  },
  speaker: {
    category: "speaker",
    icon: "volume-2",
    label_bg: "Говорител",
    color: "#F57F17",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "volume_set", type: "Integer", label_bg: "Сила на звука", range: { min: 0, max: 100, scale: 0, step: 1, unit: "%" } },
    ],
  },
  tv: {
    category: "tv",
    icon: "tv",
    label_bg: "Телевизор",
    color: "#1A237E",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
    ],
  },
  ac: {
    category: "ac",
    icon: "wind",
    label_bg: "Климатик",
    color: "#1E88E5",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "temp_set", type: "Integer", label_bg: "Температура", range: { min: 160, max: 320, scale: 1, step: 5, unit: "°C" } },
      { code: "mode", type: "Enum", label_bg: "Режим", values: { cold: "Охлаждане", hot: "Отопление", wind: "Вентилация", wet: "Изсушаване", auto: "Авто" } },
      { code: "fan_speed_enum", type: "Enum", label_bg: "Скорост", values: { auto: "Авто", low: "Ниска", middle: "Средна", high: "Висока" } },
    ],
  },
  heater: {
    category: "heater",
    icon: "thermometer",
    label_bg: "Отоплител",
    color: "#E53935",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "temp_set", type: "Integer", label_bg: "Температура", range: { min: 5, max: 35, scale: 0, step: 1, unit: "°C" } },
    ],
  },
  humidifier: {
    category: "humidifier",
    icon: "droplets",
    label_bg: "Овлажнител",
    color: "#26C6DA",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "humidity_set", type: "Integer", label_bg: "Влажност", range: { min: 0, max: 100, scale: 0, step: 5, unit: "%" } },
    ],
  },
  air_purifier: {
    category: "air_purifier",
    icon: "wind",
    label_bg: "Пречиствател",
    color: "#00BCD4",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
      { code: "mode", type: "Enum", label_bg: "Режим", values: { auto: "Авто", sleep: "Сън", manual: "Ръчно" } },
      { code: "fan_speed_enum", type: "Enum", label_bg: "Скорост", values: { 1: "Ниска", 2: "Средна", 3: "Висока" } },
    ],
  },
  robot_vacuum: {
    category: "robot_vacuum",
    icon: "disc",
    label_bg: "Прахосмукачка-робот",
    color: "#607D8B",
    capabilities: [
      { code: "switch_go", type: "Boolean", label_bg: "Почисти" },
      { code: "status", type: "Enum", label_bg: "Статус", values: { standby: "Готовност", random: "Почиства", smart: "Смарт", wall_follow: "Покрай стена", mop: "Миене", spiral: "Спирала", left_spiral: "Лява спирала", right_spiral: "Дясна спирала", charge_done: "Заредено" } },
    ],
  },
  doorbell: {
    category: "doorbell",
    icon: "bell",
    label_bg: "Звънец",
    color: "#FFA000",
    capabilities: [
      { code: "doorbell_active", type: "Boolean", label_bg: "Звънец" },
    ],
  },
  garage: {
    category: "garage",
    icon: "home",
    label_bg: "Гараж",
    color: "#546E7A",
    capabilities: [
      { code: "control", type: "Enum", label_bg: "Управление", values: { open: "Отвори", close: "Затвори", stop: "Спри" } },
    ],
  },
  irrigation: {
    category: "irrigation",
    icon: "cloud-drizzle",
    label_bg: "Поливане",
    color: "#388E3C",
    capabilities: [
      { code: "switch_1", type: "Boolean", label_bg: "Зона 1" },
      { code: "switch_2", type: "Boolean", label_bg: "Зона 2" },
    ],
  },
  unknown: {
    category: "unknown",
    icon: "cpu",
    label_bg: "Устройство",
    color: "#9E9E9E",
    capabilities: [
      { code: "switch", type: "Boolean", label_bg: "Вкл/Изкл" },
    ],
  },
};

export const TUYA_CATEGORY_MAP: Record<string, DeviceCategory> = {
  dj: "light",
  dd: "light",
  fwl: "light",
  tgq: "switch",
  tdq: "switch",
  pc: "socket",
  wk: "thermostat",
  wkf: "thermostat",
  mcs: "sensor",
  pir: "sensor",
  spl: "sensor",
  sp: "camera",
  ipc: "camera",
  fs: "fan",
  cl: "curtain",
  clkg: "curtain",
  ms: "lock",
  jtmspro: "lock",
  bm: "speaker",
  ykq: "tv",
  kfxt: "ac",
  qn: "heater",
  jsq: "humidifier",
  kj: "air_purifier",
  sd: "robot_vacuum",
  shm: "doorbell",
  cz: "socket",
  wg: "garage",
  ggq: "irrigation",
};
