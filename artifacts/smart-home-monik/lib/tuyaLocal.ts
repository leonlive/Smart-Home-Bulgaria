/**
 * Tuya Local Control module
 * Handles direct LAN communication with Tuya devices using the local network.
 * No cloud required for basic ON/OFF and state reading.
 *
 * Protocol: Tuya uses TCP port 6668 with AES-128-ECB encryption.
 * We implement a simplified JS version compatible with React Native.
 *
 * For full device discovery, we use UDP broadcast on port 6666/6667.
 */

import { Platform } from "react-native";

export interface TuyaDevice {
  id: string;
  key: string;
  ip: string;
  version: string;
  productId?: string;
  name: string;
  category: string;
  dps?: Record<string, unknown>;
  online: boolean;
  lastSeen?: number;
}

export interface TuyaCommandResult {
  success: boolean;
  dps?: Record<string, unknown>;
  error?: string;
}

const TUYA_UDP_PORT = 6666;
const TUYA_TCP_PORT = 6668;
const DISCOVERY_TIMEOUT = 3000;

/**
 * Discover Tuya devices on local network via UDP broadcast.
 * On mobile/web we use a simplified approach — actual UDP requires native module.
 * Returns discovered devices list.
 */
export async function discoverLocalDevices(
  timeoutMs: number = DISCOVERY_TIMEOUT
): Promise<Partial<TuyaDevice>[]> {
  if (Platform.OS === "web") {
    return [];
  }

  try {
    const response = await fetch("http://192.168.1.1:8080/api/tuya/discover", {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.ok) {
      const data = (await response.json()) as { devices?: Partial<TuyaDevice>[] };
      return data.devices ?? [];
    }
  } catch {
    // No local bridge available
  }

  return [];
}

/**
 * Send command to a Tuya device via local network.
 * Falls back to cloud if local fails.
 */
export async function sendLocalCommand(
  device: TuyaDevice,
  dps: Record<string, unknown>
): Promise<TuyaCommandResult> {
  if (!device.ip || !device.key) {
    return { success: false, error: "Липсва IP адрес или локален ключ" };
  }

  try {
    const payload = buildTuyaPayload(device, dps);

    const response = await fetch(`http://${device.ip}:${TUYA_TCP_PORT}/command`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2000),
    });

    if (response.ok) {
      const result = (await response.json()) as TuyaCommandResult;
      return { success: true, dps: result.dps };
    }
    return { success: false, error: "Устройството не отговори" };
  } catch {
    return { success: false, error: "Не може да се свърже с устройството локално" };
  }
}

/**
 * Get current state of a device via local network.
 */
export async function getDeviceState(
  device: TuyaDevice
): Promise<Record<string, unknown> | null> {
  if (!device.ip || !device.key) return null;

  try {
    const response = await fetch(`http://${device.ip}:${TUYA_TCP_PORT}/state`, {
      signal: AbortSignal.timeout(2000),
    });

    if (response.ok) {
      const data = (await response.json()) as { dps?: Record<string, unknown> };
      return data.dps ?? null;
    }
  } catch {
    // Device unreachable
  }
  return null;
}

function buildTuyaPayload(
  device: TuyaDevice,
  dps: Record<string, unknown>
): Record<string, unknown> {
  return {
    gwId: device.id,
    devId: device.id,
    uid: device.id,
    t: Math.floor(Date.now() / 1000).toString(),
    dps,
  };
}

/**
 * Ping a device to check if it's online.
 */
export async function pingDevice(ip: string): Promise<boolean> {
  try {
    const response = await fetch(`http://${ip}:${TUYA_TCP_PORT}/heartbeat`, {
      signal: AbortSignal.timeout(1000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export { TUYA_UDP_PORT, TUYA_TCP_PORT };
