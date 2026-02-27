import axios from "axios";
import http from "http";
import { spawn } from "child_process";
import { platform } from "os";
import path from "path";
import fs from "fs";
import os from "os";

// Optional: native addon often fails to load on Windows; we use PowerShell fallback
let activeWindowPkg: (() => Promise<{ owner?: { name?: string }; title?: string } | undefined>) | null = null;
try {
  activeWindowPkg = require("active-win");
} catch {
  // ignore
}

type EventType = "ACTIVE" | "IDLE" | "DISTRACTION";

type ActivitySample = {
  occurredAt: string;
  appName?: string;
  windowTitle?: string;
  eventType: EventType;
  sessionId?: string;
};

const API_BASE = process.env.ADHDA_API_URL || "http://localhost:8080/api";
const ENV_TOKEN = process.env.ADHDA_TOKEN;

async function sendBatch(samples: ActivitySample[], token: string) {
  if (samples.length === 0) return;
  try {
    await axios.post(
      `${API_BASE}/analytics/activity`,
      { samples },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Failed to send activity batch", err);
  }
}

function getNowIso() {
  return new Date().toISOString();
}

const MAX_TITLE_LENGTH = 500;
const MAX_APP_LENGTH = 255;

/** Path to the PowerShell script. Prefer dist/scripts (copied at build), then project scripts/. */
function getActiveWindowScriptPath(): string {
  const inDist = path.join(__dirname, "scripts", "get-active-window.ps1");
  if (fs.existsSync(inDist)) return inDist;
  const fromCwd = path.join(process.cwd(), "scripts", "get-active-window.ps1");
  if (fs.existsSync(fromCwd)) return fromCwd;
  const fromDistParent = path.join(__dirname, "..", "scripts", "get-active-window.ps1");
  if (fs.existsSync(fromDistParent)) return fromDistParent;
  return inDist;
}

/** Windows: get foreground window via PowerShell. Use 'start /min /wait' so the child
 * runs in a minimized window on the interactive desktop (GetForegroundWindow then works).
 * Script writes to a temp file so we can capture output from the started process. */
function getActiveWindowViaPowerShell(): Promise<{
  appName?: string;
  windowTitle?: string;
}> {
  return new Promise((resolve) => {
    const scriptPath = getActiveWindowScriptPath();
    const outPath = path.join(os.tmpdir(), `adhd-active-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`);
    // start /min /wait = run minimized and wait; the new process is on interactive desktop
    const cmd = spawn(
      "cmd",
      ["/c", "start", "/min", "/wait", "powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", scriptPath, "-OutFile", outPath],
      { stdio: ["ignore", "pipe", "pipe"], windowsHide: false }
    );
    let err = "";
    cmd.stderr?.on("data", (d: Buffer) => { err += d.toString(); });
    const timeout = setTimeout(() => {
      try { cmd.kill("SIGTERM"); } catch { /* ignore */ }
      try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch { /* ignore */ }
      resolve({});
    }, 10000);
    cmd.on("close", (code) => {
      clearTimeout(timeout);
      let appName: string | undefined;
      let windowTitle: string | undefined;
      try {
        if (fs.existsSync(outPath)) {
          const out = fs.readFileSync(outPath, "utf8");
          const lines = out.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
          for (const line of lines) {
            const t = line.trim();
            if (t.startsWith("APP:")) appName = t.slice(4).trim().slice(0, MAX_APP_LENGTH) || undefined;
            if (t.startsWith("TITLE:")) windowTitle = t.slice(6).trim().slice(0, MAX_TITLE_LENGTH) || undefined;
          }
          fs.unlinkSync(outPath);
        }
      } catch (e) {
        if (process.env.DEBUG_ACTIVE_WIN) {
          // eslint-disable-next-line no-console
          console.warn("[active-win] read out file error", e);
        }
      }
      const empty = !appName && !windowTitle;
      if (empty && (err || code !== 0)) {
        // eslint-disable-next-line no-console
        console.warn("[active-win] empty | code:", code, "stderr:", (err || "(none)").slice(0, 200));
      }
      resolve({ appName, windowTitle });
    });
    cmd.on("error", (e) => {
      clearTimeout(timeout);
      // eslint-disable-next-line no-console
      console.warn("[active-win] spawn error:", e.message);
      resolve({});
    });
  });
}

/** Windows: call user32.dll from this process (we're on interactive desktop). No child process. */
function getActiveWindowViaKoffi(): { appName?: string; windowTitle?: string } {
  try {
    const koffi = require("koffi");
    const user32 = koffi.load("user32.dll");
    const GetForegroundWindow = user32.func("void * __stdcall GetForegroundWindow()");
    const GetWindowTextW = user32.func("int __stdcall GetWindowTextW(void * hWnd, _Out_ char16_t * lpString, int nMaxCount)");
    const GetWindowThreadProcessId = user32.func("uint32_t __stdcall GetWindowThreadProcessId(void * hWnd, _Out_ uint32_t * lpdwProcessId)");

    const hwnd = GetForegroundWindow();
    if (!hwnd) return {};

    const buf = Buffer.alloc(65536);
    const len = GetWindowTextW(hwnd, buf, 32768);
    const windowTitle =
      len > 0 ? buf.toString("utf16le", 0, len * 2).replace(/\0/g, "").trim().slice(0, MAX_TITLE_LENGTH) || undefined : undefined;

    const pidArr = [0];
    GetWindowThreadProcessId(hwnd, pidArr);
    const pid = pidArr[0];
    if (!pid) return { windowTitle };

    const procName = getProcessNameByPid(pid);
    return { appName: procName?.slice(0, MAX_APP_LENGTH), windowTitle };
  } catch (e) {
    if (process.env.DEBUG_ACTIVE_WIN) {
      // eslint-disable-next-line no-console
      console.warn("[active-win] koffi error", e);
    }
    return {};
  }
}

function getProcessNameByPid(pid: number): string | undefined {
  try {
    const { execSync } = require("child_process");
    const out = execSync(`powershell -NoProfile -Command "(Get-Process -Id ${pid} -ErrorAction 0).ProcessName"`, { encoding: "utf8", timeout: 2000, windowsHide: true });
    const name = out?.trim();
    return name || undefined;
  } catch {
    return undefined;
  }
}

/** Get active window title and app name. Truncates for API. */
async function detectActiveWindow(): Promise<{
  appName?: string;
  windowTitle?: string;
}> {
  // Windows: call user32 from this process (same desktop as user). Fallback to PowerShell if koffi fails.
  if (platform() === "win32") {
    const viaKoffi = getActiveWindowViaKoffi();
    if (viaKoffi.appName || viaKoffi.windowTitle) return viaKoffi;
    return getActiveWindowViaPowerShell();
  }

  // macOS / Linux: use active-win
  try {
    if (activeWindowPkg) {
      const win = await activeWindowPkg();
      if (win?.owner?.name?.trim() || win?.title?.trim()) {
        return {
          appName: win.owner?.name?.trim().slice(0, MAX_APP_LENGTH) || undefined,
          windowTitle: win.title?.trim().slice(0, MAX_TITLE_LENGTH) || undefined
        };
      }
    }
  } catch (err) {
    if (process.env.DEBUG_ACTIVE_WIN) {
      // eslint-disable-next-line no-console
      console.warn("active-win error", err);
    }
  }

  return {};
}

function openBrowser(url: string) {
  // Windows-specific: use 'start'
  const child = spawn("cmd", ["/c", "start", "", url], {
    detached: true,
    stdio: "ignore"
  });
  child.unref();
}

async function linkWithBrowser(): Promise<string> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      if (req.method === "POST" && req.url === "/token") {
        let body = "";
        req.on("data", (chunk) => {
          body += chunk;
        });
        req.on("end", () => {
          try {
            const parsed = JSON.parse(body);
            const token = parsed.token as string | undefined;
            if (!token) {
              res.statusCode = 400;
              res.end("Missing token");
              return;
            }
            res.statusCode = 200;
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.end("OK");
            server.close();
            resolve(token);
          } catch (err) {
            res.statusCode = 400;
            res.end("Bad JSON");
          }
        });
      } else if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        res.end();
      } else {
        res.statusCode = 404;
        res.end();
      }
    });

    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Failed to bind local server"));
        return;
      }
      const port = address.port;
      const url = `http://localhost:3000/agent-link?port=${port}`;
      // eslint-disable-next-line no-console
      console.log("Opening browser for linking at:", url);
      openBrowser(url);
    });
  });
}

async function main() {
  // eslint-disable-next-line no-console
  console.log("Starting ADHD desktop agent...");
  if (platform() === "win32") {
    const scriptPath = getActiveWindowScriptPath();
    // eslint-disable-next-line no-console
    console.log("[active-win] script:", scriptPath, "exists:", fs.existsSync(scriptPath));
  }

  const token = ENV_TOKEN || (await linkWithBrowser());

  const buffer: ActivitySample[] = [];

  setInterval(async () => {
    const active = await detectActiveWindow();
    const app = active.appName ?? "(none)";
    const title = (active.windowTitle ?? "(none)").slice(0, 60);
    // eslint-disable-next-line no-console
    console.log(`[activity] app=${app} | title=${title}${(active.windowTitle?.length ?? 0) > 60 ? "…" : ""}`);
    buffer.push({
      occurredAt: getNowIso(),
      appName: active.appName,
      windowTitle: active.windowTitle,
      eventType: "ACTIVE"
    });

    if (buffer.length >= 10) {
      const toSend = buffer.splice(0, buffer.length);
      await sendBatch(toSend, token);
    }
  }, 5000);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});

