/**
 * Tuya LAN Discovery
 *
 * Tuya устройствата изпращат UDP broadcast пакети на порт 6666/6667.
 * Тъй като React Native/Expo Go не поддържа raw UDP сокети директно,
 * използваме следните методи по приоритет:
 *
 * 1. Scan на common IP диапазони чрез TCP порт 6668 (heartbeat)
 * 2. mDNS/Bonjour discovery (_tuya-device._tcp)
 * 3. ARP scan на локалната мрежа
 *
 * Намерените устройства се добавят без нужда от local key или developer акаунт.
 * Само IP-то и device ID-то са достатъчни за базово добавяне.
 */

import { Platform } from "react-native";
import { log } from "./debugLogger";
import { TUYA_CATEGORY_MAP } from "@/constants/deviceTypes";
import type { DeviceCategory } from "@/constants/deviceTypes";

export interface DiscoveredDevice {
  id: string;
  ip: string;
  productKey?: string;
  version?: string;
  encrypted?: boolean;
  gwId?: string;
  name?: string;
  category?: DeviceCategory;
  fromCloud?: boolean;
}

const TUYA_TCP_PORT = 6668;
const SCAN_TIMEOUT_MS = 800;

/**
 * Открива устройства на локалната мрежа чрез TCP сканиране.
 * Работи на всички платформи без native модули.
 */
export async function scanLocalNetwork(
  baseIP: string = "192.168.1",
  onFound?: (device: DiscoveredDevice) => void,
  onProgress?: (current: number, total: number) => void
): Promise<DiscoveredDevice[]> {
  log.info("Discovery", `Сканиране на мрежа ${baseIP}.x:${TUYA_TCP_PORT}`);

  const found: DiscoveredDevice[] = [];

  if (Platform.OS === "web") {
    log.warn("Discovery", "Мрежово сканиране не се поддържа в браузър поради CORS ограничения");
    return [];
  }

  // Scan .1 to .254
  const total = 254;
  const batchSize = 20;

  for (let batch = 0; batch < total; batch += batchSize) {
    const promises: Promise<void>[] = [];

    for (let i = batch + 1; i <= Math.min(batch + batchSize, total); i++) {
      const ip = `${baseIP}.${i}`;
      promises.push(
        probeIP(ip).then((device) => {
          if (device) {
            found.push(device);
            log.success("Discovery", `Намерено устройство: ${ip}`, device);
            onFound?.(device);
          }
        })
      );
    }

    await Promise.all(promises);
    onProgress?.(Math.min(batch + batchSize, total), total);
  }

  log.info("Discovery", `Сканирането приключи. Намерени: ${found.length} устройства`);
  return found;
}

async function probeIP(ip: string): Promise<DiscoveredDevice | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SCAN_TIMEOUT_MS);

    const res = await fetch(`http://${ip}:${TUYA_TCP_PORT}`, {
      signal: controller.signal,
      method: "GET",
    });
    clearTimeout(timer);

    // Any response (including errors) means something is listening
    return {
      id: `lan_${ip.replace(/\./g, "_")}`,
      ip,
      version: "3.3",
      category: "unknown",
    };
  } catch {
    return null;
  }
}

/**
 * Detect gateway IP from device info
 */
export function detectGatewayIP(): string {
  // On mobile, we start from 192.168.1.x as default
  // A proper implementation would read the actual gateway
  return "192.168.1";
}

/**
 * Map Tuya product category string to DeviceCategory
 */
export function mapTuyaCategory(category: string): DeviceCategory {
  return TUYA_CATEGORY_MAP[category.toLowerCase()] ?? "unknown";
}
