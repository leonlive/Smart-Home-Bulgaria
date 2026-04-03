import { Router, type IRouter, type Request, type Response } from "express";
import healthRouter from "./health";

const router: IRouter = Router();
router.use(healthRouter);

// ── Tuya Cloud CORS proxy ──────────────────────────────────────────────────────
// The browser cannot call openapi.tuyaeu.com directly due to CORS.
// The mobile app calls Tuya directly. The web preview goes through here.
router.post("/tuya", async (req: Request, res: Response) => {
  const { url, method, headers, body } = req.body as {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: unknown;
  };

  if (!url || !method) {
    res.status(400).json({ error: "Missing url or method" });
    return;
  }

  const allowed = [
    "openapi.tuyaeu.com",
    "openapi.tuyaus.com",
    "openapi.tuyacn.com",
    "openapi.tuyain.com",
  ];
  try {
    const parsed = new URL(url);
    if (!allowed.some((h) => parsed.hostname === h)) {
      res.status(403).json({ error: "Host not allowed" });
      return;
    }

    const fetchOptions: RequestInit = {
      method,
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
    };
    if (body && method !== "GET") {
      fetchOptions.body = JSON.stringify(body);
    }

    const upstream = await fetch(url, fetchOptions);
    const data = await upstream.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ success: false, msg: "Proxy error: " + String(err) });
  }
});

export default router;
