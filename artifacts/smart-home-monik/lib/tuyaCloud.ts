/**
 * Tuya Cloud API Client — реално подписване с HMAC-SHA256
 * Потребителят влиза с email/парола. Не са нужни developer keys.
 *
 * Signing protocol (Tuya v1.0):
 *   stringToSign = clientId + accessToken + t + nonce + sha256(body)
 *   sign = HMAC-SHA256(stringToSign, secret).toUpperCase()
 *
 * Password hashing: MD5(password).toLowerCase()
 */

import { Platform } from "react-native";
import { log } from "./debugLogger";
import { mapTuyaCategory } from "./tuyaDiscovery";
import type { DeviceCategory } from "@/constants/deviceTypes";

const TUYA_CLIENT_ID = "ck6pdqvrmrn3xatm5yxr";
const TUYA_APP_SECRET = "te9JYJ6o8BrP4HLuToAt4mvVGkAo3JHp";

export const TUYA_REGIONS: Record<string, { api: string; auth: string; label: string }> = {
  eu: { api: "https://openapi.tuyaeu.com", auth: "https://auth.tuyaeu.com", label: "Европа" },
  us: { api: "https://openapi.tuyaus.com", auth: "https://auth.tuyaus.com", label: "Америка" },
  cn: { api: "https://openapi.tuyacn.com", auth: "https://auth.tuyacn.com", label: "Китай" },
  in: { api: "https://openapi.tuyain.com", auth: "https://auth.tuyain.com", label: "Индия" },
};

export interface TuyaAuthResult {
  access_token: string;
  refresh_token: string;
  uid: string;
  expire_time: number;
  region: string;
}

export interface TuyaCloudDevice {
  id: string;
  name: string;
  category: DeviceCategory;
  ip: string;
  localKey: string;
  online: boolean;
  productId: string;
  room?: string;
  dps: Record<string, unknown>;
}

// ── Crypto helpers ────────────────────────────────────────────────────────────

/** HMAC-SHA256 via Web Crypto API (available in Hermes/RN and browser) */
async function hmacSHA256(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("").toUpperCase();
}

