/* Zero-dependency local HTTP server & case persistence API for CYBERSEVA */
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8080;
const DIST_ROOT = path.join(__dirname, "dist");
const DATA_DIR = path.join(__dirname, "data");
const CASES_FILE = path.join(DATA_DIR, "cases.json");
const MAX_BODY_BYTES = 256 * 1024; // 256 KB

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on("data", chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Payload too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          reject(Object.assign(new Error("Expected JSON object"), { status: 400 }));
          return;
        }
        resolve(parsed);
      } catch {
        reject(Object.assign(new Error("Invalid JSON body"), { status: 400 }));
      }
    });
    req.on("error", err => reject(Object.assign(err, { status: 400 })));
  });
}

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(CASES_FILE)) {
    fs.writeFileSync(CASES_FILE, "{}", "utf8");
  }
}

function loadCases() {
  ensureStore();
  try {
    const raw = fs.readFileSync(CASES_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveCases(cases) {
  ensureStore();
  const tmpFile = `${CASES_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cases, null, 2), "utf8");
  fs.renameSync(tmpFile, CASES_FILE);
}

function generateCaseId(existing) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const bytes = crypto.randomBytes(4);
    let suffix = "";
    for (let i = 0; i < 4; i += 1) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const id = `CS-${suffix}`;
    if (!existing[id]) return id;
  }
  return `CS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export function redactSensitiveText(text) {
  if (typeof text !== "string" || !text) return "";
  let out = text;
  // Redact OTP values (e.g., "OTP is 482910", "otp: 1234", "482910 OTP")
  out = out.replace(/\b(otp|one[\s-]*time[\s-]*password)\s*(?:is|was|:|=|-)?\s*\d{4,8}\b/gi, "$1 [REDACTED]");
  out = out.replace(/\b\d{4,8}\s*(?:is|was)?\s*(?:the|my)?\s*(otp)\b/gi, "[REDACTED] $1");
  // Redact UPI PIN / MPIN / ATM PIN values
  out = out.replace(/\b(upi\s*pin|m\s*pin|atm\s*pin|pin)\s*(?:is|was|:|=|-)?\s*\d{4,6}\b/gi, "$1 [REDACTED]");
  // Redact passwords / passcodes
  out = out.replace(/\b(password|passcode|passwd|pwd)\s*(?:is|was|:|=|-)?\s*[^\s,;]+/gi, "$1 [REDACTED]");
  return out;
}

const STRIPPED_KEYS = new Set([
  "geminiKey",
  "apiKey",
  "auth",
  "authToken",
  "token",
  "password",
  "passcode",
  "secret",
  "credentials"
]);

export function sanitizeIncident(rawInput) {
  const src = rawInput && typeof rawInput === "object" && rawInput.incident && typeof rawInput.incident === "object"
    ? rawInput.incident
    : rawInput;

  if (!src || typeof src !== "object" || Array.isArray(src)) {
    return null;
  }

  const sanitized = {};
  for (const [key, val] of Object.entries(src)) {
    if (STRIPPED_KEYS.has(key)) continue;
    sanitized[key] = val;
  }

  if (typeof sanitized.rawNarrative === "string") {
    sanitized.rawNarrative = redactSensitiveText(sanitized.rawNarrative);
  }
  if (typeof sanitized.summaryText === "string") {
    sanitized.summaryText = redactSensitiveText(sanitized.summaryText);
  }

  if (Array.isArray(sanitized.reportedEvents)) {
    sanitized.reportedEvents = sanitized.reportedEvents.map(ev => {
      if (!ev || typeof ev !== "object") return ev;
      return {
        ...ev,
        text: typeof ev.text === "string" ? redactSensitiveText(ev.text) : ""
      };
    });
  }

  // Enforce booleans only for sharedItems (never persist raw secrets)
  if (sanitized.sharedItems && typeof sanitized.sharedItems === "object" && !Array.isArray(sanitized.sharedItems)) {
    const cleanShared = {};
    for (const [k, v] of Object.entries(sanitized.sharedItems)) {
      cleanShared[k] = Boolean(v);
    }
    sanitized.sharedItems = cleanShared;
  }

  return sanitized;
}

async function handleApi(req, res, reqPath) {
  const method = (req.method || "GET").toUpperCase();

  if (method === "GET" && reqPath === "/api/health") {
    sendJson(res, 200, { ok: true, mode: "local-json" });
    return true;
  }

  if (method === "POST" && reqPath === "/api/cases") {
    try {
      const body = await readJsonBody(req);
      const incident = sanitizeIncident(body);
      if (!incident) {
        sendJson(res, 400, { ok: false, error: "Invalid incident payload" });
        return true;
      }
      const cases = loadCases();
      const caseId = generateCaseId(cases);
      const updatedAt = new Date().toISOString();
      cases[caseId] = { caseId, updatedAt, incident };
      saveCases(cases);
      sendJson(res, 201, { ok: true, caseId, updatedAt });
    } catch (err) {
      sendJson(res, err.status || 400, { ok: false, error: err.message || "Bad request" });
    }
    return true;
  }

  const caseMatch = reqPath.match(/^\/api\/cases\/([A-Za-z0-9_-]+)$/);
  if (caseMatch) {
    const caseId = caseMatch[1].toUpperCase();
    const cases = loadCases();

    if (method === "GET") {
      const record = cases[caseId];
      if (!record) {
        sendJson(res, 404, { ok: false, error: "Case not found" });
        return true;
      }
      sendJson(res, 200, { ok: true, ...record });
      return true;
    }

    if (method === "PUT") {
      if (!cases[caseId]) {
        sendJson(res, 404, { ok: false, error: "Case not found" });
        return true;
      }
      try {
        const body = await readJsonBody(req);
        const incident = sanitizeIncident(body);
        if (!incident) {
          sendJson(res, 400, { ok: false, error: "Invalid incident payload" });
          return true;
        }
        const updatedAt = new Date().toISOString();
        cases[caseId] = { caseId, updatedAt, incident };
        saveCases(cases);
        sendJson(res, 200, { ok: true, caseId, updatedAt });
      } catch (err) {
        sendJson(res, err.status || 400, { ok: false, error: err.message || "Bad request" });
      }
      return true;
    }

    if (method === "DELETE") {
      if (!cases[caseId]) {
        sendJson(res, 404, { ok: false, error: "Case not found" });
        return true;
      }
      delete cases[caseId];
      saveCases(cases);
      sendJson(res, 200, { ok: true, deleted: true });
      return true;
    }

    sendJson(res, 405, { ok: false, error: "Method not allowed" });
    return true;
  }

  if (reqPath.startsWith("/api/")) {
    sendJson(res, 404, { ok: false, error: "API route not found" });
    return true;
  }

  return false;
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const reqPath = (req.url || "/").split("?")[0];

    if (reqPath.startsWith("/api/")) {
      await handleApi(req, res, reqPath);
      return;
    }

    const relPath = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    const safePath = path.normalize(path.join(DIST_ROOT, relPath));

    if (!safePath.startsWith(DIST_ROOT)) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden");
      return;
    }

    fs.readFile(safePath, (err, data) => {
      if (err) {
        if (!path.extname(relPath)) {
          fs.readFile(path.join(DIST_ROOT, "index.html"), (indexErr, indexData) => {
            if (indexErr) {
              res.writeHead(404, { "Content-Type": "text/plain" });
              res.end("Build not found. Run `npm run build` first.");
              return;
            }
            res.writeHead(200, {
              "Content-Type": MIME[".html"],
              "X-Content-Type-Options": "nosniff"
            });
            res.end(indexData);
          });
          return;
        }
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
        return;
      }

      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff"
      });
      res.end(data);
    });
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const server = createAppServer();
  server.listen(PORT, "127.0.0.1", () => {
    console.log("CYBERSEVA running at http://127.0.0.1:" + PORT);
  });
}
