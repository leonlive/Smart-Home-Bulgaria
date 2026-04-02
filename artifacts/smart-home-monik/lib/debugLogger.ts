/**
 * Real Debug Logger — всички мрежови и системни логове се записват тук.
 * Може да се преглежда от Debug Mode в Настройки.
 */

export type LogLevel = "info" | "warn" | "error" | "success" | "network";

export interface LogEntry {
  id: string;
  level: LogLevel;
  tag: string;
  message: string;
  data?: unknown;
  timestamp: number;
}

const MAX_LOGS = 200;
const logs: LogEntry[] = [];
const listeners: Array<(logs: LogEntry[]) => void> = [];

function notify() {
  const snapshot = [...logs];
  listeners.forEach((fn) => fn(snapshot));
}

function addLog(level: LogLevel, tag: string, message: string, data?: unknown) {
  const entry: LogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    level,
    tag,
    message,
    data,
    timestamp: Date.now(),
  };
  logs.unshift(entry);
  if (logs.length > MAX_LOGS) logs.splice(MAX_LOGS);
  notify();

  // Mirror to native console
  const prefix = `[SmHK:${tag}]`;
  if (level === "error") console.error(prefix, message, data ?? "");
  else if (level === "warn") console.warn(prefix, message, data ?? "");
  else console.log(prefix, message, data ?? "");
}

export const log = {
  info: (tag: string, message: string, data?: unknown) =>
    addLog("info", tag, message, data),
  warn: (tag: string, message: string, data?: unknown) =>
    addLog("warn", tag, message, data),
  error: (tag: string, message: string, data?: unknown) =>
    addLog("error", tag, message, data),
  success: (tag: string, message: string, data?: unknown) =>
    addLog("success", tag, message, data),
  network: (tag: string, message: string, data?: unknown) =>
    addLog("network", tag, message, data),
};

export function getLogs(): LogEntry[] {
  return [...logs];
}

export function clearLogs() {
  logs.splice(0, logs.length);
  notify();
}

export function subscribeLogs(fn: (logs: LogEntry[]) => void): () => void {
  listeners.push(fn);
  fn([...logs]);
  return () => {
    const idx = listeners.indexOf(fn);
    if (idx >= 0) listeners.splice(idx, 1);
  };
}