/** SHA-256 hash of a string (for body hash in signing) */
async function sha256Hex(text: string): Promise<string> {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

/** MD5 hash — required by Tuya for password. Pure JS implementation. */
function md5(str: string): string {
  function rl(n: number, c: number) { return (n << c) | (n >>> (32 - c)); }
  function cm(q: number, a: number, b: number, x: number, s: number, t: number) {
    return (((a + q) & 0xFFFFFFFF) + ((x + t) & 0xFFFFFFFF)) & 0xFFFFFFFF;
  }
  function ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return rl(cm((b & c) | (~b & d), a, b, x, s, t), s) + b & 0xFFFFFFFF;
  }
  function gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return rl(cm((b & d) | (c & ~d), a, b, x, s, t), s) + b & 0xFFFFFFFF;
  }
  function hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return rl(cm(b ^ c ^ d, a, b, x, s, t), s) + b & 0xFFFFFFFF;
  }
  function ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return rl(cm(c ^ (b | ~d), a, b, x, s, t), s) + b & 0xFFFFFFFF;
  }
  function rh(n: number) {
    let s = "";
    for (let j = 0; j <= 3; j++) {
      s += "0123456789abcdef".charAt((n >> (j * 8 + 4)) & 0xf)
        + "0123456789abcdef".charAt((n >> (j * 8)) & 0xf);
    }
    return s;
  }
  function sb(x: string) {
    const blks: number[] = new Array(((x.length + 8) >> 6) + 1).fill(0).map(() => 0);
    const result: number[] = [];
    for (let i = 0; i < ((x.length + 8) >> 6) + 1; i++) result.push(0);
    const nblk = ((x.length + 8) >> 6) + 1;
    const arr = new Array(nblk * 16).fill(0);
    for (let i = 0; i < x.length; i++) arr[i >> 2] |= x.charCodeAt(i) << ((i % 4) * 8);
    arr[x.length >> 2] |= 0x80 << ((x.length % 4) * 8);
    arr[nblk * 16 - 2] = x.length * 8;
    return arr;
  }
  const x = sb(unescape(encodeURIComponent(str)));
  let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
  for (let i = 0; i < x.length; i += 16) {
    const [oa, ob, oc, od] = [a, b, c, d];
    a = ff(a,b,c,d,x[i],7,-680876936); d=ff(d,a,b,c,x[i+1],12,-389564586);
    c = ff(c,d,a,b,x[i+2],17,606105819); b=ff(b,c,d,a,x[i+3],22,-1044525330);
    a = ff(a,b,c,d,x[i+4],7,-176418897); d=ff(d,a,b,c,x[i+5],12,1200080426);
    c = ff(c,d,a,b,x[i+6],17,-1473231341); b=ff(b,c,d,a,x[i+7],22,-45705983);
    a = ff(a,b,c,d,x[i+8],7,1770035416); d=ff(d,a,b,c,x[i+9],12,-1958414417);
    c = ff(c,d,a,b,x[i+10],17,-42063); b=ff(b,c,d,a,x[i+11],22,-1990404162);
    a = ff(a,b,c,d,x[i+12],7,1804603682); d=ff(d,a,b,c,x[i+13],12,-40341101);
    c = ff(c,d,a,b,x[i+14],17,-1502002290); b=ff(b,c,d,a,x[i+15],22,1236535329);
    a = gg(a,b,c,d,x[i+1],5,-165796510); d=gg(d,a,b,c,x[i+6],9,-1069501632);
    c = gg(c,d,a,b,x[i+11],14,643717713); b=gg(b,c,d,a,x[i],20,-373897302);
    a = gg(a,b,c,d,x[i+5],5,-701558691); d=gg(d,a,b,c,x[i+10],9,38016083);
    c = gg(c,d,a,b,x[i+15],14,-660478335); b=gg(b,c,d,a,x[i+4],20,-405537848);
    a = gg(a,b,c,d,x[i+9],5,568446438); d=gg(d,a,b,c,x[i+14],9,-1019803690);
    c = gg(c,d,a,b,x[i+3],14,-187363961); b=gg(b,c,d,a,x[i+8],20,1163531501);
    a = gg(a,b,c,d,x[i+13],5,-1444681467); d=gg(d,a,b,c,x[i+2],9,-51403784);
    c = gg(c,d,a,b,x[i+7],14,1735328473); b=gg(b,c,d,a,x[i+12],20,-1926607734);
    a = hh(a,b,c,d,x[i+5],4,-378558); d=hh(d,a,b,c,x[i+8],11,-2022574463);
    c = hh(c,d,a,b,x[i+11],16,1839030562); b=hh(b,c,d,a,x[i+14],23,-35309556);
    a = hh(a,b,c,d,x[i+1],4,-1530992060); d=hh(d,a,b,c,x[i+4],11,1272893353);
    c = hh(c,d,a,b,x[i+7],16,-155497632); b=hh(b,c,d,a,x[i+10],23,-1094730640);
    a = hh(a,b,c,d,x[i+13],4,681279174); d=hh(d,a,b,c,x[i],11,-358537222);
    c = hh(c,d,a,b,x[i+3],16,-722521979); b=hh(b,c,d,a,x[i+6],23,76029189);
    a = hh(a,b,c,d,x[i+9],4,-640364487); d=hh(d,a,b,c,x[i+12],11,-421815835);
    c = hh(c,d,a,b,x[i+15],16,530742520); b=hh(b,c,d,a,x[i+2],23,-995338651);
    a = ii(a,b,c,d,x[i],6,-198630844); d=ii(d,a,b,c,x[i+7],10,1126891415);
    c = ii(c,d,a,b,x[i+14],15,-1416354905); b=ii(b,c,d,a,x[i+5],21,-57434055);
    a = ii(a,b,c,d,x[i+12],6,1700485571); d=ii(d,a,b,c,x[i+3],10,-1894986606);
    c = ii(c,d,a,b,x[i+10],15,-1051523); b=ii(b,c,d,a,x[i+1],21,-2054922799);
    a = ii(a,b,c,d,x[i+8],6,1873313359); d=ii(d,a,b,c,x[i+15],10,-30611744);
    c = ii(c,d,a,b,x[i+6],15,-1560198380); b=ii(b,c,d,a,x[i+13],21,1309151649);
    a = ii(a,b,c,d,x[i+4],6,-145523070); d=ii(d,a,b,c,x[i+11],10,-1120210379);
    c = ii(c,d,a,b,x[i+2],15,718787259); b=ii(b,c,d,a,x[i+9],21,-343485551);
    a = (a + oa) & 0xFFFFFFFF;
    b = (b + ob) & 0xFFFFFFFF;
    c = (c + oc) & 0xFFFFFFFF;
    d = (d + od) & 0xFFFFFFFF;
  }
  return rh(a) + rh(b) + rh(c) + rh(d);
}

// ── Signing ───────────────────────────────────────────────────────────────────

async function buildHeaders(
  method: string,
  urlStr: string,
  accessToken: string,
  bodyString: string
): Promise<Record<string, string>> {
  const t = Date.now().toString();
  const nonce = Math.random().toString(36).substring(2, 10);
  const url = new URL(urlStr);
  const path = url.pathname + (url.search || "");

  const bodyHash = await sha256Hex(bodyString);
  const stringToSign = [TUYA_CLIENT_ID, accessToken, t, nonce, bodyHash].join("\n");
  const sign = await hmacSHA256(TUYA_APP_SECRET, stringToSign);

  const headers: Record<string, string> = {
    "client_id": TUYA_CLIENT_ID,
    "t": t,
    "nonce": nonce,
    "sign": sign,
    "sign_method": "HMAC-SHA256",
    "Content-Type": "application/json",
  };
  if (accessToken) headers["access_token"] = accessToken;
  return headers;
}

