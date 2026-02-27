import axios from "axios";
import http from "http";
import { spawn } from "child_process";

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

// Placeholder: in a real agent, use OS-specific APIs or libraries
// to get the active application and window title.
async function detectActiveWindow(): Promise<{
  appName?: string;
  windowTitle?: string;
}> {
  return {
    appName: undefined,
    windowTitle: undefined
  };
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

  const token = ENV_TOKEN || (await linkWithBrowser());

  const buffer: ActivitySample[] = [];

  setInterval(async () => {
    const active = await detectActiveWindow();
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