/** Проксира заявки към Tuya на Web (CORS), директно на native */
async function tuyaFetch(urlStr: string, method: string, headers: Record<string, string>, body?: object): Promise<unknown> {
  const bodyStr = body ? JSON.stringify(body) : undefined;

  if (Platform.OS === "web") {
    // On web: use our API server proxy to avoid CORS
    const proxyUrl = "/api/tuya";
    const res = await fetch(proxyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: urlStr, method, headers, body }),
    });
    return res.json();
  }

  // On native: direct call (no CORS)
  const res = await fetch(urlStr, {
    method,
    headers,
    body: bodyStr,
  });
  return res.json();
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function tuyaCloudLogin(
  email: string,
  password: string,
  region: string = "eu"
): Promise<TuyaAuthResult> {
  const endpoints = TUYA_REGIONS[region];
  if (!endpoints) throw new Error("Невалиден регион");

  log.network("TuyaCloud", `Влизане (${endpoints.label})...`, { email, region });

  const url = `${endpoints.api}/v1.0/iot-01/associated-users/actions/authorized-login`;
  const body = {
    username: email.trim(),
    password: md5(password).toLowerCase(),
    country_code: region === "eu" ? "359" : region === "us" ? "1" : region === "cn" ? "86" : "91",
    from: "tuya",
  };

  const bodyStr = JSON.stringify(body);
  const headers = await buildHeaders("POST", url, "", bodyStr);

  try {
    const data = await tuyaFetch(url, "POST", headers, body) as {
      success: boolean;
      result?: { access_token: string; refresh_token: string; uid: string; expire_time: number };
      msg?: string;
      code?: number;
    };

    if (!data.success || !data.result) {
      const code = data.code ?? 0;
      let msg = data.msg ?? "Грешно потребителско име или парола";
      if (code === 1010 || code === 1004) msg = "Подписването е отхвърлено. Проверете интернет връзката.";
      if (code === 2406) msg = "Грешно потребителско име или парола";
      if (code === 28841105) msg = "Акаунтът не е намерен в избрания регион. Опитайте друг регион.";
      log.error("TuyaCloud", `Грешка ${code}: ${msg}`);
      throw new Error(msg);
    }

    log.success("TuyaCloud", "Успешно влизане", { uid: data.result.uid, region });
    return { ...data.result, region };
  } catch (err) {
    if (err instanceof TypeError && String(err).includes("fetch")) {
      if (Platform.OS === "web") {
        throw new Error("Tuya изисква реален телефон. В браузъра не е достъпно поради мрежови ограничения (CORS). Инсталирайте приложението на телефона.");
      }
      throw new Error("Няма интернет връзка. Проверете WiFi.");
    }
    throw err;
  }
}

export async function getTuyaDevices(auth: TuyaAuthResult): Promise<TuyaCloudDevice[]> {
  const endpoints = TUYA_REGIONS[auth.region];
  const url = `${endpoints.api}/v1.0/users/${auth.uid}/devices`;

  log.network("TuyaCloud", `Зареждане на устройства...`);
  const headers = await buildHeaders("GET", url, auth.access_token, "");

  const data = await tuyaFetch(url, "GET", headers) as {
    success: boolean;
    result?: Array<{
      id: string; name: string; category: string; ip?: string;
      local_key?: string; online: boolean; product_id: string;
      status?: Array<{ code: string; value: unknown }>; room_id?: string;
    }>;
    msg?: string;
  };

  if (!data.success || !data.result) {
    throw new Error(data.msg ?? "Неуспешно зареждане на устройства");
  }

  const devices: TuyaCloudDevice[] = data.result.map((d) => {
    const dps: Record<string, unknown> = {};
    d.status?.forEach((s) => { dps[s.code] = s.value; });
    return {
      id: d.id, name: d.name,
      category: mapTuyaCategory(d.category),
      ip: d.ip ?? "", localKey: d.local_key ?? "",
      online: d.online, productId: d.product_id,
      room: d.room_id, dps,
    };
  });

  log.success("TuyaCloud", `Заредени ${devices.length} устройства`);
  return devices;
}

export async function sendTuyaCloudCommand(
  auth: TuyaAuthResult,
  deviceId: string,
  commands: Array<{ code: string; value: unknown }>
): Promise<boolean> {
  const endpoints = TUYA_REGIONS[auth.region];
  const url = `${endpoints.api}/v1.0/devices/${deviceId}/commands`;
  const body = { commands };
  const bodyStr = JSON.stringify(body);
  const headers = await buildHeaders("POST", url, auth.access_token, bodyStr);

  try {
    const data = await tuyaFetch(url, "POST", headers, body) as { success: boolean; msg?: string };
    if (!data.success) log.warn("TuyaCloud", `Командата не успя: ${data.msg}`);
    return data.success;
  } catch {
    log.error("TuyaCloud", `Грешка при команда към ${deviceId}`);
    return false;
  }
}
